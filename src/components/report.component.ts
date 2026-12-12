/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { CollectorService } from '@services/collector.service';
import type { FileCoverageInterface, MetricInterface } from '@services/interfaces/collector-service.interface';
import type { GroupOptionsInterface, ReportFileInterface, ReportFolderInterface } from '@components/interfaces/report-component.interface';

/**
 * Imports
 */

import { dirname } from '@remotex-labs/xmap';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { addMetrics, emptyMetrics, isFull } from '@components/metric.component';

/**
 * Groups the covered files by folder, sorted, with the metrics of each file and each folder.
 *
 * @param collector - The collected coverage
 * @param options - Which files to leave out
 * @returns The folders, sorted by path, each with its files sorted by name
 *
 * @remarks
 * The metrics of each file are computed once, and each folder adds them up as its files go in,
 * so a report never asks the collector twice.
 * Names compare by their characters, so the order is the same on every machine.
 *
 * @example
 * ```ts
 * for (const folder of groupFiles(collector)) {
 *     folder.path;            // 'src/services'
 *     folder.files[0].name;   // 'collector.service.ts'
 * }
 * ```
 *
 * @since 1.0.0
 */

export function groupFiles(collector: CollectorService, options: GroupOptionsInterface = {}): Array<ReportFolderInterface> {
    const folders = new Map<string, ReportFolderInterface>();
    for (const file of collector.files.values()) {
        const metrics = collector.metrics(file);
        if ((options.skipEmpty && !metrics.statements.total) || (options.skipFull && isFull(metrics))) continue;

        const { path } = file;
        const slash = path.lastIndexOf('/');
        const folder = slash < 0 ? '' : path.slice(0, slash);

        let group = folders.get(folder);
        if (!group) folders.set(folder, group = { path: folder, metrics: emptyMetrics(), files: [] });

        addMetrics(group.metrics, metrics);
        group.files.push({ file, name: path.slice(slash + 1), metrics });
    }

    const sorted = [ ...folders.values() ].sort(byPath);
    for (const folder of sorted) folder.files.sort(byName);

    return sorted;
}

/**
 * Returns the line numbers of a file in order.
 *
 * @param file - The file coverage
 * @returns The lines that hold a statement, ascending
 *
 * @remarks
 * A typed array sorts by number without a compare callback.
 *
 * @example
 * ```ts
 * for (const line of sortedLines(file)) file.lines.get(line);
 * ```
 *
 * @since 1.0.0
 */

export function sortedLines(file: FileCoverageInterface): Uint32Array {
    const lines = new Uint32Array(file.lines.size);
    let index = 0;
    for (const line of file.lines.keys()) lines[index++] = line;

    return lines.sort();
}

/**
 * Counts the branch arms of each line, and how many of them ran.
 *
 * @param file - The file coverage
 * @returns The covered and total arms, by line
 *
 * @remarks
 * Clover and Cobertura mark a line with branches by these counts.
 *
 * @example
 * ```ts
 * branchesByLine(file).get(3); // { covered: 1, total: 2 }
 * ```
 *
 * @since 1.0.0
 */

export function branchesByLine(file: FileCoverageInterface): Map<number, MetricInterface> {
    const lines = new Map<number, MetricInterface>();
    for (const { line, count } of file.branches) {
        let entry = lines.get(line);
        if (!entry) lines.set(line, entry = { covered: 0, total: 0 });

        entry.total++;
        if (count > 0) entry.covered++;
    }

    return lines;
}

/**
 * Reads the lines of a source file.
 *
 * @param path - The absolute path
 * @returns The lines, or an empty list when the file cannot be read
 *
 * @remarks
 * Both `\n` and `\r\n` end a line, so a file from Windows reads the same.
 *
 * @example
 * ```ts
 * readLines('/project/src/math.ts')[0]; // 'export function sign(n: number): number {'
 * ```
 *
 * @since 1.0.0
 */

export function readLines(path: string): Array<string> {
    try {
        return readFileSync(path, 'utf8').split(/\r?\n/);
    } catch {
        return [];
    }
}

/**
 * Writes a report file, creating its folder.
 *
 * @param file - The path of the file
 * @param content - The report
 *
 * @remarks
 * Creating a folder that already exists is a no-op, so every report can ask for its own.
 *
 * @example
 * ```ts
 * writeReport('coverage/lcov.info', lcovReport(collector));
 * ```
 *
 * @since 1.0.0
 */

export function writeReport(file: string, content: string): void {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
}

/**
 * Compares two texts by their characters, as `sort` expects.
 *
 * @param a - The first text
 * @param b - The second text
 * @returns A negative number, zero, or a positive number
 *
 * @remarks
 * `localeCompare` would depend on the locale of the machine, and costs more than a plain comparison.
 *
 * @example
 * ```ts
 * [ 'b', 'a' ].sort(compareText); // [ 'a', 'b' ]
 * ```
 *
 * @since 1.0.0
 */

export function compareText(a: string, b: string): number {
    return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Compares two folders by their paths.
 *
 * @param a - The first folder
 * @param b - The second folder
 * @returns A negative number, zero, or a positive number
 *
 * @remarks
 * A module function, so `sort` reuses one callback for every report.
 *
 * @since 1.0.0
 */

function byPath(a: ReportFolderInterface, b: ReportFolderInterface): number {
    return compareText(a.path, b.path);
}

/**
 * Compares two files by their names.
 *
 * @param a - The first file
 * @param b - The second file
 * @returns A negative number, zero, or a positive number
 *
 * @remarks
 * A module function, so `sort` reuses one callback for every report.
 *
 * @since 1.0.0
 */

function byName(a: ReportFileInterface, b: ReportFileInterface): number {
    return compareText(a.name, b.name);
}
