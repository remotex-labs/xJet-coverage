/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { Loader, Plugin } from 'esbuild';
import type { ParserOptions } from 'oxc-parser';
import type { InsertInterface } from '@components/interfaces/text-component.interface';
import type { LinkedMapInterface } from '@components/interfaces/source-map-component.interface';
import type { NodeType, ProbeMetaInterface } from '@services/interfaces/probe-service.interface';

/**
 * Imports
 */

import { readFile } from 'node:fs/promises';
import { relative } from '@remotex-labs/xmap';
import { parseSync, rawTransferSupported, visitorKeys } from 'oxc-parser';
import { buildSourceMap, readLinkedMap } from '@components/source-map.component';
import { applyInserts, linePosition, lineStarts } from '@components/text.component';
import { COUNTERS, COVERAGE_GLOBAL, FUNCTION_NODES, LOOP_NODES, OWNER_NODES, SCRIPT, STATEMENT_LISTS, TYPE_NODES, UNCOUNTED_NODES } from '@constants/probe.constant';

/**
 * Tells whether a node holds no code that runs: types, ambient declarations, and enums.
 *
 * @param node - The node
 * @returns `true` to leave the node and everything inside it alone
 *
 * @remarks
 * A `declare` on a class, a variable, or a function makes it ambient, so it has nothing to count either.
 *
 * @since 1.0.0
 */

function isSkipped(node: NodeType): boolean {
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
 * @since 1.0.0
 */

function isCounted(node: NodeType): boolean {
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
 * @since 1.0.0
 */

function functionName(node: NodeType, parent?: NodeType): string {
    if (parent?.kind === 'constructor') return 'constructor';

    let named = node.id;
    if (!named && parent?.type === 'VariableDeclarator') named = parent.id;
    else if (!named && parent && OWNER_NODES[parent.type] && !parent.computed) named = parent.key;

    if (named?.type === 'PrivateIdentifier') return `#${ named.name }`;

    return named?.type === 'Identifier' ? named.name! : '(anonymous)';
}

/**
 * Adds counters to one source file, so the code counts its own statements, functions, and branches as it runs.
 *
 * @remarks
 * The code is parsed with oxc, a native parser, and the counters go in as text.
 * They are plain JavaScript on `globalThis`, so the coverage works on any engine that runs the code, local or remote.
 * Each counter's source position is recorded at build time in {@link ProbeService.meta},
 * and travels with the counts, so the host needs no source map to read them.
 *
 * No inserted text holds a line break, so every line stays where it was,
 * and the inline source map moves every token back to its original column.
 * A file that already links a source map, such as JavaScript compiled from TypeScript, keeps it:
 * its comment is removed, and the new map points through it to the original sources.
 *
 * One instance covers one file. {@link ProbeService.instrument} does the work once and returns the same text after that.
 *
 * @example
 * ```ts
 * const probe = new ProbeService('export const sign = (n: number) => n < 0 ? -1 : 1;', '/project/src/sign.ts');
 *
 * probe.instrument(); // the code with its counters, the helper, and the inline source map
 * probe.meta;         // { statements: [[ 1, 1 ]], functions: [[ 'sign', 1, 21 ]], branches: [[ 1, 44 ], [ 1, 49 ]] }
 * ```
 *
 * @see probePlugin
 * @see buildSourceMap
 *
 * @since 1.0.0
 */

export class ProbeService {
    /**
     * The source positions of the counters, filled by {@link ProbeService.instrument}.
     *
     * @remarks
     * The helper that the instrumented code carries holds a copy of it,
     * so the counts that come back from the engine already include it.
     *
     * @example
     * ```ts
     * const probe = new ProbeService('export const a = 1;', '/project/src/a.ts');
     * probe.instrument();
     *
     * probe.meta; // { statements: [[ 1, 1 ]], functions: [], branches: [] }
     * ```
     *
     * @since 1.0.0
     */

    readonly meta: ProbeMetaInterface = { statements: [], functions: [], branches: [] };

    /**
     * The code to instrument, without the source map comment that it linked.
     *
     * @since 1.0.0
     */

    private readonly code: string;

    /**
     * The source map that the file already linked, when it had one that could be read.
     *
     * @since 1.0.0
     */

    private readonly input?: LinkedMapInterface;

    /**
     * The offset where each line of the code starts.
     *
     * @since 1.0.0
     */

    private readonly starts: Array<number>;

    /**
     * The text to insert, in the order that the walk adds it.
     *
     * @since 1.0.0
     */

    private readonly inserts: Array<InsertInterface> = [];

    /**
     * The closing text of the nodes that the walk is inside, added to the inserts once their children are done.
     *
     * @since 1.0.0
     */

    private readonly closing: Array<InsertInterface> = [];

    /**
     * The instrumented code, once {@link ProbeService.instrument} built it.
     *
     * @since 1.0.0
     */

    private output?: string;

    /**
     * Reads the source map that the file links, and finds where its lines start.
     *
     * @param source - The source code of the file
     * @param file - The absolute path of the file, the key of its counters
     *
     * @remarks
     * Nothing is parsed yet. The work happens on the first call to {@link ProbeService.instrument}.
     *
     * @example
     * ```ts
     * const probe = new ProbeService(await readFile(path, 'utf8'), path);
     * ```
     *
     * @since 1.0.0
     */

    constructor(private readonly source: string, readonly file: string) {
        ({ code: this.code, input: this.input } = readLinkedMap(source, file));
        this.starts = lineStarts(this.code);
    }

    /**
     * Returns the code with its counters, the helper that holds them, and an inline source map.
     *
     * @returns The instrumented code, or the source as it is when it does not parse or holds nothing to count
     *
     * @remarks
     * Code that does not parse comes back as it is, so the bundler reports the error with its own message.
     * A file with only types, imports, and declarations comes back as it is too, and adds no counters.
     *
     * The helper is a function declaration, so it hoists, and a counter works even in code
     * that runs before the line that defines it.
     * The call after it registers the file when it loads,
     * so a file whose functions never run still shows up as uncovered.
     *
     * @example
     * ```ts
     * const probe = new ProbeService('export const a = 1;', '/project/src/a.ts');
     *
     * probe.instrument().startsWith('__xJetCov().statements[0]++'); // true
     * ```
     *
     * @since 1.0.0
     */

    instrument(): string {
        if (this.output !== undefined) return this.output;

        // Raw transfer reads the AST straight from the memory of the parser, without a JSON round trip, about three times faster
        const options: ParserOptions & { experimentalRawTransfer?: boolean } = { experimentalRawTransfer: rawTransferSupported() };
        const { program, errors } = parseSync(this.file, this.code, options);
        if (errors.length) return this.output = this.source;

        this.visit(<NodeType> <unknown> program);
        if (!this.meta.statements.length && !this.meta.functions.length) return this.output = this.source;

        const { statements, functions, branches } = this.meta;
        const zeros = (list: Array<unknown>): string => `Array(${ list.length }).fill(0)`;
        const counts = `statements: ${ zeros(statements) }, functions: ${ zeros(functions) }, branches: ${ zeros(branches) }`;
        const table = `(globalThis.${ COVERAGE_GLOBAL } || (globalThis.${ COVERAGE_GLOBAL } = {}))`;
        const helper = `\n${ COUNTERS }();\nfunction ${ COUNTERS }() { return ${ COUNTERS }.counts || `
            + `(${ COUNTERS }.counts = ${ table }[${ JSON.stringify(this.file) }] = { meta: ${ JSON.stringify(this.meta) }, ${ counts } }); }\n`;

        // A stable sort keeps the walk order of the texts that share an offset, which is how they nest
        this.inserts.sort((a, b) => a.at - b.at);

        return this.output = `${ applyInserts(this.code, this.inserts) }${ helper }${ buildSourceMap(this.code, this.file, this.inserts, this.input) }`;
    }

    /**
     * Returns the counter of a statement, with the semicolon that ends it.
     *
     * @param node - The statement
     * @returns The counter
     *
     * @remarks
     * Each call records the position of the statement, so it is called once per counter.
     *
     * @since 1.0.0
     */

    private statement(node: NodeType): string {
        return `${ COUNTERS }().statements[${ this.meta.statements.push(linePosition(this.starts, node.start)) - 1 }]++;`;
    }

    /**
     * Returns the counter of a branch arm, as an expression.
     *
     * @param node - The node where the arm starts
     * @returns The counter
     *
     * @remarks
     * Each call records the position of the arm, so it is called once per counter.
     *
     * @since 1.0.0
     */

    private branch(node: NodeType): string {
        return `${ COUNTERS }().branches[${ this.meta.branches.push(linePosition(this.starts, node.start)) - 1 }]++`;
    }

    /**
     * Wraps a node in text, so the opening text goes before it and the closing text after it.
     *
     * @param node - The node
     * @param open - The text before the node
     * @param close - The text after the node
     *
     * @remarks
     * The closing text waits until the walk leaves the node,
     * so the text of a nested node closes before the text of the node around it.
     *
     * @since 1.0.0
     */

    private wrap(node: NodeType, open: string, close: string): void {
        this.inserts.push({ at: node.start, text: open });
        this.closing.push({ at: node.end, text: close });
    }

    /**
     * Counts the body of an `if`, an `else`, or a loop.
     *
     * @param body - The body
     * @param head - The branch counter to run first, or an empty string for a loop
     *
     * @remarks
     * A block gets the branch counter after its `{`, and its statements count on their own.
     * A body without braces gets braces, so it can hold the counters and still be one statement.
     *
     * @since 1.0.0
     */

    private body(body: NodeType, head: string): void {
        if (body.type !== 'BlockStatement') this.wrap(body, `{ ${ head ? `${ head };` : '' }${ this.statement(body) } `, ' }');
        else if (head) this.inserts.push({ at: body.start + 1, text: `${ head };` });
    }

    /**
     * Counts a function each time it is called.
     *
     * @param node - The function
     * @param parent - The node that holds it
     *
     * @remarks
     * A method, an accessor, or a class field gives the function its name and its position,
     * so the report points at the line where the member starts.
     * An arrow with an expression body gets the counter as the first part of a comma expression.
     *
     * @since 1.0.0
     */

    private func(node: NodeType, parent?: NodeType): void {
        const body = <NodeType> node.body;
        const owner = parent && OWNER_NODES[parent.type] && parent.value === node ? parent : node;
        const index = this.meta.functions.push([ functionName(node, parent), ...linePosition(this.starts, owner.start) ]) - 1;
        const counter = `${ COUNTERS }().functions[${ index }]++`;

        if (body.type === 'BlockStatement') this.inserts.push({ at: body.start + 1, text: `${ counter };` });
        else this.wrap(body, `(${ counter }, `, ')');
    }

    /**
     * Adds the counters of a node, then walks its children.
     *
     * @param node - The node
     * @param parent - The node that holds it
     *
     * @remarks
     * Opening text goes in before the children and closing text after them,
     * so the insertions of nested nodes nest in the right order.
     * The children come from the visitor keys of oxc, in source order.
     *
     * @since 1.0.0
     */

    private visit(node: NodeType, parent?: NodeType): void {
        if (isSkipped(node)) return;
        const { type } = node;
        const depth = this.closing.length;

        const list = STATEMENT_LISTS[type];
        if (list) {
            const statements = <Array<NodeType>> node[list];
            if (type === 'SwitchCase') this.inserts.push({ at: statements[0]?.start ?? node.end, text: `${ this.branch(node) };` });
            for (const statement of statements) {
                if (isCounted(statement)) this.inserts.push({ at: statement.start, text: this.statement(statement) });
            }
        }

        if (FUNCTION_NODES[type] && node.body) this.func(node, parent);

        if (type === 'IfStatement') {
            this.body(<NodeType> node.consequent, this.branch(<NodeType> node.consequent));
            if (node.alternate) this.body(node.alternate, this.branch(node.alternate));
            else this.closing.push({ at: node.end, text: ` else { ${ this.branch(node) }; }` });
        } else if (LOOP_NODES[type]) {
            this.body(<NodeType> node.body, '');
        } else if (type === 'ConditionalExpression' || type === 'LogicalExpression') {
            const [ first, second ] = type === 'LogicalExpression'
                ? [ node.left!, node.right! ]
                : [ <NodeType> node.consequent, node.alternate! ];

            this.wrap(first, `(${ this.branch(first) }, `, ')');
            this.wrap(second, `(${ this.branch(second) }, `, ')');
        }

        for (const key of visitorKeys[type] ?? []) {
            const child = <NodeType | Array<NodeType | null> | null> node[key];
            if (Array.isArray(child)) {
                for (const item of child) if (item?.type) this.visit(item, node);
            } else if (child?.type) {
                this.visit(child, node);
            }
        }

        for (let index = depth; index < this.closing.length; index++) this.inserts.push(this.closing[index]);
        this.closing.length = depth;
    }
}

/**
 * Returns the esbuild plugin that instruments the files that coverage includes.
 *
 * @param included - Whether a path, relative to the working folder and with `/` separators, is covered
 * @param cwd - The working folder
 * @returns The plugin
 *
 * @remarks
 * Files outside the working folder and `.d.ts` files are never instrumented.
 * Every other script that `included` accepts goes through {@link ProbeService},
 * and keeps the loader of its extension.
 *
 * @example
 * ```ts
 * await build({ entryPoints: [ 'src/main.ts' ], bundle: true, plugins: [ probePlugin(path => path.startsWith('src/')) ] });
 * ```
 *
 * @since 1.0.0
 */

export function probePlugin(included: (path: string) => boolean, cwd: string = process.cwd()): Plugin {
    return {
        name: 'xjet-coverage',
        setup(build): void {
            build.onLoad({ filter: SCRIPT, namespace: 'file' }, async args => {
                const path = relative(cwd, args.path);
                if (args.path.endsWith('.d.ts') || path.startsWith('..') || !included(path)) return undefined;

                return {
                    loader: <Loader> SCRIPT.exec(args.path)![1],
                    contents: new ProbeService(await readFile(args.path, 'utf8'), args.path).instrument()
                };
            });
        }
    };
}
