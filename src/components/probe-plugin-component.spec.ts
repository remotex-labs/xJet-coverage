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
import { runInThisContext } from 'node:vm';
import { probePlugin } from '@components/probe-plugin.component';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';

/**
 * Tests
 */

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
