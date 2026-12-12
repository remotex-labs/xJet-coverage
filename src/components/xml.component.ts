/**
 * Imports
 */

import { XML_ENTITIES, XML_ESCAPE } from '@constants/report.constant';

/**
 * Escapes text for an XML attribute or element, dropping the characters that XML forbids.
 *
 * @param text - The text
 * @returns The escaped text
 *
 * @remarks
 * One pass of one regular expression finds both the characters to escape and the ones to drop.
 * Text with neither comes back as it is.
 *
 * @example
 * ```ts
 * escapeXml('a < b & "c"'); // 'a &lt; b &amp; &quot;c&quot;'
 * ```
 *
 * @since 1.0.0
 */

export function escapeXml(text: string): string {
    return text.replace(XML_ESCAPE, entity);
}

/**
 * Formats XML attributes, escaping each value and leaving out the undefined ones.
 *
 * @param values - The attributes by name
 * @returns The attributes, each with a leading space, or an empty string without any
 *
 * @remarks
 * The attributes keep the order of the object, so a report writes them in the order that it lists them.
 *
 * @example
 * ```ts
 * xmlAttributes({ name: 'a<b', count: 3, skipped: undefined }); // ' name="a&lt;b" count="3"'
 * ```
 *
 * @since 1.0.0
 */

export function xmlAttributes(values: Record<string, string | number | undefined>): string {
    let attributes = '';
    for (const name in values) {
        const value = values[name];
        if (value !== undefined) attributes += ` ${ name }="${ escapeXml(String(value)) }"`;
    }

    return attributes;
}

/**
 * Returns the entity of a character that XML escapes, or nothing for a character that it forbids.
 *
 * @param char - The character that {@link XML_ESCAPE} matched
 * @returns The entity, or an empty string
 *
 * @remarks
 * A module function, so `replace` reuses one callback rather than a new one per call.
 *
 * @since 1.0.0
 */

function entity(char: string): string {
    return XML_ENTITIES[char] ?? '';
}
