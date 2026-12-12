/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { SourceMapInterface } from '@remotex-labs/xmap';
import type { InsertInterface } from '@components/interfaces/text-component.interface';
import type { LinkedMapInterface, LinkedSourceInterface } from '@components/interfaces/source-map-component.interface';

/**
 * Imports
 */

import { readFileSync } from 'node:fs';
import { CharCode } from '@constants/char.constant';
import { MAP_COMMENT } from '@constants/probe.constant';
import { isSpaceChar, isWordChar } from '@components/text.component';
import { basename, Bias, createOffset, dirname, encodeSegment, resolve, SourceService } from '@remotex-labs/xmap';

/**
 * Reads the source map that a file links, and returns the code without its comment.
 *
 * @param source - The code of the file
 * @param file - The absolute path of the file
 * @returns The code and the map, or the source as it is when it links no map or the map cannot be read
 *
 * @remarks
 * The last `sourceMappingURL` comment wins, as in the engines.
 * A `data:` URL is decoded in place, base64 or not, and any other URL is read as a path relative to the file.
 * Only the characters of the comment are removed, so every line keeps its place.
 *
 * @example
 * ```ts
 * const { code, input } = readLinkedMap(await readFile(path, 'utf8'), path);
 *
 * input?.map.sources; // [ '../src/math.ts' ]
 * ```
 *
 * @since 1.0.0
 */

export function readLinkedMap(source: string, file: string): LinkedSourceInterface {
    const comment = [ ...source.matchAll(MAP_COMMENT) ].at(-1);
    const input = comment ? readMap(comment[1], file) : undefined;
    if (!comment || !input) return { code: source };

    return { code: source.slice(0, comment.index) + source.slice(comment.index + comment[0].length), input };
}

/**
 * Reads a source map from the URL of its comment.
 *
 * @param url - The URL that the comment holds
 * @param file - The absolute path of the file that links the map
 * @returns The map, or `undefined` when it is missing or broken
 *
 * @remarks
 * Any error, from a missing file to broken JSON, means there is no map to follow.
 *
 * @since 1.0.0
 */

function readMap(url: string, file: string): LinkedMapInterface | undefined {
    try {
        const comma = url.indexOf(',');
        const json = !url.startsWith('data:')
            ? readFileSync(resolve(dirname(file), decodeURIComponent(url)), 'utf8')
            : url.slice(0, comma).endsWith(';base64')
                ? Buffer.from(url.slice(comma + 1), 'base64').toString('utf8')
                : decodeURIComponent(url.slice(comma + 1));

        const map = <SourceMapInterface> JSON.parse(json);

        return { map, service: new SourceService(map, file) };
    } catch {
        return undefined;
    }
}

/**
 * Builds the inline source map from the code with its insertions back to the original.
 *
 * @param code - The original code
 * @param file - The absolute path of the file
 * @param inserts - The insertions, sorted by offset, none of which holds a line break
 * @param input - The map that the file linked, when it had one
 * @returns The `sourceMappingURL` comment, with a line break at the end
 *
 * @remarks
 * One pass over the code maps every word and every other symbol to its original column.
 * The pass adds up the length of the text inserted before each token on the same line,
 * since no insertion holds a line break and lines never move.
 * Segments use the encoding of xMap.
 *
 * With an input map, each token is looked up in it instead,
 * and the new map names the sources of the input map as it wrote them, since a bundler follows only one map per file.
 * A token that the input map does not cover is left unmapped.
 *
 * @example
 * ```ts
 * const inserts = [{ at: 0, text: '__xJetCov().statements[0]++;' }];
 *
 * applyInserts(code, inserts) + buildSourceMap(code, file, inserts);
 * ```
 *
 * @since 1.0.0
 */

export function buildSourceMap(code: string, file: string, inserts: ReadonlyArray<InsertInterface>, input?: LinkedMapInterface): string {
    const offset = createOffset();
    const lines: Array<string> = [];
    let segments: Array<string> = [];
    let [ line, start, shift, next, word ] = [ 0, 0, 0, 0, false ];

    for (let index = 0; index <= code.length; index++) {
        while (next < inserts.length && inserts[next].at <= index) shift += inserts[next++].text.length;

        const char = index < code.length ? code.charCodeAt(index) : CharCode.LINE_FEED;
        if (char === CharCode.LINE_FEED) {
            lines.push(segments.join(','));
            [ segments, line, start, shift, word, offset.generatedColumn ] = [[], line + 1, index + 1, 0, false, 0 ];
            continue;
        }

        const isWord = isWordChar(char);
        if (isSpaceChar(char) || (isWord && word)) {
            word = isWord;
            continue;
        }

        word = isWord;
        const column = index - start;
        const original = input ? input.service.getPosition(line + 1, column + 1, Bias.LOWER_BOUND) : undefined;
        if (input && !original) continue;

        segments.push(encodeSegment(offset, {
            line: original ? original.line : line + 1,
            column: original ? original.column : column + 1,
            nameIndex: null,
            sourceIndex: original ? original.sourceIndex : 0,
            generatedLine: line + 1,
            generatedColumn: column + shift + 1
        }));
    }

    const { sources, sourcesContent, sourceRoot } = input?.map ?? { sources: [ basename(file) ], sourcesContent: [ code ] };
    const map = { version: 3, sources, sourcesContent, sourceRoot: sourceRoot ?? undefined, names: [], mappings: lines.join(';') };

    return `//# sourceMappingURL=data:application/json;base64,${ Buffer.from(JSON.stringify(map)).toString('base64') }\n`;
}
