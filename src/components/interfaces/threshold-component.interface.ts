/**
 * The minimums of one threshold, named as Jest names them.
 *
 * @remarks
 * A positive number is the lowest percentage that passes.
 * A negative number is the most items that may stay uncovered, so `-2` allows two.
 *
 * @since 1.0.0
 */

export interface ThresholdInterface {
    /**
     * The minimum for lines.
     *
     * @since 1.0.0
     */

    lines?: number;

    /**
     * The minimum for statements.
     *
     * @since 1.0.0
     */

    statements?: number;

    /**
     * The minimum for functions.
     *
     * @since 1.0.0
     */

    functions?: number;

    /**
     * The minimum for branches.
     *
     * @since 1.0.0
     */

    branches?: number;
}

/**
 * The thresholds of a run: one set of minimums for every file,
 * or Jest's form keyed by `global`, a path, or a glob.
 *
 * @since 1.0.0
 */

export type ThresholdsType = ThresholdInterface | Record<string, ThresholdInterface>;
