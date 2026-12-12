/**
 * The patterns that pick the files that coverage counts.
 *
 * @remarks
 * Both match a path relative to the project folder, with `/` separators.
 * A string is a glob, and a `RegExp` is tested against the whole path.
 *
 * @since 1.0.0
 */

export interface CollectorOptionsInterface {
    /**
     * The files to count, every file in the project by default.
     *
     * @since 1.0.0
     */

    include?: Array<string | RegExp>;

    /**
     * The files to leave out even when `include` matches them, the specs and `node_modules` by default.
     *
     * @since 1.0.0
     */

    exclude?: Array<string | RegExp>;
}

/**
 * A position in a source file, with how many times the code there ran.
 *
 * @since 1.0.0
 */

export interface CountedPositionInterface {
    /**
     * The 1-based line.
     *
     * @since 1.0.0
     */

    line: number;

    /**
     * The 1-based column.
     *
     * @since 1.0.0
     */

    column: number;

    /**
     * How many times the code ran, in every suite together.
     *
     * @since 1.0.0
     */

    count: number;
}

/**
 * A function, with its position and how many times it was called.
 *
 * @since 1.0.0
 */

export interface CountedFunctionInterface extends CountedPositionInterface {
    /**
     * The name of the function, or `(anonymous)`.
     *
     * @since 1.0.0
     */

    name: string;
}

/**
 * The coverage of one source file, merged from every suite that loaded it.
 *
 * @since 1.0.0
 */

export interface FileCoverageInterface {
    /**
     * The absolute path of the file.
     *
     * @since 1.0.0
     */

    file: string;

    /**
     * The path relative to the project folder, with `/` separators.
     *
     * @remarks
     * The collector works it out once, when the file first comes in, so no report has to.
     *
     * @since 1.0.0
     */

    path: string;

    /**
     * How many times each line ran, by 1-based line.
     *
     * @since 1.0.0
     */

    lines: Map<number, number>;

    /**
     * Each function, in the order of its counters.
     *
     * @since 1.0.0
     */

    functions: Array<CountedFunctionInterface>;

    /**
     * Each branch arm, in the order of its counters.
     *
     * @since 1.0.0
     */

    branches: Array<CountedPositionInterface>;
}

/**
 * How many items of one kind ran at least once, out of all of them.
 *
 * @since 1.0.0
 */

export interface MetricInterface {
    /**
     * The items that ran at least once.
     *
     * @since 1.0.0
     */

    covered: number;

    /**
     * All the items.
     *
     * @since 1.0.0
     */

    total: number;
}

/**
 * The coverage metrics of a file or a run, as Istanbul reports them.
 *
 * @since 1.0.0
 */

export interface MetricsInterface {
    /**
     * The lines that hold a statement.
     *
     * @since 1.0.0
     */

    lines: MetricInterface;

    /**
     * The statements, counted per line, so always equal to `lines`.
     *
     * @since 1.0.0
     */

    statements: MetricInterface;

    /**
     * The functions.
     *
     * @since 1.0.0
     */

    functions: MetricInterface;

    /**
     * The branch arms.
     *
     * @since 1.0.0
     */

    branches: MetricInterface;
}
