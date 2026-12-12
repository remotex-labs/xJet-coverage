/**
 * Imports
 */

import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { patternBase, sourceFiles } from '@components/files.component';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';

/**
 * Tests
 */

describe('patternBase', () => {
    test('should return the folder before the first glob segment', () => {
        expect(patternBase('src/**')).toBe('src');
        expect(patternBase('src/services/*.service.ts')).toBe('src/services');
        expect(patternBase('./src/**/*.ts')).toBe('src');
    });

    test('should return the folder of a pattern that names one file', () => {
        expect(patternBase('src/index.ts')).toBe('src');
        expect(patternBase('index.ts')).toBe('');
    });

    test('should search the whole project for a regular expression or a leading wildcard', () => {
        expect(patternBase(/fixtures/)).toBe('');
        expect(patternBase('**/*.ts')).toBe('');
    });
});

describe('sourceFiles', () => {
    let cwd: string;

    // Writes a file in the project, with its folders
    const write = (path: string): void => {
        mkdirSync(dirname(join(cwd, path)), { recursive: true });
        writeFileSync(join(cwd, path), 'export const a = 1;\n');
    };

    beforeEach(() => {
        cwd = realpathSync(mkdtempSync(join(tmpdir(), 'xjet-sources-')));
        for (const path of [ 'src/a.ts', 'src/deep/b.tsx', 'src/c.d.ts', 'src/d.json', 'src/e.spec.ts', 'lib/f.js', 'node_modules/x/g.ts', '.cache/h.ts' ]) write(path);
    });

    afterEach(() => {
        rmSync(cwd, { recursive: true, force: true });
    });

    test('should list the covered scripts under the folders that include names, as absolute paths', () => {
        const files = sourceFiles(cwd, [ 'src/**' ], path => !path.endsWith('.spec.ts')).sort();

        expect(files).toEqual([ join(cwd, 'src/a.ts'), join(cwd, 'src/deep/b.tsx') ]);
    });

    test('should leave out the files that the collector does not cover', () => {
        expect(sourceFiles(cwd, [ 'src/**' ], path => path === 'src/a.ts')).toEqual([ join(cwd, 'src/a.ts') ]);
    });

    test('should never walk a folder that no pattern can match', () => {
        const seen: Array<string> = [];
        sourceFiles(cwd, [ 'src/**' ], path => seen.push(path) > 0);

        expect(seen.some(path => path.startsWith('lib/') || path.startsWith('node_modules/'))).toBe(false);
    });

    test('should search a folder once when one pattern is inside another', () => {
        expect(sourceFiles(cwd, [ 'src/**', 'src/deep/**' ], () => true).filter(file => file.endsWith('b.tsx'))).toHaveLength(1);
    });

    test('should search the whole project for a pattern without a fixed folder, skipping dot folders', () => {
        const files = sourceFiles(cwd, [ /\.ts$/ ], () => true).map(file => file.slice(cwd.length + 1)).sort();

        expect(files).toEqual([ 'lib/f.js', 'node_modules/x/g.ts', 'src/a.ts', 'src/deep/b.tsx', 'src/e.spec.ts' ]);
    });
});
