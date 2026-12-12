/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { ProbeCountsInterface } from '@services/interfaces/probe-service.interface';

/**
 * Imports
 */

import { join } from 'node:path';
import { ProbeService } from '@services/probe.service';
import { CollectorService } from '@services/collector.service';

/**
 * Tests
 */

const cwd = '/project';
const src = join(cwd, 'src', 'math.ts');

// The counters of src/math.ts after a suite: `used` ran with its `if` false, `unused` never ran
const counts = (overrides: Partial<ProbeCountsInterface> = {}): ProbeCountsInterface => ({
    meta: {
        statements: [[ 2, 5 ], [ 3, 9 ], [ 5, 5 ], [ 9, 5 ], [ 5, 12 ]],
        functions: [[ 'used', 1, 8 ], [ 'unused', 8, 8 ]],
        branches: [[ 3, 9 ], [ 2, 5 ]]
    },
    statements: [ 1, 0, 1, 0, 1 ],
    functions: [ 1, 0 ],
    branches: [ 0, 1 ],
    ...overrides
});

const create = (overrides: object = {}): CollectorService => new CollectorService({ include: [ '**' ], exclude: [ '**/*.spec.ts' ], ...overrides }, cwd);

describe('CollectorService', () => {
    describe('included', () => {
        test('should cover a path that include matches and exclude does not', () => {
            const collector = create({ include: [ 'src/**' ], exclude: [ 'src/generated/**' ] });

            expect(collector.included('src/math.ts')).toBe(true);
            expect(collector.included('src/generated/api.ts')).toBe(false);
            expect(collector.included('lib/math.ts')).toBe(false);
        });

        test('should never cover a path outside the project folder', () => {
            expect(create().included('../other/math.ts')).toBe(false);
        });

        test('should accept a RegExp next to the globs', () => {
            const collector = create({ exclude: [ /fixtures/, '**/*.spec.ts' ] });

            expect(collector.included('src/fixtures/a.ts')).toBe(false);
            expect(collector.included('src/a.spec.ts')).toBe(false);
            expect(collector.included('src/a.ts')).toBe(true);
        });

        test('should leave out specs, tests, and node_modules by default', () => {
            const collector = new CollectorService({}, cwd);

            expect([ 'src/a.ts', 'src/a.spec.ts', 'src/a.test.ts', 'node_modules/x/index.ts', 'src/node_modules/y.ts' ].map(collector.included))
                .toEqual([ true, false, false, false, false ]);
        });
    });

    describe('add', () => {
        test('should count each line as often as its most-run statement', () => {
            const collector = create();
            collector.add({ [src]: counts() });

            expect([ ...collector.files.get(src)!.lines ].sort(([ a ], [ b ]) => a - b)).toEqual([[ 2, 1 ], [ 3, 0 ], [ 5, 1 ], [ 9, 0 ]]);
        });

        test('should take the most-run statement of a line, not the sum', () => {
            const collector = create();
            collector.add({ [src]: counts({ statements: [ 0, 0, 2, 0, 5 ] }) });

            expect(collector.files.get(src)!.lines.get(5)).toBe(5);
        });

        test('should record each function with its name, position, and count', () => {
            const collector = create();
            collector.add({ [src]: counts() });

            expect([ ...collector.files.get(src)!.functions.values() ]).toEqual([
                { name: 'used', line: 1, column: 8, count: 1 },
                { name: 'unused', line: 8, column: 8, count: 0 }
            ]);
        });

        test('should record each branch arm with its position and count', () => {
            const collector = create();
            collector.add({ [src]: counts() });

            expect([ ...collector.files.get(src)!.branches.values() ]).toEqual([
                { line: 3, column: 9, count: 0 },
                { line: 2, column: 5, count: 1 }
            ]);
        });

        test('should add the counts of the same source from several suites', () => {
            const collector = create();
            collector.add({ [src]: counts() });
            collector.add({ [src]: counts({ statements: [ 2, 1, 0, 0, 0 ], functions: [ 2, 1 ], branches: [ 1, 1 ] }) });
            const entry = collector.files.get(src)!;

            expect(entry.lines.get(2)).toBe(3);
            expect(entry.lines.get(3)).toBe(1);
            expect([ ...entry.functions.values() ].map(fn => fn.count)).toEqual([ 3, 1 ]);
            expect([ ...entry.branches.values() ].map(branch => branch.count)).toEqual([ 1, 2 ]);
        });

        test('should keep each file apart when one suite hands back several', () => {
            const other = join(cwd, 'src', 'other.ts');
            const collector = create();
            collector.add({ [src]: counts(), [other]: counts({ statements: [ 0, 0, 0, 0, 0 ] }) });

            expect([ ...collector.files.keys() ]).toEqual([ src, other ]);
            expect(collector.metrics(collector.files.get(other)).lines).toEqual({ covered: 0, total: 4 });
        });

        test('should do nothing for a suite that loaded no instrumented file', () => {
            const collector = create();
            collector.add({});

            expect(collector.files.size).toBe(0);
        });

        test('should leave out sources that exclude matches', () => {
            const collector = create({ exclude: [ 'src/**' ] });
            collector.add({ [src]: counts() });

            expect(collector.files.size).toBe(0);
        });

        test('should leave out sources that include does not match', () => {
            const collector = create({ include: [ 'lib/**' ] });
            collector.add({ [src]: counts() });

            expect(collector.files.size).toBe(0);
        });

        test('should fall back to the default patterns, which leave out the specs', () => {
            const collector = new CollectorService({}, cwd);
            collector.add({ [src]: counts(), [join(cwd, 'src', 'math.spec.ts')]: counts() });

            expect([ ...collector.files.keys() ]).toEqual([ src ]);
        });

        test('should leave out sources outside the project folder', () => {
            const collector = create();
            collector.add({ '/elsewhere/a.ts': counts() });

            expect(collector.files.size).toBe(0);
        });

        test('should read the counters that instrumented code leaves on the global', () => {
            const probe = new ProbeService('export function sign(n) {\n    return n < 0 ? -1 : 1;\n}\nsign(1);\n', src);
            const context: Record<string, any> = {};
            new Function('globalThis', probe.instrument().replace(/^export /m, ''))(context);

            const collector = create();
            collector.add(context.__xJetCoverage);

            expect(collector.metrics()).toEqual({
                lines: { covered: 2, total: 2 },
                statements: { covered: 2, total: 2 },
                functions: { covered: 1, total: 1 },
                branches: { covered: 1, total: 2 }
            });
        });
    });

    describe('metrics', () => {
        test('should count the covered and total lines, functions, and branches of a file', () => {
            const collector = create();
            collector.add({ [src]: counts() });

            expect(collector.metrics(collector.files.get(src))).toEqual({
                lines: { covered: 2, total: 4 },
                statements: { covered: 2, total: 4 },
                functions: { covered: 1, total: 2 },
                branches: { covered: 1, total: 2 }
            });
        });

        test('should add every file together without an entry', () => {
            const collector = create();
            collector.files.set('/a.ts', { file: '/a.ts', path: 'a.ts', lines: new Map([[ 1, 1 ], [ 2, 0 ]]), functions: [], branches: [] });
            collector.files.set('/b.ts', { file: '/b.ts', path: 'b.ts', lines: new Map([[ 1, 3 ]]), functions: [], branches: [] });

            expect(collector.metrics()).toEqual({
                lines: { covered: 2, total: 3 },
                statements: { covered: 2, total: 3 },
                functions: { covered: 0, total: 0 },
                branches: { covered: 0, total: 0 }
            });
        });

        test('should count an item that ran many times once', () => {
            const collector = create();
            collector.add({ [src]: counts({ functions: [ 7, 0 ] }) });

            expect(collector.metrics().functions).toEqual({ covered: 1, total: 2 });
        });

        test('should return zeros before anything is added', () => {
            expect(create().metrics()).toEqual({
                lines: { covered: 0, total: 0 },
                statements: { covered: 0, total: 0 },
                functions: { covered: 0, total: 0 },
                branches: { covered: 0, total: 0 }
            });
        });

        test('should count a file once, and again only after it takes new counts', () => {
            const collector = create();
            collector.add({ [src]: counts() });
            const entry = collector.files.get(src)!;
            const first = collector.metrics(entry);

            expect(collector.metrics(entry)).toBe(first);

            collector.add({ [src]: counts({ statements: [ 1, 1, 1, 1, 1 ] }) });

            expect(collector.metrics(entry)).not.toBe(first);
            expect(collector.metrics(entry).lines).toEqual({ covered: 4, total: 4 });
        });

        test('should return the whole-run metrics as a new object on every call', () => {
            const collector = create();
            collector.add({ [src]: counts() });

            expect(collector.metrics()).not.toBe(collector.metrics());
            expect(collector.metrics()).toEqual(collector.metrics(collector.files.get(src)));
        });

        test('should return statements as a copy of lines, not the same object', () => {
            const metrics = create().metrics();
            metrics.statements.total = 9;

            expect(metrics.lines.total).toBe(0);
        });
    });

    describe('reset', () => {
        test('should drop every collected file', () => {
            const collector = create();
            collector.add({ [src]: counts() });
            collector.reset();

            expect(collector.files.size).toBe(0);
            expect(collector.metrics().lines).toEqual({ covered: 0, total: 0 });
        });

        test('should start counting from zero after a reset', () => {
            const collector = create();
            collector.add({ [src]: counts() });
            collector.reset();
            collector.add({ [src]: counts() });

            expect(collector.files.get(src)!.lines.get(2)).toBe(1);
        });
    });
});
