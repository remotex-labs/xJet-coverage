/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { MetricsInterface } from '@services/interfaces/collector-service.interface';

/**
 * The options of the text report, named as Jest names them.
 *
 * @since 1.0.0
 */

export interface TextReportOptionsInterface {
    /**
     * Leaves out the files with every line, function, and branch covered.
     *
     * @remarks
     * The `All files` row still counts them.
     *
     * @since 1.0.0
     */

    skipFull?: boolean;

    /**
     * Leaves out the files without a statement, such as one with only types.
     *
     * @since 1.0.0
     */

    skipEmpty?: boolean;

    /**
     * The width of the table, the width of the terminal by default, or 100 when there is none.
     *
     * @remarks
     * Only the uncovered lines column gives way, so a narrow width cuts that column from the front.
     *
     * @since 1.0.0
     */

    maxCols?: number;

    /**
     * Whether to color the percentages and the uncovered lines, `true` by default.
     *
     * @since 1.0.0
     */

    colors?: boolean;
}

/**
 * One row of the text report.
 *
 * @since 1.0.0
 */

export interface TextRowInterface {
    /**
     * The first cell, already indented by its depth in the tree.
     *
     * @since 1.0.0
     */

    name: string;

    /**
     * The metrics that the percentage cells show.
     *
     * @since 1.0.0
     */

    metrics: MetricsInterface;

    /**
     * The uncovered lines, as ranges such as `3-5,9`, empty for a folder or the totals.
     *
     * @since 1.0.0
     */

    missing: string;
}
