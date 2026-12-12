/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { CollectorService } from '@services/collector.service';
import type { TextSummaryOptionsInterface } from '@providers/interfaces/text-summary-provider.interface';

/**
 * Imports
 */

import { colorByWatermark, percent } from '@components/metric.component';
import { METRIC_NAMES, SUMMARY_WIDTH } from '@constants/report.constant';

/**
 * Renders the totals of the run in four lines, as Jest's `text-summary` reporter does.
 *
 * @param collector - The collected coverage
 * @param options - The reporter options
 * @returns The summary block, without a line break at the end
 *
 * @remarks
 * Each line is colored by its watermark: green from 80, yellow from 50, and red below.
 *
 * @example
 * ```text
 * =============================== Coverage summary ===============================
 * Statements   : 87.5% ( 7/8 )
 * Branches     : 50% ( 1/2 )
 * Functions    : 100% ( 2/2 )
 * Lines        : 87.5% ( 7/8 )
 * ================================================================================
 * ```
 *
 * @since 1.0.0
 */

export function textSummaryReport(collector: CollectorService, options: TextSummaryOptionsInterface = {}): string {
    const metrics = collector.metrics();
    const rule = '='.repeat(SUMMARY_WIDTH);
    let summary = `${ ' Coverage summary '.padStart(49, '=').padEnd(SUMMARY_WIDTH, '=') }\n`;

    for (const name of METRIC_NAMES) {
        const value = percent(metrics[name]);
        const label = `${ name[0].toUpperCase() }${ name.slice(1) }`.padEnd(13);
        summary += `${ colorByWatermark(value, `${ label }: ${ value }% ( ${ metrics[name].covered }/${ metrics[name].total } )`, options.colors) }\n`;
    }

    return summary + rule;
}
