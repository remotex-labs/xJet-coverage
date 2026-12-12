/**
 * A node of the ESTree that oxc returns, with its UTF-16 offsets.
 *
 * @remarks
 * Only the fields that the probe reads are typed.
 * The walk reaches every other child through the visitor keys of oxc, so the rest stay `unknown`.
 *
 * @since 1.0.0
 */

export type NodeType = {
    end: number;
    type: string;
    start: number;
    id?: NodeType | null;
    key?: NodeType;
    kind?: string;
    name?: string;
    left?: NodeType;
    right?: NodeType;
    value?: NodeType | null;
    body?: NodeType | Array<NodeType> | null;
    declare?: boolean;
    computed?: boolean;
    directive?: string | null;
    alternate?: NodeType | null;
    consequent?: NodeType | Array<NodeType>;
    declaration?: NodeType | null;
    [key: string]: unknown;
};


/**
 * The source positions of the counters of one file, recorded when the file is instrumented.
 *
 * @remarks
 * Every position is a 1-based line and column in the original code.
 * The arrays line up with the counters, so `statements[3]` is the position of the fourth statement counter.
 *
 * @since 1.0.0
 */

export interface ProbeMetaInterface {
    /**
     * The line and column of each statement.
     *
     * @since 1.0.0
     */

    statements: Array<[ number, number ]>;

    /**
     * The name, line, and column of each function.
     *
     * @since 1.0.0
     */

    functions: Array<[ string, number, number ]>;

    /**
     * The line and column where each branch arm starts.
     *
     * @since 1.0.0
     */

    branches: Array<[ number, number ]>;
}

/**
 * The counters of one file, as the instrumented code keeps them on the coverage global.
 *
 * @remarks
 * Each array holds one count per entry of the matching array in {@link ProbeCountsInterface.meta},
 * so `statements[3]` is how many times the statement at `meta.statements[3]` ran.
 * The whole object is plain JSON, so it travels from any engine as it is.
 *
 * @since 1.0.0
 */

export interface ProbeCountsInterface {
    /**
     * The source positions of the counters.
     *
     * @since 1.0.0
     */

    meta: ProbeMetaInterface;

    /**
     * How many times each statement ran.
     *
     * @since 1.0.0
     */

    statements: Array<number>;

    /**
     * How many times each function was called.
     *
     * @since 1.0.0
     */

    functions: Array<number>;

    /**
     * How many times each branch arm ran.
     *
     * @since 1.0.0
     */

    branches: Array<number>;
}
