/**
 * The name of the function that every counter calls, which returns the counters of its file.
 *
 * @since 1.0.0
 */

export const COUNTERS = '__xJetCov';

/**
 * The global object that holds the counters of every instrumented file, keyed by the absolute path.
 *
 * @since 1.0.0
 */

export const COVERAGE_GLOBAL = '__xJetCoverage';

/**
 * The files that the probe instruments, with the esbuild loader of each as the first group.
 *
 * @remarks
 * The group drops the `c` or `m` of `.cts` and `.mjs`, so `ts`, `tsx`, `js`, and `jsx` are the only values it holds.
 *
 * @since 1.0.0
 */

export const SCRIPT = /\.[cm]?([jt]sx?)$/;

/**
 * The comment that links a file to its source map, inline or in a file beside it.
 *
 * @since 1.0.0
 */

export const MAP_COMMENT = /^[ \t]*\/\/[#@][ \t]*sourceMappingURL=(\S+)[ \t]*$/gm;

/**
 * The nodes that hold a list of statements, with the key of the list.
 *
 * @since 1.0.0
 */

export const STATEMENT_LISTS: Readonly<Record<string, string>> = {
    Program: 'body',
    SwitchCase: 'consequent',
    StaticBlock: 'body',
    BlockStatement: 'body'
};

/**
 * The functions, whose bodies count each call.
 *
 * @since 1.0.0
 */

export const FUNCTION_NODES: Readonly<Record<string, true>> = {
    FunctionExpression: true,
    FunctionDeclaration: true,
    ArrowFunctionExpression: true
};

/**
 * The nodes that give their name and position to the function they hold: methods, accessors, and class fields.
 *
 * @since 1.0.0
 */

export const OWNER_NODES: Readonly<Record<string, true>> = {
    Property: true,
    MethodDefinition: true,
    AccessorProperty: true,
    PropertyDefinition: true
};

/**
 * The loops, whose body counts as a statement of its own when it has no braces.
 *
 * @since 1.0.0
 */

export const LOOP_NODES: Readonly<Record<string, true>> = {
    ForStatement: true,
    ForInStatement: true,
    ForOfStatement: true,
    WhileStatement: true,
    DoWhileStatement: true
};

/**
 * The declarations that hold no code that runs, which the probe skips with everything inside them.
 *
 * @since 1.0.0
 */

export const TYPE_NODES: Readonly<Record<string, true>> = {
    TSEnumDeclaration: true,
    TSDeclareFunction: true,
    TSModuleDeclaration: true,
    TSTypeAliasDeclaration: true,
    TSInterfaceDeclaration: true
};

/**
 * The statements that never count: imports, re-exports, and declarations that run nothing by themselves.
 *
 * @since 1.0.0
 */

export const UNCOUNTED_NODES: Readonly<Record<string, true>> = {
    EmptyStatement: true,
    ClassDeclaration: true,
    ImportDeclaration: true,
    FunctionDeclaration: true,
    ExportAllDeclaration: true,
    TSImportEqualsDeclaration: true
};
