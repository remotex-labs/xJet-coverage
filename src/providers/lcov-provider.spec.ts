/**
 * Imports
 */

import { lcovReport } from '@providers/lcov.provider';
import { CollectorService } from '@services/collector.service';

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

describe('lcovReport', () => {
    test('should write one LCOV record per file', () => {
        expect(lcovReport(collector())).toBe([
            'TN:',
            `SF:${ file }`,
            'FN:1,f',
            'FN:4,g',
            'FNDA:1,f',
            'FNDA:0,g',
            'FNF:2',
            'FNH:1',
            'BRDA:2,0,0,0',
            'BRDA:4,1,1,3',
            'BRF:2',
            'BRH:1',
            'DA:1,1',
            'DA:2,0',
            'DA:3,0',
            'DA:4,2',
            'DA:5,0',
            'LF:5',
            'LH:2',
            'end_of_record',
            ''
        ].join('\n'));
    });

    test('should write only a newline when nothing was collected', () => {
        expect(lcovReport(new CollectorService({}, '/'))).toBe('\n');
    });
});
