/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { FileCoverageInterface } from '@services/interfaces/collector-service.interface';

/**
 * Imports
 */

import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { CollectorService } from '@services/collector.service';
import { branchesByLine, compareText, groupFiles, readLines, sortedLines } from '@components/report.component';

/**
 * Tests
 */

const cwd = '/project';

// Builds the coverage of a file from line counts and branch arms
const file = (path: string, lines: Array<[ number, number ]> = [[ 1, 1 ]], branches: Array<[ number, number ]> = []): FileCoverageInterface => ({
    file: `${ cwd }/${ path }`,
    path,
    lines: new Map(lines),
    functions: [],
    branches: branches.map(([ line, count ]) => ({ line, column: 1, count }))
});

// A collector that holds the given files
const collect = (...files: Array<FileCoverageInterface>): CollectorService => {
    const collector = new CollectorService({}, cwd);
    for (const entry of files) collector.files.set(entry.file, entry);

    return collector;
};

describe('groupFiles', () => {
    test('should sort the folders by path and the files of each folder by name', () => {
        const folders = groupFiles(collect(file('src/b.ts'), file('lib/z.ts'), file('src/a.ts'), file('index.ts')));

        expect(folders.map(folder => [ folder.path, folder.files.map(entry => entry.name) ])).toEqual([
            [ '', [ 'index.ts' ]],
            [ 'lib', [ 'z.ts' ]],
            [ 'src', [ 'a.ts', 'b.ts' ]]
        ]);
    });

    test('should give each file its relative path, and add the metrics of a folder', () => {
        const [ folder ] = groupFiles(collect(file('src/a.ts', [[ 1, 1 ], [ 2, 0 ]]), file('src/b.ts', [[ 1, 0 ]])));

        expect(folder.files.map(entry => entry.file.path)).toEqual([ 'src/a.ts', 'src/b.ts' ]);
        expect(folder.metrics.lines).toEqual({ covered: 1, total: 3 });
        expect(folder.files[0].metrics.lines).toEqual({ covered: 1, total: 2 });
    });

    test('should leave out empty files with skipEmpty and full files with skipFull', () => {
        const collector = collect(file('src/empty.ts', []), file('src/full.ts', [[ 1, 1 ]]), file('src/half.ts', [[ 1, 1 ], [ 2, 0 ]]));
        const names = (options: object): Array<string> => groupFiles(collector, options).flatMap(folder => folder.files.map(entry => entry.name));

        expect(names({})).toEqual([ 'empty.ts', 'full.ts', 'half.ts' ]);
        expect(names({ skipEmpty: true })).toEqual([ 'full.ts', 'half.ts' ]);
        expect(names({ skipFull: true })).toEqual([ 'half.ts' ]);
    });

    test('should return no folder for an empty collector', () => {
        expect(groupFiles(collect())).toEqual([]);
    });
});

describe('sortedLines', () => {
    test('should return the line numbers in ascending order, as numbers', () => {
        expect([ ...sortedLines(file('a.ts', [[ 10, 1 ], [ 2, 0 ], [ 100, 1 ], [ 9, 1 ]])) ]).toEqual([ 2, 9, 10, 100 ]);
    });
});

describe('branchesByLine', () => {
    test('should count the arms of each line and how many of them ran', () => {
        const lines = branchesByLine(file('a.ts', [], [[ 3, 1 ], [ 3, 0 ], [ 5, 2 ]]));

        expect([ ...lines ]).toEqual([[ 3, { covered: 1, total: 2 }], [ 5, { covered: 1, total: 1 }]]);
    });
});

describe('readLines', () => {
    test('should split on both kinds of line break', () => {
        const folder = mkdtempSync(join(tmpdir(), 'xjet-lines-'));
        try {
            writeFileSync(join(folder, 'a.ts'), 'one\r\ntwo\nthree');

            expect(readLines(join(folder, 'a.ts'))).toEqual([ 'one', 'two', 'three' ]);
        } finally {
            rmSync(folder, { recursive: true, force: true });
        }
    });

    test('should return an empty list for a file that cannot be read', () => {
        expect(readLines('/missing/file.ts')).toEqual([]);
    });
});

describe('compareText', () => {
    test('should order by characters, uppercase before lowercase, the same on every machine', () => {
        expect([ 'b', 'B', 'a', 'a' ].sort(compareText)).toEqual([ 'B', 'a', 'a', 'b' ]);
    });
});
