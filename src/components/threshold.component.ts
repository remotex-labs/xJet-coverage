/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { CollectorService } from '@services/collector.service';
import type { ThresholdInterface, ThresholdsType } from '@components/interfaces/threshold-component.interface';
import type { FileCoverageInterface, MetricsInterface } from '@services/interfaces/collector-service.interface';

/**
 * Imports
 */

import { isGlob, matcher } from '@remotex-labs/xglob';
import { relative, resolve } from '@remotex-labs/xmap';
import { METRIC_NAMES } from '@constants/report.constant';
import { addMetrics, emptyMetrics, percent } from '@components/metric.component';

/**
 * Checks the coverage against its thresholds, the way Jest checks `coverageThreshold`.
 *
 * @param collector - The collected coverage, whose folder path keys are relative to
 * @param thresholds - One set of minimums for the run, or Jest's form with `global` and more keys
 * @returns A message for every minimum that is not met, empty when all are
 *
 * @remarks
 * - A key that is a glob checks each matching file on its own, named by its path.
 * - A key that is a path checks the files of that folder, or that one file, together.
 * - `global` checks every file that no other key took, and its messages come first.
 * - A positive minimum is a percentage, and a negative one is the most items that may stay uncovered.
 * - A key that matches no file is a failure too, as in Jest.
 *
 * The metrics of each file are computed once, however many keys there are.
 *
 * @example
 * ```ts
 * checkThresholds(collector, { global: { lines: 90 }, './src/core/': { branches: -2 } });
 * // [ 'Coverage: "global" coverage threshold for lines (90%) not met: 85.71%' ]
 * ```
 *
 * @since 1.0.0
 */

export function checkThresholds(collector: CollectorService, thresholds: ThresholdsType = {}): Array<string> {
    const groups = <Record<string, ThresholdInterface>> (isMinimums(thresholds) ? { global: thresholds } : thresholds);
    const metrics = new Map<FileCoverageInterface, MetricsInterface>();
    for (const file of collector.files.values()) metrics.set(file, collector.metrics(file));

    const taken = new Set<FileCoverageInterface>();
    const failures: Array<string> = [];
    for (const key in groups) {
        if (key === 'global') continue;

        const found = isGlob(key)
            ? checkGlob(key, groups[key], metrics, taken, failures)
            : checkPath(key, relative(collector.cwd, resolve(collector.cwd, key)), groups[key], metrics, taken, failures);

        if (!found) failures.push(`Coverage: Coverage data for ${ key } was not found.`);
    }

    if (!groups.global) return failures;

    const rest = emptyMetrics();
    for (const [ file, values ] of metrics) if (!taken.has(file)) addMetrics(rest, values);

    return check('global', rest, groups.global, []).concat(failures);
}

/**
 * Tells whether thresholds are one set of minimums, rather than sets keyed by `global`, a path, or a glob.
 *
 * @param thresholds - The thresholds
 * @returns `true` when a metric name is a key
 *
 * @remarks
 * Jest accepts both forms, and a flat set means the `global` threshold.
 *
 * @since 1.0.0
 */

function isMinimums(thresholds: ThresholdsType): thresholds is ThresholdInterface {
    for (const metric of METRIC_NAMES) if (metric in thresholds) return true;

    return false;
}

/**
 * Checks each file that a glob matches on its own.
 *
 * @param key - The glob, with or without a leading `./`
 * @param minimums - The minimums
 * @param metrics - The metrics of each covered file
 * @param taken - The files that a key already checked, added to in place
 * @param failures - The messages, added to in place
 * @returns Whether the glob matched a file
 *
 * @remarks
 * Each failure names the file by its project path, as Jest names it.
 *
 * @since 1.0.0
 */

function checkGlob(
    key: string, minimums: ThresholdInterface, metrics: Map<FileCoverageInterface, MetricsInterface>, taken: Set<FileCoverageInterface>, failures: Array<string>
): boolean {
    const isMatch = matcher([ key.startsWith('./') ? key.slice(2) : key ]);
    let found = false;
    for (const [ file, values ] of metrics) {
        if (!isMatch(file.path)) continue;

        found = true;
        taken.add(file);
        check(file.path, values, minimums, failures);
    }

    return found;
}

/**
 * Checks the files of a folder, or one file, together.
 *
 * @param key - The key as the thresholds wrote it, for the messages
 * @param target - The key as a project path, or `.` for the whole project
 * @param minimums - The minimums
 * @param metrics - The metrics of each covered file
 * @param taken - The files that a key already checked, added to in place
 * @param failures - The messages, added to in place
 * @returns Whether the path matched a file
 *
 * @remarks
 * A folder matches the files below it only, so `src/core` leaves `src/core-old` out.
 *
 * @since 1.0.0
 */

function checkPath(
    key: string, target: string, minimums: ThresholdInterface,
    metrics: Map<FileCoverageInterface, MetricsInterface>, taken: Set<FileCoverageInterface>, failures: Array<string>
): boolean {
    const folder = `${ target }/`;
    const sum = emptyMetrics();
    let found = false;
    for (const [ file, values ] of metrics) {
        if (target !== '.' && file.path !== target && !file.path.startsWith(folder)) continue;

        found = true;
        taken.add(file);
        addMetrics(sum, values);
    }

    if (found) check(key, sum, minimums, failures);

    return found;
}

/**
 * Checks one set of metrics against its minimums.
 *
 * @param name - The name of the threshold, for the messages
 * @param metrics - The metrics
 * @param minimums - The minimums
 * @param failures - The messages, added to in place
 * @returns The same list of messages
 *
 * @remarks
 * A percentage equal to its minimum passes, and so does an uncovered count equal to its limit.
 *
 * @since 1.0.0
 */

function check(name: string, metrics: MetricsInterface, minimums: ThresholdInterface, failures: Array<string>): Array<string> {
    for (const metric of METRIC_NAMES) {
        const minimum = minimums[metric];
        if (minimum === undefined) continue;

        if (minimum >= 0) {
            const actual = percent(metrics[metric]);
            if (actual < minimum) failures.push(`Coverage: "${ name }" coverage threshold for ${ metric } (${ minimum }%) not met: ${ actual }%`);
        } else {
            const uncovered = metrics[metric].total - metrics[metric].covered;
            if (uncovered > -minimum) failures.push(`Coverage: Uncovered count for ${ metric } (${ uncovered }) exceeds "${ name }" threshold (${ -minimum })`);
        }
    }

    return failures;
}
