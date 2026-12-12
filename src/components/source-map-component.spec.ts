/**
 * Imports
 */

import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Bias, SourceService } from '@remotex-labs/xmap';
import { applyInserts } from '@components/text.component';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { buildSourceMap, readLinkedMap } from '@components/source-map.component';

/**
 * Tests
 */

const file = '/project/dist/math.js';
const linked = { version: 3, sources: [ '../src/math.ts' ], sourcesContent: [ 'export const a: number = 1;\n' ], names: [], mappings: 'AAAA,aAAa' };

// Decodes the map inside a sourceMappingURL comment
const decode = (comment: string): any => JSON.parse(Buffer.from(comment.slice(comment.indexOf('base64,') + 7), 'base64').toString());

describe('readLinkedMap', () => {
    test('should return the source as it is when it links no map', () => {
        expect(readLinkedMap('export const a = 1;\n', file)).toEqual({ code: 'export const a = 1;\n' });
    });

    test('should read a base64 data URL and remove the comment, keeping every line in place', () => {
        const comment = `//# sourceMappingURL=data:application/json;base64,${ Buffer.from(JSON.stringify(linked)).toString('base64') }`;
        const { code, input } = readLinkedMap(`export const a = 1;\n${ comment }\n`, file);

        expect(code).toBe('export const a = 1;\n\n');
        expect(input!.map.sources).toEqual([ '../src/math.ts' ]);
    });

    test('should read a data URL that is not base64', () => {
        const { input } = readLinkedMap(`a;\n//# sourceMappingURL=data:application/json,${ encodeURIComponent(JSON.stringify(linked)) }\n`, file);

        expect(input!.map.sources).toEqual([ '../src/math.ts' ]);
    });

    test('should read a map in a file beside the code', () => {
        const folder = mkdtempSync(join(tmpdir(), 'xjet-map-'));
        try {
            writeFileSync(join(folder, 'math.js.map'), JSON.stringify(linked));
            const { input } = readLinkedMap('a;\n//# sourceMappingURL=math.js.map\n', join(folder, 'math.js'));

            expect(input!.map.sourcesContent).toEqual(linked.sourcesContent);
        } finally {
            rmSync(folder, { recursive: true, force: true });
        }
    });

    test('should follow the last comment, as the engines do', () => {
        const other = { ...linked, sources: [ 'other.ts' ] };
        const url = (map: object): string => `data:application/json,${ encodeURIComponent(JSON.stringify(map)) }`;
        const { input } = readLinkedMap(`a;\n//# sourceMappingURL=${ url(linked) }\n//# sourceMappingURL=${ url(other) }\n`, file);

        expect(input!.map.sources).toEqual([ 'other.ts' ]);
    });

    test('should keep the comment when the map is missing or broken', () => {
        const missing = 'a;\n//# sourceMappingURL=missing.js.map\n';
        const broken = 'a;\n//# sourceMappingURL=data:application/json,{\n';

        expect(readLinkedMap(missing, file)).toEqual({ code: missing });
        expect(readLinkedMap(broken, file)).toEqual({ code: broken });
    });
});

describe('buildSourceMap', () => {
    const code = 'export function f(a) {\n    return a > 1 ? a : -a;\n}\n';
    const inserts = [{ at: 34, text: '(count(), ' }, { at: 35, text: ')' }, { at: 38, text: '(count(), ' }, { at: 39, text: ')' }];

    test('should map every token of the new code back to the same token of the original', () => {
        const output = applyInserts(code, inserts);
        const map = decode(buildSourceMap(code, '/project/src/math.js', inserts));
        const source = new SourceService(map, '/project/src/math.js');
        const lines = output.split('\n');

        for (const token of [ 'return', 'a', '>', '1', '-a' ]) {
            const column = lines[1].lastIndexOf(token);
            const position = source.getPosition(2, column + 1, Bias.BOUND)!;

            expect(code.split('\n')[1].slice(position.column - 1, position.column - 1 + token.length)).toBe(token);
        }

        expect(map.sources).toEqual([ 'math.js' ]);
        expect(map.sourcesContent).toEqual([ code ]);
    });

    test('should point through a linked map at its sources, as it wrote them', () => {
        const { code: stripped, input } = readLinkedMap(
            `export const a = 1;\n//# sourceMappingURL=data:application/json,${ encodeURIComponent(JSON.stringify(linked)) }\n`, file
        );
        const map = decode(buildSourceMap(stripped, file, [], input));

        expect(map.sources).toEqual([ '../src/math.ts' ]);
        expect(map.sourcesContent).toEqual(linked.sourcesContent);
        expect(new SourceService(map, file).getPosition(1, 14, Bias.LOWER_BOUND)!.column).toBe(14);
    });

    test('should end with one line break', () => {
        expect(buildSourceMap('a', file, [])).toMatch(/^\/\/# sourceMappingURL=data:application\/json;base64,\S+\n$/);
    });
});
