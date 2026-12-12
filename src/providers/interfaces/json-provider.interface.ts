/**
 * A 1-based line and 0-based column, as Istanbul records positions.
 *
 * @since 1.0.0
 */

export interface IstanbulPositionInterface {
    /**
     * The 1-based line.
     *
     * @since 1.0.0
     */

    line: number;

    /**
     * The 0-based column.
     *
     * @since 1.0.0
     */

    column: number;
}

/**
 * A span of source code, from its start to its end.
 *
 * @since 1.0.0
 */

export interface IstanbulLocationInterface {
    /**
     * Where the span starts.
     *
     * @since 1.0.0
     */

    start: IstanbulPositionInterface;

    /**
     * Where the span ends.
     *
     * @since 1.0.0
     */

    end: IstanbulPositionInterface;
}

/**
 * A function in the Istanbul format.
 *
 * @since 1.0.0
 */

export interface IstanbulFunctionInterface {
    /**
     * The name of the function.
     *
     * @since 1.0.0
     */

    name: string;

    /**
     * The span of the declaration.
     *
     * @since 1.0.0
     */

    decl: IstanbulLocationInterface;

    /**
     * The span of the function.
     *
     * @since 1.0.0
     */

    loc: IstanbulLocationInterface;

    /**
     * The line where the function starts.
     *
     * @since 1.0.0
     */

    line: number;
}

/**
 * A branch in the Istanbul format, one arm per branch.
 *
 * @since 1.0.0
 */

export interface IstanbulBranchInterface {
    /**
     * The span of the branch.
     *
     * @since 1.0.0
     */

    loc: IstanbulLocationInterface;

    /**
     * The kind of branch, always `branch`, since each arm is its own branch.
     *
     * @since 1.0.0
     */

    type: 'branch';

    /**
     * The span of each arm.
     *
     * @since 1.0.0
     */

    locations: Array<IstanbulLocationInterface>;

    /**
     * The line where the branch starts.
     *
     * @since 1.0.0
     */

    line: number;
}

/**
 * The coverage of one file in the Istanbul format, as `coverage-final.json` holds it.
 *
 * @since 1.0.0
 */

export interface IstanbulFileCoverageInterface {
    /**
     * The absolute path of the file.
     *
     * @since 1.0.0
     */

    path: string;

    /**
     * The span of each statement, by id.
     *
     * @since 1.0.0
     */

    statementMap: Record<string, IstanbulLocationInterface>;

    /**
     * Each function, by id.
     *
     * @since 1.0.0
     */

    fnMap: Record<string, IstanbulFunctionInterface>;

    /**
     * Each branch, by id.
     *
     * @since 1.0.0
     */

    branchMap: Record<string, IstanbulBranchInterface>;

    /**
     * How many times each statement ran, by id.
     *
     * @since 1.0.0
     */

    s: Record<string, number>;

    /**
     * How many times each function was called, by id.
     *
     * @since 1.0.0
     */

    f: Record<string, number>;

    /**
     * How many times each arm of each branch ran, by id.
     *
     * @since 1.0.0
     */

    b: Record<string, Array<number>>;
}

/**
 * One metric in the Istanbul summary format.
 *
 * @since 1.0.0
 */

export interface IstanbulSummaryMetricInterface {
    /**
     * All the items.
     *
     * @since 1.0.0
     */

    total: number;

    /**
     * The items that ran at least once.
     *
     * @since 1.0.0
     */

    covered: number;

    /**
     * The items left out, always `0`, since the probe never skips any.
     *
     * @since 1.0.0
     */

    skipped: number;

    /**
     * The share of covered items, as {@link percent} computes it.
     *
     * @since 1.0.0
     */

    pct: number;
}

/**
 * The metrics of a file or a run in the Istanbul summary format, as `coverage-summary.json` holds them.
 *
 * @since 1.0.0
 */

export interface IstanbulSummaryInterface {
    /**
     * The lines.
     *
     * @since 1.0.0
     */

    lines: IstanbulSummaryMetricInterface;

    /**
     * The statements.
     *
     * @since 1.0.0
     */

    statements: IstanbulSummaryMetricInterface;

    /**
     * The functions.
     *
     * @since 1.0.0
     */

    functions: IstanbulSummaryMetricInterface;

    /**
     * The branches.
     *
     * @since 1.0.0
     */

    branches: IstanbulSummaryMetricInterface;
}
