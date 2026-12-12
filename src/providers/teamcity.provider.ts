/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { CollectorService } from '@services/collector.service';

/**
 * Imports
 */

import { TEAMCITY_KEYS } from '@constants/report.constant';

/**
 * Renders the totals as TeamCity service messages, the format of Jest's `teamcity` reporter.
 *
 * @param collector - The collected coverage
 * @param name - The name of the message block
 * @returns The messages, one per line, without a line break at the end
 *
 * @remarks
 * TeamCity reads them from the build log and charts the covered and total statements, branches, functions, and lines.
 *
 * @example
 * ```ts
 * console.log(teamcityReport(collector));
 * // ##teamcity[blockOpened name='Code Coverage Summary']
 * // ##teamcity[buildStatisticValue key='CodeCoverageAbsSCovered' value='7']
 * ```
 *
 * @since 1.0.0
 */

export function teamcityReport(collector: CollectorService, name: string = 'Code Coverage Summary'): string {
    const metrics = collector.metrics();
    let messages = `##teamcity[blockOpened name='${ name }']\n`;
    for (const [ key, metric, count ] of TEAMCITY_KEYS) {
        messages += `##teamcity[buildStatisticValue key='${ key }' value='${ metrics[metric][count] }']\n`;
    }

    return `${ messages }##teamcity[blockClosed name='${ name }']`;
}
