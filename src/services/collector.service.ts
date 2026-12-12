/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { MetricsInterface } from '@services/interfaces/collector-service.interface';
import type { ProbeCountsInterface } from '@services/interfaces/probe-service.interface';
import type { CollectorOptionsInterface, FileCoverageInterface } from '@services/interfaces/collector-service.interface';

/**
 * Imports
 */

import { matcher } from '@remotex-labs/xglob';
import { relative } from '@remotex-labs/xmap';
import { addMetrics, emptyMetrics, tally } from '@components/metric.component';
import { DEFAULT_EXCLUDE, DEFAULT_INCLUDE } from '@constants/collector.constant';

/**
 * Collects the counters of every suite onto the source files.
 *
 * @remarks
 * The suites run code that {@link ProbeService} instrumented, so each suite hands back, per file,
 * how often each statement, function, and branch arm ran, and where each one sits in the source.
 * A line counts as often as the most-run statement that starts on it, as in Istanbul.
 * The same source bundled into several suites merges by adding the counts.
 *
 * @example
 * ```ts
 * const collector = new CollectorService({ include: [ 'src/**' ] });
 * collector.add(globalThis.__xJetCoverage);
 *
 * collector.metrics().lines; // { covered: 4, total: 5 }
 * ```
 *
 * @see ProbeService
 * @since 1.0.0
 */

export class CollectorService {
    /**
     * The coverage of each source file, by absolute path.
     *
     * @example
     * ```ts
     * collector.files.get('/project/src/math.ts')?.lines.get(3); // 2
     * ```
     *
     * @since 1.0.0
     */

    readonly files = new Map<string, FileCoverageInterface>();

    /**
     * Tells whether a path is covered.
     *
     * @remarks
     * The path is relative to the project folder, with `/` separators.
     * A path that leaves the project folder is never covered.
     *
     * @example
     * ```ts
     * collector.included('src/math.ts');      // true
     * collector.included('src/math.spec.ts'); // false
     * ```
     *
     * @since 1.0.0
     */

    readonly included: (path: string) => boolean;

    /**
     * The metrics of each file, computed on first use and dropped when the file takes new counts.
     *
     * @remarks
     * Every report and the thresholds ask for the metrics of the same files,
     * so each file is counted once per change rather than once per report.
     *
     * @since 1.0.0
     */

    private readonly cache = new WeakMap<FileCoverageInterface, MetricsInterface>();

    /**
     * Creates the collector for the project in the working folder.
     *
     * @param options - The `include` and `exclude` patterns of the covered files
     * @param cwd - The project folder that `include` and `exclude` are relative to
     *
     * @remarks
     * Each pattern list compiles once into one matcher, so a check costs one regular expression test per list.
     *
     * @example
     * ```ts
     * const collector = new CollectorService({ exclude: [ 'test/**', /fixtures/ ] }, '/project');
     * ```
     *
     * @since 1.0.0
     */

    constructor(options: CollectorOptionsInterface = {}, readonly cwd: string = process.cwd()) {
        const include = matcher(options.include ?? DEFAULT_INCLUDE);
        const exclude = matcher(options.exclude ?? DEFAULT_EXCLUDE);
        this.included = (path: string): boolean => !path.startsWith('..') && include(path) && !exclude(path);
    }

    /**
     * Drops everything collected, so a watch rerun starts from zero.
     *
     * @example
     * ```ts
     * collector.reset();
     * collector.files.size; // 0
     * ```
     *
     * @since 1.0.0
     */

    reset(): void {
        this.files.clear();
    }

    /**
     * Adds the counters of one suite.
     *
     * @param files - The counters of each instrumented file that the suite loaded, by absolute path
     *
     * @remarks
     * Files that the patterns leave out are skipped, so counters from code outside the project never show up.
     * The meta of a file is the same in every suite that bundled it,
     * so functions and branch arms merge by their index.
     *
     * @example
     * ```ts
     * collector.add(await page.evaluate(() => globalThis.__xJetCoverage));
     * ```
     *
     * @since 1.0.0
     */

    add(files: Record<string, ProbeCountsInterface>): void {
        for (const source in files) {
            const path = relative(this.cwd, source);
            if (!this.included(path)) continue;

            const { meta, statements, functions, branches } = files[source];
            let entry = this.files.get(source);
            if (!entry) this.files.set(source, entry = { file: source, path, lines: new Map(), functions: [], branches: [] });
            this.cache.delete(entry);

            // A line runs as often as its most-run statement in this suite, and the suites add up
            const lines = new Map<number, number>();
            for (let index = 0; index < statements.length; index++) {
                const line = meta.statements[index][0];
                const count = statements[index];
                if (count >= (lines.get(line) ?? 0)) lines.set(line, count);
            }

            for (const [ line, count ] of lines) entry.lines.set(line, (entry.lines.get(line) ?? 0) + count);

            for (let index = 0; index < functions.length; index++) {
                const counted = entry.functions[index];
                if (counted) counted.count += functions[index];
                else entry.functions[index] = { name: meta.functions[index][0], line: meta.functions[index][1], column: meta.functions[index][2], count: functions[index] };
            }

            for (let index = 0; index < branches.length; index++) {
                const counted = entry.branches[index];
                if (counted) counted.count += branches[index];
                else entry.branches[index] = { line: meta.branches[index][0], column: meta.branches[index][1], count: branches[index] };
            }
        }
    }

    /**
     * Returns the covered and total counts of a file, or of every file together.
     *
     * @param entry - The file, or `undefined` for the whole run
     * @returns The line, statement, function, and branch metrics
     *
     * @remarks
     * Statements count per line, as the counters do, so `statements` is a copy of `lines`.
     * The metrics of a file are cached until {@link CollectorService.add} gives it new counts,
     * so treat them as read-only. The whole-run metrics are a new object on every call.
     *
     * @example
     * ```ts
     * collector.metrics();                                  // the whole run
     * collector.metrics(collector.files.get(path)).lines;  // { covered: 2, total: 4 }
     * ```
     *
     * @since 1.0.0
     */

    metrics(entry?: FileCoverageInterface): MetricsInterface {
        if (!entry) {
            const total = emptyMetrics();
            for (const file of this.files.values()) addMetrics(total, this.metrics(file));

            return total;
        }

        let result = this.cache.get(entry);
        if (result) return result;

        result = emptyMetrics();
        for (const count of entry.lines.values()) tally(result.lines, count);
        for (const { count } of entry.functions) tally(result.functions, count);
        for (const { count } of entry.branches) tally(result.branches, count);
        result.statements = { ...result.lines };
        this.cache.set(entry, result);

        return result;
    }
}
