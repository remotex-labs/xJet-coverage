/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { MetricInterface, MetricsInterface } from '@services/interfaces/collector-service.interface';

/**
 * Imports
 */

import { xterm } from '@remotex-labs/xansi';
import { Watermark } from '@constants/report.constant';

/**
 * Adds one item to a metric, and counts it as covered when it ran.
 *
 * @param metric - The metric, changed in place
 * @param count - How many times the item ran
 *
 * @remarks
 * An item that ran many times still counts once, so the metric reads items covered out of items.
 *
 * @example
 * ```ts
 * const lines = { covered: 0, total: 0 };
 * tally(lines, 3);
 * tally(lines, 0);
 *
 * lines; // { covered: 1, total: 2 }
 * ```
 *
 * @since 1.0.0
 */

export function tally(metric: MetricInterface, count: number): void {
    metric.total++;
    if (count > 0) metric.covered++;
}

/**
 * Returns the share of covered items as Istanbul prints it, floored to two decimals.
 *
 * @param metric - The metric
 * @returns The percentage, `100` when there is nothing to cover
 *
 * @remarks
 * Flooring keeps a nearly full metric below 100, so `99.99` never reads as complete.
 *
 * @example
 * ```ts
 * percent({ covered: 6, total: 7 }); // 85.71
 * percent({ covered: 0, total: 0 }); // 100
 * ```
 *
 * @since 1.0.0
 */

export function percent(metric: MetricInterface): number {
    return metric.total ? Math.floor(metric.covered / metric.total * 10000) / 100 : 100;
}

/**
 * Returns the watermark of a percentage: `high` from 80, `medium` from 50, and `low` below.
 *
 * @param value - The percentage
 * @returns The watermark
 *
 * @remarks
 * The reports color by it: green for `high`, yellow for `medium`, and red for `low`.
 *
 * @example
 * ```ts
 * watermark(85); // 'high'
 * watermark(50); // 'medium'
 * ```
 *
 * @since 1.0.0
 */

export function watermark(value: number): 'high' | 'medium' | 'low' {
    return value >= Watermark.HIGH ? 'high' : value >= Watermark.MEDIUM ? 'medium' : 'low';
}

/**
 * Tells whether every line, statement, function, and branch is covered.
 *
 * @param metrics - The metrics
 * @returns `true` when nothing is left uncovered
 *
 * @remarks
 * A file without anything to cover counts as full.
 *
 * @example
 * ```ts
 * isFull(collector.metrics(file)); // true
 * ```
 *
 * @since 1.0.0
 */

export function isFull(metrics: MetricsInterface): boolean {
    const { lines, functions, branches } = metrics;

    return lines.covered === lines.total && functions.covered === functions.total && branches.covered === branches.total;
}

/**
 * Adds one set of metrics into another.
 *
 * @param target - The metrics to add to, changed in place
 * @param metrics - The metrics to add
 * @returns The target
 *
 * @remarks
 * Adding in place lets a report total a folder without a new object per file.
 *
 * @example
 * ```ts
 * const folder = addMetrics(emptyMetrics(), collector.metrics(file));
 * ```
 *
 * @since 1.0.0
 */

export function addMetrics(target: MetricsInterface, metrics: MetricsInterface): MetricsInterface {
    target.lines.covered += metrics.lines.covered;
    target.lines.total += metrics.lines.total;
    target.statements.covered += metrics.statements.covered;
    target.statements.total += metrics.statements.total;
    target.functions.covered += metrics.functions.covered;
    target.functions.total += metrics.functions.total;
    target.branches.covered += metrics.branches.covered;
    target.branches.total += metrics.branches.total;

    return target;
}

/**
 * Returns metrics with nothing covered out of nothing.
 *
 * @returns New metrics at zero
 *
 * @remarks
 * Each call returns new objects, so a caller can add into them.
 *
 * @example
 * ```ts
 * emptyMetrics().lines; // { covered: 0, total: 0 }
 * ```
 *
 * @since 1.0.0
 */

export function emptyMetrics(): MetricsInterface {
    return {
        lines: { covered: 0, total: 0 },
        statements: { covered: 0, total: 0 },
        functions: { covered: 0, total: 0 },
        branches: { covered: 0, total: 0 }
    };
}


/**
 * Returns the share of covered items as a rate between 0 and 1, as Cobertura writes it.
 *
 * @param metric - The metric
 * @returns The rate, rounded to four places, `1` when there is nothing to cover
 *
 * @remarks
 * Unlike {@link percent}, the rate rounds, as the Cobertura reports of Istanbul do.
 *
 * @example
 * ```ts
 * rate({ covered: 2, total: 3 }); // 0.6667
 * ```
 *
 * @since 1.0.0
 */

export function rate(metric: MetricInterface): number {
    return metric.total ? Math.round(metric.covered / metric.total * 10000) / 10000 : 1;
}

/**
 * Colors text by the watermark of a percentage.
 *
 * @param value - The percentage
 * @param text - The text to color
 * @param colors - Whether to color at all
 * @returns The text, green from 80, yellow from 50, and red below, or as it is without colors
 *
 * @remarks
 * The thresholds come from {@link watermark}, so every report colors the same way.
 *
 * @example
 * ```ts
 * colorByWatermark(85, '85%'); // '\x1b[32m85%\x1b[39m'
 * ```
 *
 * @since 1.0.0
 */

export function colorByWatermark(value: number, text: string, colors: boolean = true): string {
    if (!colors) return text;
    const level = watermark(value);

    return level === 'high' ? xterm.green(text) : level === 'medium' ? xterm.yellow(text) : xterm.red(text);
}
