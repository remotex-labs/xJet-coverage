/**
 * Imports
 */

import { applyInserts, isSpaceChar, isWordChar, linePosition, lineStarts } from '@components/text.component';

/**
 * Tests
 */

// Every character from NUL up to the end of the Basic Multilingual Plane, as a string of one UTF-16 unit
const everyChar = Array.from({ length: 0x10000 }, (_, code) => String.fromCharCode(code));

describe('isWordChar', () => {
    test('should accept exactly the characters that \\w and $ match', () => {
        const wrong = everyChar.filter(char => isWordChar(char.charCodeAt(0)) !== /[\w$]/.test(char));

        expect(wrong).toEqual([]);
    });
});

describe('isSpaceChar', () => {
    test('should accept exactly the characters that \\s matches', () => {
        const wrong = everyChar.filter(char => isSpaceChar(char.charCodeAt(0)) !== /\s/.test(char));

        expect(wrong).toEqual([]);
    });
});

describe('lineStarts', () => {
    test('should start with 0 and add the offset after each line feed', () => {
        expect(lineStarts('')).toEqual([ 0 ]);
        expect(lineStarts('a\nbc\n')).toEqual([ 0, 2, 5 ]);
    });

    test('should leave a carriage return on the line that it ends', () => {
        expect(lineStarts('a\r\nb')).toEqual([ 0, 3 ]);
    });
});

describe('linePosition', () => {
    const code = 'a\nbc\n\nd';
    const starts = lineStarts(code);

    test('should return the 1-based line and column of every offset', () => {
        const expected = [ ...code ].map((_, offset) => {
            const before = code.slice(0, offset).split('\n');

            return [ before.length, before.at(-1)!.length + 1 ];
        });

        expect([ ...code ].map((_, offset) => linePosition(starts, offset))).toEqual(expected);
    });

    test('should put a line feed on the line that it ends', () => {
        expect(linePosition(starts, 1)).toEqual([ 1, 2 ]);
    });

    test('should work with one line', () => {
        expect(linePosition([ 0 ], 5)).toEqual([ 1, 6 ]);
    });
});

describe('applyInserts', () => {
    test('should return the code as it is without insertions', () => {
        expect(applyInserts('a + b', [])).toBe('a + b');
    });

    test('should put each text at its offset, the start and the end included', () => {
        expect(applyInserts('a + b', [{ at: 0, text: '(' }, { at: 1, text: '!' }, { at: 5, text: ')' }])).toBe('(a! + b)');
    });

    test('should keep the order of the list for texts that share an offset', () => {
        expect(applyInserts('x', [{ at: 0, text: '((' }, { at: 0, text: '[' }, { at: 1, text: ']' }, { at: 1, text: '))' }])).toBe('(([x]))');
    });
});
