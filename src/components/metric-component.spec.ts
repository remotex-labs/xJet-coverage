/**
 * Imports
 */

import { xterm } from '@remotex-labs/xansi';
import { addMetrics, colorByWatermark, emptyMetrics, isFull, percent, rate, tally, watermark } from '@components/metric.component';

/**
 * Tests
 */

describe('tally', () => {
    test('should add every item to the total, and only the ones that ran to the covered', () => {
        const metric = { covered: 0, total: 0 };
        for (const count of [ 3, 0, 1, 0 ]) tally(metric, count);

        expect(metric).toEqual({ covered: 2, total: 4 });
    });
});

describe('percent', () => {
    test('should floor to two decimals, as Istanbul prints it', () => {
        expect(percent({ covered: 6, total: 7 })).toBe(85.71);
        expect(percent({ covered: 1, total: 2 })).toBe(50);
        expect(percent({ covered: 9999, total: 10000 })).toBe(99.99);
    });

    test('should read 100 when there is nothing to cover', () => {
        expect(percent({ covered: 0, total: 0 })).toBe(100);
    });
});

describe('watermark', () => {
    test('should be high from 80, medium from 50, and low below', () => {
        expect([ 100, 80, 79.99, 50, 49.99, 0 ].map(watermark)).toEqual([ 'high', 'high', 'medium', 'medium', 'low', 'low' ]);
    });
});

describe('isFull', () => {
    test('should be true only when lines, functions, and branches are all covered', () => {
        const full = emptyMetrics();
        full.lines = { covered: 3, total: 3 };
        full.branches = { covered: 2, total: 2 };

        expect(isFull(full)).toBe(true);
        expect(isFull({ ...full, branches: { covered: 1, total: 2 } })).toBe(false);
        expect(isFull({ ...full, functions: { covered: 0, total: 1 } })).toBe(false);
    });

    test('should count metrics with nothing to cover as full', () => {
        expect(isFull(emptyMetrics())).toBe(true);
    });
});

describe('addMetrics', () => {
    test('should add every metric into the target and return it', () => {
        const target = emptyMetrics();
        const metrics = {
            lines: { covered: 1, total: 2 },
            statements: { covered: 1, total: 2 },
            functions: { covered: 3, total: 4 },
            branches: { covered: 5, total: 6 }
        };

        expect(addMetrics(addMetrics(target, metrics), metrics)).toBe(target);
        expect(target).toEqual({
            lines: { covered: 2, total: 4 },
            statements: { covered: 2, total: 4 },
            functions: { covered: 6, total: 8 },
            branches: { covered: 10, total: 12 }
        });
    });
});

describe('emptyMetrics', () => {
    test('should return new zero metrics on each call', () => {
        const first = emptyMetrics();
        first.lines.total = 5;

        expect(emptyMetrics().lines).toEqual({ covered: 0, total: 0 });
    });
});

describe('rate', () => {
    test('should round to four places, as Cobertura writes it', () => {
        expect(rate({ covered: 2, total: 3 })).toBe(0.6667);
        expect(rate({ covered: 1, total: 2 })).toBe(0.5);
    });

    test('should read 1 when there is nothing to cover', () => {
        expect(rate({ covered: 0, total: 0 })).toBe(1);
    });
});

describe('colorByWatermark', () => {
    test('should color green from 80, yellow from 50, and red below', () => {
        expect([ 80, 50, 49 ].map(value => colorByWatermark(value, 'x'))).toEqual([ xterm.green('x'), xterm.yellow('x'), xterm.red('x') ]);
    });

    test('should leave the text as it is without colors', () => {
        expect(colorByWatermark(10, 'x', false)).toBe('x');
    });
});
