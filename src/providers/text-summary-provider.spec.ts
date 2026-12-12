/**
 * Imports
 */

import { strip, xterm } from '@remotex-labs/xansi';
import { CollectorService } from '@services/collector.service';
import { textSummaryReport } from '@providers/text-summary.provider';

/**
 * Tests
 */

const file = '/outside/project/src/a.ts';

const collector = (): CollectorService => {
    const result = new CollectorService({}, '/outside/project');
    result.files.set(file, {
        file,
        path: 'src/a.ts',
        lines: new Map([[ 1, 1 ], [ 2, 0 ], [ 3, 0 ], [ 4, 2 ], [ 5, 0 ]]),
        functions: [{ name: 'f', line: 1, column: 1, count: 1 }, { name: 'g', line: 4, column: 1, count: 0 }],
        branches: [{ line: 2, column: 3, count: 0 }, { line: 4, column: 3, count: 3 }]
    });

    return result;
};

describe('textSummaryReport', () => {
    test('should print the four totals between two rules', () => {
        expect(strip(textSummaryReport(collector())).split('\n')).toEqual([
            `${ '='.repeat(31) } Coverage summary ${ '='.repeat(31) }`,
            'Statements   : 40% ( 2/5 )',
            'Branches     : 50% ( 1/2 )',
            'Functions    : 50% ( 1/2 )',
            'Lines        : 40% ( 2/5 )',
            '='.repeat(80)
        ]);
    });

    test('should color each row by its percentage', () => {
        const lines = textSummaryReport(collector()).split('\n');

        expect(lines[1]).toBe(xterm.red('Statements   : 40% ( 2/5 )'));
        expect(lines[2]).toBe(xterm.yellow('Branches     : 50% ( 1/2 )'));
    });

    test('should leave out the colors with colors set to false', () => {
        const plain = textSummaryReport(collector(), { colors: false });

        expect(plain).toBe(strip(textSummaryReport(collector())));
        expect(plain).not.toContain('\x1b[');
    });
});
