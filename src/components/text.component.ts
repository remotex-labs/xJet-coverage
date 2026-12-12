/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { InsertInterface } from '@components/interfaces/text-component.interface';

/**
 * Imports
 */

import { CharCode } from '@constants/char.constant';

/**
 * Tells whether a character belongs to a word, as `\w` and `$` match it in a regular expression.
 *
 * @param code - The UTF-16 code of the character
 * @returns `true` for an ASCII letter, a digit, `_`, or `$`
 *
 * @remarks
 * The scanner keeps a run of word characters together as one token, as JavaScript keeps an identifier.
 * Only ASCII counts, as in `\w` without the `u` flag, so a letter outside ASCII is a token of its own.
 *
 * @example
 * ```ts
 * isWordChar('a'.charCodeAt(0)); // true
 * isWordChar('$'.charCodeAt(0)); // true
 * isWordChar('('.charCodeAt(0)); // false
 * ```
 *
 * @since 1.0.0
 */

export function isWordChar(code: number): boolean {
    return (code >= CharCode.LOWER_A && code <= CharCode.LOWER_Z)
        || (code >= CharCode.UPPER_A && code <= CharCode.UPPER_Z)
        || (code >= CharCode.DIGIT_0 && code <= CharCode.DIGIT_9)
        || code === CharCode.UNDERSCORE
        || code === CharCode.DOLLAR;
}

/**
 * Tells whether a character is white space, as `\s` matches it in a regular expression.
 *
 * @param code - The UTF-16 code of the character
 * @returns `true` for a space, a tab, a line break, or any other white space
 *
 * @remarks
 * ASCII is checked by its codes, which covers nearly every character in a source file.
 * Only a character outside ASCII goes to `\s`, which also knows the no-break space,
 * the byte order mark, and the other Unicode spaces.
 *
 * @example
 * ```ts
 * isSpaceChar(' '.charCodeAt(0));      // true
 * isSpaceChar(' '.charCodeAt(0)); // true
 * isSpaceChar('a'.charCodeAt(0));      // false
 * ```
 *
 * @since 1.0.0
 */

export function isSpaceChar(code: number): boolean {
    if (code <= CharCode.SPACE) return code === CharCode.SPACE || (code >= CharCode.TAB && code <= CharCode.CARRIAGE_RETURN);

    return code > CharCode.ASCII_LAST && /\s/.test(String.fromCharCode(code));
}

/**
 * Returns the offset where each line of the code starts.
 *
 * @param code - The code
 * @returns The offsets in order, the first one always `0`
 *
 * @remarks
 * Only `\n` ends a line, so a `\r` before it stays at the end of its line, as source maps count lines.
 * The result is what {@link linePosition} searches.
 *
 * @example
 * ```ts
 * lineStarts('a\nbc\n'); // [ 0, 2, 5 ]
 * ```
 *
 * @since 1.0.0
 */

export function lineStarts(code: string): Array<number> {
    const starts = [ 0 ];
    for (let index = code.indexOf('\n'); index !== -1; index = code.indexOf('\n', index + 1)) starts.push(index + 1);

    return starts;
}

/**
 * Returns the 1-based line and column of an offset.
 *
 * @param starts - The offsets where the lines start, from {@link lineStarts}
 * @param offset - The offset in the code
 * @returns The line and the column
 *
 * @remarks
 * The line comes from a binary search, so a lookup costs a few steps even in a long file.
 * The offset of a `\n` belongs to the line that it ends.
 *
 * @example
 * ```ts
 * const starts = lineStarts('a\nbc\n');
 *
 * linePosition(starts, 0); // [ 1, 1 ]
 * linePosition(starts, 3); // [ 2, 2 ]
 * ```
 *
 * @since 1.0.0
 */

export function linePosition(starts: Array<number>, offset: number): [ number, number ] {
    let low = 0;
    let high = starts.length - 1;
    while (low < high) {
        const middle = (low + high + 1) >> 1;
        if (starts[middle] <= offset) low = middle;
        else high = middle - 1;
    }

    return [ low + 1, offset - starts[low] + 1 ];
}

/**
 * Returns the code with every insertion in place.
 *
 * @param code - The original code
 * @param inserts - The insertions, sorted by offset
 * @returns The new code
 *
 * @remarks
 * Insertions that share an offset go in the order of the list, so a stable sort by offset keeps them nested.
 * The list is not sorted here, since {@link buildSourceMap} reads the same sorted list.
 *
 * @example
 * ```ts
 * applyInserts('a + b', [{ at: 0, text: '(' }, { at: 5, text: ')' }]); // '(a + b)'
 * ```
 *
 * @since 1.0.0
 */

export function applyInserts(code: string, inserts: ReadonlyArray<InsertInterface>): string {
    let out = '';
    let last = 0;
    for (const { at, text } of inserts) {
        out += code.slice(last, at) + text;
        last = at;
    }

    return out + code.slice(last);
}
