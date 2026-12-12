/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { NodeType } from '@components/interfaces/node-component.interface';

/**
 * Imports
 */

import { parseSync } from 'oxc-parser';
import { functionName, isCounted, isSkipped } from '@components/node.component';

/**
 * Tests
 */

// Parses TypeScript and returns its first statement
const first = (code: string): NodeType => <NodeType> <unknown> parseSync('test.ts', code).program.body[0];

// Finds the first function in the code, with the node that holds it
const find = (code: string): [ NodeType, NodeType | undefined ] => {
    const walk = (node: NodeType, parent?: NodeType): [ NodeType, NodeType | undefined ] | undefined => {
        if (/Function/.test(node.type)) return [ node, parent ];
        for (const value of Object.values(node)) {
            for (const child of [ value ].flat()) {
                const found = child && typeof child === 'object' && 'type' in child ? walk(<NodeType> child, node) : undefined;
                if (found) return found;
            }
        }

        return undefined;
    };

    return walk(<NodeType> <unknown> parseSync('test.ts', code).program)!;
};

describe('isSkipped', () => {
    test('should skip types, enums, namespaces, and declarations that run nothing', () => {
        const skipped = [
            'interface A { a: number }',
            'type B = string;',
            'enum E { A }',
            'namespace N { export const a = 1; }',
            'declare const c: number;',
            'declare function f(): void;'
        ];

        expect(skipped.map(code => isSkipped(first(code)))).toEqual(skipped.map(() => true));
    });

    test('should keep code that runs', () => {
        expect(isSkipped(first('const a = 1;'))).toBe(false);
        expect(isSkipped(first('class C {}'))).toBe(false);
    });
});

describe('isCounted', () => {
    test('should count statements that run, and exports of them', () => {
        const counted = [ 'const a = 1;', 'a();', 'if (a) {}', 'export const b = 1;', 'export default a + 1;' ];

        expect(counted.map(code => isCounted(first(code)))).toEqual(counted.map(() => true));
    });

    test('should not count imports, re-exports, declarations, directives, or empty statements', () => {
        const uncounted = [
            'import a from \'a\';',
            'export * from \'a\';',
            'export { a } from \'a\';',
            'function f() {}',
            'class C {}',
            'export function g() {}',
            'export default class {}',
            '\'use strict\';',
            ';',
            'export interface A {}'
        ];

        expect(uncounted.map(code => isCounted(first(code)))).toEqual(uncounted.map(() => false));
    });
});

describe('functionName', () => {
    test('should name a function by itself, its variable, or the member that holds it', () => {
        const names = [
            [ 'function own() {}', 'own' ],
            [ 'const arrow = () => 1;', 'arrow' ],
            [ 'const expression = function named() {};', 'named' ],
            [ 'class C { method() {} }', 'method' ],
            [ 'class C { constructor() {} }', 'constructor' ],
            [ 'class C { #hidden() {} }', '#hidden' ],
            [ 'class C { get size() { return 1; } }', 'size' ],
            [ 'class C { field = () => 1; }', 'field' ],
            [ 'const object = { short() {} };', 'short' ]
        ];

        expect(names.map(([ code ]) => functionName(...find(code)))).toEqual(names.map(([ , name ]) => name));
    });

    test('should leave a function without a name, or with a computed key, anonymous', () => {
        expect(functionName(...find('export default function () {}'))).toBe('(anonymous)');
        expect(functionName(...find('[ 1 ].map(() => 2);'))).toBe('(anonymous)');
        expect(functionName(...find('class C { [Symbol.iterator]() {} }'))).toBe('(anonymous)');
    });
});
