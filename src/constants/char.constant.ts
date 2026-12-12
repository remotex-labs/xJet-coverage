/**
 * The UTF-16 codes of the characters that the source map scanner tells apart.
 *
 * @remarks
 * A `const enum` leaves no object behind: esbuild writes each value in place where it is used,
 * so the scanner compares plain numbers and the names only exist in the source.
 * The codes from `TAB` to `CARRIAGE_RETURN` are consecutive, so the scanner checks them as one range.
 *
 * @example
 * ```ts
 * code.charCodeAt(index) === CharCode.LINE_FEED; // true at the end of a line
 * ```
 *
 * @since 1.0.0
 */

export const enum CharCode {
    TAB = 9,
    LINE_FEED = 10,
    VERTICAL_TAB = 11,
    FORM_FEED = 12,
    CARRIAGE_RETURN = 13,
    SPACE = 32,
    DOLLAR = 36,
    DIGIT_0 = 48,
    DIGIT_9 = 57,
    UPPER_A = 65,
    UPPER_Z = 90,
    UNDERSCORE = 95,
    LOWER_A = 97,
    LOWER_Z = 122,
    ASCII_LAST = 127
}
