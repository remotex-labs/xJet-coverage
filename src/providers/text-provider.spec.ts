/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { FileCoverageInterface } from '@services/interfaces/collector-service.interface';

/**
 * Imports
 */

import { xterm } from '@remotex-labs/xansi';
import { textReport } from '@providers/text.provider';
import { CollectorService } from '@services/collector.service';

/**
 * Tests
 */

const cwd = '/project';

// Builds the coverage of a file from line counts, with one function and two branch arms
const file = (path: string, lines: Array<[ number, number ]>, called = 1, arms: [ number, number ] = [ 1, 1 ]): FileCoverageInterface => ({
    file: `${ cwd }/${ path }`,
    path,
    lines: new Map(lines),
    functions: [{ name: 'f', line: 1, column: 1, count: called }],
    branches: [{ line: 1, column: 1, count: arms[0] }, { line: 1, column: 1, count: arms[1] }]
});

// A collector that holds the given files
const collect = (...files: Array<FileCoverageInterface>): CollectorService => {
    const collector = new CollectorService({}, cwd);
    for (const entry of files) collector.files.set(entry.file, entry);

    return collector;
};

// Renders the plain table and returns its lines without the trailing space of each one
const render = (collector: CollectorService, options: object = {}): Array<string> =>
    textReport(collector, { colors: false, maxCols: 80, ...options }).split('\n').map(line => line.trimEnd());

describe('textReport', () => {
    test('should lay the table out as Jest does, with folders and their files indented', () => {
        const collector = collect(
            file('src/math.ts', [[ 1, 1 ], [ 2, 1 ], [ 3, 1 ], [ 4, 1 ], [ 5, 1 ], [ 6, 1 ], [ 7, 1 ], [ 8, 0 ]], 1, [ 1, 0 ]),
            file('src/sign.ts', [[ 1, 1 ]])
        );

        expect(render(collector)).toEqual([
            '----------|---------|----------|---------|---------|----------------------------',
            'File      | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s',
            '----------|---------|----------|---------|---------|----------------------------',
            'All files |   88.88 |       75 |     100 |   88.88 |',
            ' src      |   88.88 |       75 |     100 |   88.88 |',
            '  math.ts |    87.5 |       50 |     100 |    87.5 | 8',
            '  sign.ts |     100 |      100 |     100 |     100 |',
            '----------|---------|----------|---------|---------|----------------------------'
        ]);
    });

    test('should make every line, rules included, exactly maxCols wide', () => {
        const table = textReport(collect(file('src/a.ts', [[ 1, 1 ], [ 2, 0 ]])), { colors: false, maxCols: 80 }).split('\n');

        expect(table.map(line => line.length)).toEqual(table.map(() => 80));
    });

    test('should put a file in the project folder under All files, without a folder row', () => {
        expect(render(collect(file('index.ts', [[ 1, 0 ]], 0, [ 0, 0 ])))[4]).toBe(' index.ts |       0 |        0 |       0 |       0 | 1');
    });

    test('should sort the folders, and the files in each folder, by name', () => {
        const collector = collect(file('src/b.ts', [[ 1, 1 ]]), file('lib/z.ts', [[ 1, 1 ]]), file('src/a.ts', [[ 1, 1 ]]));

        expect(render(collector).slice(4, -1).map(line => line.split('|')[0].trimEnd())).toEqual([ ' lib', '  z.ts', ' src', '  a.ts', '  b.ts' ]);
    });

    test('should list the uncovered lines as ranges', () => {
        const lines: Array<[ number, number ]> = [[ 9, 0 ], [ 3, 0 ], [ 4, 0 ], [ 5, 0 ], [ 6, 1 ], [ 7, 0 ], [ 11, 0 ], [ 12, 0 ]];

        expect(render(collect(file('a.ts', lines)))[4].split('|')[5].trim()).toBe('3-5,7,9,11-12');
    });

    test('should cut a long list from the front, so the last lines stay in view', () => {
        const lines = Array.from({ length: 40 }, (_, index): [ number, number ] => [ index * 2 + 1, 0 ]);
        const cell = render(collect(file('a.ts', lines)), { maxCols: 60 })[4].split('| ')[5];

        expect(cell.startsWith('...')).toBe(true);
        expect(cell.endsWith(',79')).toBe(true);
        expect(cell.length).toBe('Uncovered Line #s'.length);
    });

    test('should leave out full files with skipFull, but still count them in All files', () => {
        const table = render(collect(file('src/full.ts', [[ 1, 1 ]]), file('src/half.ts', [[ 1, 1 ], [ 2, 0 ]])), { skipFull: true });

        expect(table.some(line => line.includes('full.ts'))).toBe(false);
        expect(table[3]).toContain('66.66');
        expect(table[4]).toContain('50');
    });

    test('should leave out files without statements with skipEmpty', () => {
        const empty = { ...file('src/types.ts', []), functions: [], branches: [] };
        const collector = collect(empty, file('src/a.ts', [[ 1, 1 ]]));

        expect(render(collector).some(line => line.includes('types.ts'))).toBe(true);
        expect(render(collector, { skipEmpty: true }).some(line => line.includes('types.ts'))).toBe(false);
    });

    test('should show only All files when nothing was collected', () => {
        expect(render(collect())[3]).toBe('All files |     100 |      100 |     100 |     100 |');
        expect(render(collect())).toHaveLength(5);
    });

    test('should color each cell by its watermark and the uncovered lines red', () => {
        const table = textReport(collect(file('a.ts', [[ 1, 1 ], [ 2, 0 ]], 1, [ 1, 1 ])), { maxCols: 80 }).split('\n');
        const width = table[0].split('|')[5].length - 2;

        expect(table[4]).toContain(xterm.yellow('     50'));
        expect(table[4]).toContain(xterm.green('     100'));
        expect(table[4]).toContain(xterm.red('2'.padEnd(width)));
        expect(textReport(collect(file('a.ts', [[ 1, 0 ]], 0, [ 0, 0 ])), { maxCols: 80 })).toContain(xterm.red('      0'));
    });

    test('should fall back to a width of 100 without a terminal', () => {
        const { columns } = process.stdout;
        Object.defineProperty(process.stdout, 'columns', { value: undefined, configurable: true });
        try {
            const width = textReport(collect(file('a.ts', [[ 1, 1 ]])), { colors: false }).split('\n')[0].length;

            expect(width).toBe(100);
        } finally {
            Object.defineProperty(process.stdout, 'columns', { value: columns, configurable: true });
        }
    });
});
