/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { Plugin } from 'esbuild';

/**
 * Imports
 */

import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as esbuild from 'esbuild';
import { Bias, SourceService } from '@remotex-labs/xmap';
import { runInNewContext, runInThisContext } from 'node:vm';
import { ProbeService, probePlugin } from '@services/probe.service';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';

/**
 * Tests
 */

const file = '/project/src/math.ts';

// Instruments one file with a new probe
const instrument = (code: string, path: string): string => new ProbeService(code, path).instrument();

// Instruments, compiles, and runs the code in a fresh realm, then returns its exports and its counters
const execute = (code: string): { exports: any; counts: any } => {
    const { code: js } = esbuild.transformSync(instrument(code, file), { loader: 'ts', format: 'cjs' });
    const context: any = { module: { exports: {} } };
    context.exports = context.module.exports;
    runInNewContext(js, context);

    return { exports: context.module.exports, counts: runInNewContext(`globalThis.__xJetCoverage[${ JSON.stringify(file) }]`, context) };
};

// xJet 1.5.6 runs each spec in a vm context, and esbuild rejects a filter that is not a RegExp of its own realm,
// so the filter is rebuilt with the RegExp of the main context, where esbuild runs
const plugin = (included: (path: string) => boolean, cwd: string): Plugin => {
    const { name, setup } = probePlugin(included, cwd);
    const HostRegExp = <RegExpConstructor> runInThisContext('RegExp');

    return {
        name,
        setup: build => setup({
            ...build,
            onLoad: (options, callback) => build.onLoad({ ...options, filter: new HostRegExp(options.filter.source, options.filter.flags) }, callback)
        })
    };
};

describe('ProbeService', () => {
    test('should leave a file without code that runs as it is', () => {
        const code = 'export interface A { a: number }\nexport type B = string;\ndeclare const c: number;\n';

        expect(instrument(code, file)).toBe(code);
    });

    test('should count statements and leave imports, types, enums, and directives alone', () => {
        const { counts } = execute([
            '\'use strict\';',
            'interface A { a: number }',
            'enum E { A = 1 }',
            'const a = 1;',
            'export const b = a + 1;'
        ].join('\n'));

        expect(counts.meta.statements).toEqual([[ 4, 1 ], [ 5, 1 ]]);
        expect(counts.statements).toEqual([ 1, 1 ]);
    });

    test('should count each function with its name, including methods, arrows, and constructors', () => {
        const { exports, counts } = execute([
            'export function named() { return 1; }',
            'export const arrow = () => 2;',
            'export class C { constructor() {} method() { return 3; } }',
            'export const object = { short() { return 4; } };'
        ].join('\n'));
        exports.named();
        new exports.C().method();

        expect(counts.meta.functions.map(([ name ]: [ string ]) => name)).toEqual([ 'named', 'arrow', 'constructor', 'method', 'short' ]);
        expect(counts.functions).toEqual([ 1, 0, 1, 1, 0 ]);
    });

    test('should count both arms of if, else if, a missing else, ? :, && and ||', () => {
        const { exports, counts } = execute([
            'export function pick(a: number): number {',
            '    if (a > 1) return 1;',
            '    else if (a > 0) { return 2; }',
            '    return a < -1 ? 3 : (a === -1 && 4) || 5;',
            '}'
        ].join('\n'));

        expect([ exports.pick(2), exports.pick(1), exports.pick(-2), exports.pick(-1), exports.pick(0) ]).toEqual([ 1, 2, 3, 4, 5 ]);
        // then, else, inner then, inner missing else, ? arms, || left, || right, && left, && right
        expect(counts.branches).toEqual([ 1, 4, 1, 3, 1, 2, 2, 1, 2, 1 ]);
    });

    test('should count each case of a switch and the body of a loop without braces', () => {
        const { exports, counts } = execute([
            'export function total(kind: number): number {',
            '    let sum = 0;',
            '    for (let index = 0; index < 3; index++) sum += index;',
            '    switch (kind) {',
            '        case 1: return sum;',
            '        default: return -1;',
            '    }',
            '}'
        ].join('\n'));

        expect(exports.total(1)).toBe(3);
        expect(counts.branches).toEqual([ 1, 0 ]);
        expect(counts.statements[counts.meta.statements.findIndex(([ line, column ]: Array<number>) => line === 3 && column === 45)]).toBe(3);
    });

    test('should record the positions of the counters in meta', () => {
        const probe = new ProbeService('export const sign = (n: number) => n < 0 ? -1 : 1;', file);
        probe.instrument();

        expect(probe.meta).toEqual({ statements: [[ 1, 1 ]], functions: [[ 'sign', 1, 21 ]], branches: [[ 1, 44 ], [ 1, 49 ]] });
    });

    test('should build the code once and return the same text after that', () => {
        const probe = new ProbeService('export const a = 1;', file);
        const first = probe.instrument();

        expect(probe.instrument()).toBe(first);
        expect(probe.meta.statements).toHaveLength(1);
    });

    test('should leave code that does not parse as it is, for esbuild to report', () => {
        const code = 'export const a = ;\n';

        expect(instrument(code, file)).toBe(code);
    });

    test('should name private methods, accessors, and class fields', () => {
        const { counts } = execute('export class C { #hidden() {} get size() { return 1; } field = () => 2; }');

        expect(counts.meta.functions.map(([ name ]: [ string ]) => name)).toEqual([ '#hidden', 'size', 'field' ]);
    });

    test('should leave functions without a name, or with a computed key, anonymous', () => {
        const { counts } = execute('export default function () {}\n[ 1 ].map(() => 2);\nclass C { [Symbol.iterator]() {} }');

        expect(counts.meta.functions.map(([ name ]: [ string ]) => name)).toEqual([ '(anonymous)', '(anonymous)', '(anonymous)' ]);
    });

    test('should skip namespaces and declare, and count a default export only when it runs code', () => {
        const probe = new ProbeService([
            'namespace N { export const a = 1; }',
            'declare const b: number;',
            'export default class {}',
            'export const c = 1;'
        ].join('\n'), file);
        probe.instrument();

        expect(probe.meta.statements).toEqual([[ 4, 1 ]]);
        expect(new ProbeService('export default 1 + 1;', file).instrument()).toContain('statements[0]++');
    });

    test('should place counters by UTF-16 column, as JavaScript counts them, past text outside ASCII', () => {
        const { counts } = execute('const icon = \'😀\'; export const b = 1;');

        expect(counts.meta.statements).toEqual([[ 1, 1 ], [ 1, 20 ]]);
    });

    test('should register a file when it loads, even when none of its functions runs', () => {
        const { counts } = execute('export function never(): number {\n    return 1;\n}\n');

        expect(counts.functions).toEqual([ 0 ]);
        expect(counts.statements).toEqual([ 0 ]);
    });

    test('should map every token back to its original column', () => {
        const code = 'export function f(a: number) {\n    if (a) return a > 1 ? a : -a;\n}\n';
        const output = instrument(code, file);
        const map = JSON.parse(Buffer.from(output.split('base64,')[1], 'base64').toString());
        const lines = output.split('\n');
        const source = new SourceService(map, 'math.js');

        for (const token of [ 'return', 'a > 1', '-a' ]) {
            const column = lines[1].indexOf(token);
            const position = source.getPosition(2, column + 1, Bias.LOWER_BOUND)!;

            expect(code.split('\n')[1].slice(position.column - 1, position.column - 1 + token.length)).toBe(token);
        }

        expect(map.sourcesContent).toEqual([ code ]);
    });

    describe('with a source map that the file already links', () => {
        const typescript = 'export function f(a: number): number {\n    if (a) return a > 1 ? a : -a;\n    throw new Error(\'zero\');\n}\n';

        // Reads the inline map of instrumented code and finds the original position of a token on its second line
        const locate = (output: string, token: string, path = '/project/src/math.js'): { map: any; position: any } => {
            const map = JSON.parse(Buffer.from(output.split('base64,').at(-1)!, 'base64').toString());
            const column = output.split('\n')[1].indexOf(token);

            return { map, position: new SourceService(map, path).getPosition(2, column + 1, Bias.LOWER_BOUND) };
        };

        test('should map each token through an inline map to the TypeScript it came from', () => {
            const { code } = esbuild.transformSync(typescript, { loader: 'ts', sourcemap: 'inline', sourcefile: 'math.ts' });
            const output = instrument(code, '/project/src/math.js');

            for (const token of [ 'return', 'a > 1', '-a' ]) {
                const { map, position } = locate(output, token);

                expect(map.sources).toEqual([ 'math.ts' ]);
                expect(map.sourcesContent).toEqual([ typescript ]);
                expect(typescript.split('\n')[1].slice(position.column - 1, position.column - 1 + token.length)).toBe(token);
            }
        });

        test('should leave one sourceMappingURL comment, and keep every line in place', () => {
            const { code } = esbuild.transformSync(typescript, { loader: 'ts', sourcemap: 'inline', sourcefile: 'math.ts' });
            const output = instrument(code, '/project/src/math.js');

            expect(output.match(/sourceMappingURL/g)).toHaveLength(1);
            expect(output.split('\n').slice(0, 4).map(line => line.includes('throw'))).toEqual([ false, false, true, false ]);
        });

        test('should read a map in a file beside the code', () => {
            const folder = mkdtempSync(join(tmpdir(), 'xjet-coverage-'));
            try {
                const { code, map } = esbuild.transformSync(typescript, { loader: 'ts', sourcemap: 'external', sourcefile: 'math.ts' });
                writeFileSync(join(folder, 'math.js.map'), map);
                const output = instrument(`${ code }//# sourceMappingURL=math.js.map\n`, join(folder, 'math.js'));
                const { map: chained, position } = locate(output, 'return', join(folder, 'math.js'));

                expect(chained.sources).toEqual([ 'math.ts' ]);
                expect(position.column).toBe(typescript.split('\n')[1].indexOf('return') + 1);
            } finally {
                rmSync(folder, { recursive: true, force: true });
            }
        });

        test('should keep the sources of the linked map as it wrote them', () => {
            const map = { version: 3, sources: [ '../src/math.ts' ], sourcesContent: [ typescript ], names: [], mappings: 'AAAA' };
            const inline = Buffer.from(JSON.stringify(map)).toString('base64');
            const output = instrument(`export const a = 1;\n//# sourceMappingURL=data:application/json;base64,${ inline }\n`, '/project/dist/math.js');
            const chained = JSON.parse(Buffer.from(output.split('base64,').at(-1)!, 'base64').toString());

            expect(chained.sources).toEqual([ '../src/math.ts' ]);
            expect(output.match(/sourceMappingURL/g)).toHaveLength(1);
        });

        test('should map to the file itself when the linked map cannot be read', () => {
            const code = 'export const a = 1;\n//# sourceMappingURL=missing.js.map\n';
            const { map } = locate(instrument(code, '/project/src/math.js'), 'a');

            expect(map.sources).toEqual([ 'math.js' ]);
            expect(map.sourcesContent).toEqual([ code ]);
        });
    });
});

describe('probePlugin', () => {
    let folder: string;

    beforeAll(() => {
        folder = realpathSync(mkdtempSync(join(tmpdir(), 'xjet-instrument-')));
        writeFileSync(join(folder, 'covered.ts'), 'export const covered = 1;\n');
        writeFileSync(join(folder, 'skipped.ts'), 'export const skipped = 2;\n');
        writeFileSync(join(folder, 'entry.ts'), 'export * from \'./covered\';\nexport * from \'./skipped\';\n');
    });

    afterAll(() => {
        rmSync(folder, { recursive: true, force: true });
    });

    test('should instrument only the files that coverage includes', async () => {
        const outfile = join(folder, 'out.js');
        await esbuild.build({
            entryPoints: [ join(folder, 'entry.ts') ],
            outfile,
            bundle: true,
            format: 'cjs',
            logLevel: 'silent',
            plugins: [ plugin(path => path === 'covered.ts', folder) ]
        });
        const bundle = readFileSync(outfile, 'utf8');

        expect(bundle).toContain(JSON.stringify(join(folder, 'covered.ts')));
        expect(bundle).not.toContain(JSON.stringify(join(folder, 'skipped.ts')));
    });

    test('should leave files outside the working folder alone', async () => {
        const outside = realpathSync(mkdtempSync(join(tmpdir(), 'xjet-outside-')));
        try {
            writeFileSync(join(outside, 'far.ts'), 'export const far = 3;\n');
            const included: Array<string> = [];
            const outfile = join(folder, 'outside.js');
            await esbuild.build({
                stdin: { contents: `export * from ${ JSON.stringify(join(outside, 'far.ts')) };`, resolveDir: folder },
                outfile,
                bundle: true,
                format: 'cjs',
                logLevel: 'silent',
                plugins: [ plugin(path => included.push(path) > 0, folder) ]
            });

            expect(included).toEqual([]);
            expect(readFileSync(outfile, 'utf8')).not.toContain('__xJetCov');
        } finally {
            rmSync(outside, { recursive: true, force: true });
        }
    });
});
