/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { CollectorService } from '@services/collector.service';
import type { MetricInterface, MetricsInterface } from '@services/interfaces/collector-service.interface';
import type { IstanbulSummaryInterface, IstanbulSummaryMetricInterface } from '@providers/interfaces/json-provider.interface';

/**
 * Imports
 */

import { percent } from '@components/metric.component';

/**
 * Renders the coverage as `coverage-summary.json`, the format of Jest's `json-summary` reporter.
 *
 * @param collector - The collected coverage
 * @returns The JSON text: `total`, then one entry per file by absolute path
 *
 * @remarks
 * Each entry holds `total`, `covered`, `skipped`, and `pct` for lines, statements, functions, and branches,
 * in the order that Istanbul writes them.
 * Dashboards and badges read `total.lines.pct` from it.
 *
 * @example
 * ```ts
 * JSON.parse(jsonSummaryReport(collector)).total.lines.pct; // 87.5
 * ```
 *
 * @since 1.0.0
 */

export function jsonSummaryReport(collector: CollectorService): string {
    const summary: Record<string, IstanbulSummaryInterface> = { total: summarize(collector.metrics()) };
    for (const file of collector.files.values()) summary[file.file] = summarize(collector.metrics(file));

    return JSON.stringify(summary);
}

/**
 * Converts metrics to the Istanbul summary shape.
 *
 * @param metrics - The metrics
 * @returns The summary of each metric
 *
 * @remarks
 * The keys are written in Istanbul's order, so the JSON reads the same as Jest's.
 *
 * @since 1.0.0
 */

function summarize(metrics: MetricsInterface): IstanbulSummaryInterface {
    return {
        lines: metric(metrics.lines),
        statements: metric(metrics.statements),
        functions: metric(metrics.functions),
        branches: metric(metrics.branches)
    };
}

/**
 * Converts one metric to the Istanbul summary shape.
 *
 * @param value - The metric
 * @returns The metric with its `skipped` count and its percentage
 *
 * @remarks
 * The probe never skips an item, so `skipped` is always `0`.
 *
 * @since 1.0.0
 */

function metric(value: MetricInterface): IstanbulSummaryMetricInterface {
    return { total: value.total, covered: value.covered, skipped: 0, pct: percent(value) };
}
