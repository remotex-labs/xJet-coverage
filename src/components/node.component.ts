/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { NodeType } from '@components/interfaces/node-component.interface';

/**
 * Imports
 */

import { OWNER_NODES, TYPE_NODES, UNCOUNTED_NODES } from '@constants/probe.constant';

/**
 * Tells whether a node holds no code that runs: types, ambient declarations, and enums.
 *
 * @param node - The node
 * @returns `true` to leave the node and everything inside it alone
 *
 * @remarks
 * A `declare` on a class, a variable, or a function makes it ambient, so it has nothing to count either.
 *
 * @example
 * ```ts
 * isSkipped(program.body[0]); // true for: interface A { a: number }
 * ```
 *
 * @since 1.0.0
 */

export function isSkipped(node: NodeType): boolean {
    return TYPE_NODES[node.type] || node.declare === true;
}

/**
 * Tells whether a statement in a list counts as a statement, as Istanbul counts them.
 *
 * @param node - The statement
 * @returns `false` for imports, re-exports, declarations that run nothing, and directives such as `'use strict'`
 *
 * @remarks
 * An export counts as the declaration that it wraps,
 * so `export const a = 1` counts and `function f() {}` does not.
 *
 * @example
 * ```ts
 * isCounted(program.body[0]); // true for: export const a = 1
 * ```
 *
 * @since 1.0.0
 */

export function isCounted(node: NodeType): boolean {
    if (isSkipped(node) || UNCOUNTED_NODES[node.type] || node.directive) return false;
    if (node.type === 'ExportNamedDeclaration') return !!node.declaration && isCounted(node.declaration);
    if (node.type === 'ExportDefaultDeclaration') return !UNCOUNTED_NODES[node.declaration!.type];

    return true;
}

/**
 * Returns the name of a function.
 *
 * @param node - The function
 * @param parent - The node that holds it
 * @returns Its own name, the name of the variable, property, or method that holds it, or `(anonymous)`
 *
 * @remarks
 * A computed key such as `[Symbol.iterator]` gives no name, so the function stays `(anonymous)`.
 * A private name keeps its `#`, and a class constructor is always `constructor`.
 *
 * @example
 * ```ts
 * functionName(arrow, declarator); // 'sign' for: const sign = (n: number) => n
 * ```
 *
 * @since 1.0.0
 */

export function functionName(node: NodeType, parent?: NodeType): string {
    if (parent?.kind === 'constructor') return 'constructor';

    let named = node.id;
    if (!named && parent?.type === 'VariableDeclarator') named = parent.id;
    else if (!named && parent && OWNER_NODES[parent.type] && !parent.computed) named = parent.key;

    if (named?.type === 'PrivateIdentifier') return `#${ named.name }`;

    return named?.type === 'Identifier' ? named.name! : '(anonymous)';
}
