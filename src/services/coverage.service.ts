/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { Plugin } from 'esbuild';
import type { CoverageReporterType } from '@services/interfaces/coverage-service.interface';
import type { CoverageOptionsInterface, CoverageReporterOptionsInterface } from '@services/interfaces/coverage-service.interface';

/**
 * Imports
 */

import { readFileSync } from 'node:fs';
import { join, resolve } from '@remotex-labs/xmap';
import { htmlReport } from '@providers/html.provider';
import { jsonReport } from '@providers/json.provider';
import { lcovReport } from '@providers/lcov.provider';
import { textReport } from '@providers/text.provider';
import { ProbeService } from '@services/probe.service';
import { sourceFiles } from '@components/files.component';
import { cloverReport } from '@providers/clover.provider';
import { writeReport } from '@components/report.component';
import { teamcityReport } from '@providers/teamcity.provider';
import { CollectorService } from '@services/collector.service';
import { DEFAULT_INCLUDE } from '@constants/collector.constant';
import { coberturaReport } from '@providers/cobertura.provider';
import { probePlugin } from '@components/probe-plugin.component';
import { checkThresholds } from '@components/threshold.component';
import { jsonSummaryReport } from '@providers/json-summary.provider';
import { textSummaryReport } from '@providers/text-summary.provider';
import { DEFAULT_DIRECTORY, DEFAULT_REPORTERS, PRINTED_REPORTERS, REPORT_FILES } from '@constants/coverage.constant';

/**
 * Instruments the sources, collects the counters that the suites send back, and writes the reports, as Jest does.
 *
 * @remarks
 * One service covers one run: add its {@link CoverageService.plugin | plugin} to the esbuild build of the suites,
 * hand the counters of each finished suite to {@link CollectorService.add | collector.add},
 * then call {@link CoverageService.write | write}.
 * A watch rerun calls `collector.reset()` first.
 *
 * @example
 * ```ts
 * const coverage = new CoverageService({ include: [ 'src/**' ], reporters: [ 'text', 'lcov' ] });
 * await esbuild.build({ ...options, plugins: [ coverage.plugin() ] });
 *
 * // each suite, when it ends, hands back the global `__xJetCoverage` of the engine that ran it
 * coverage.collector.add(counters);
 * const failures = coverage.write(text => process.stdout.write(text));
 * ```
 *
 * @since 1.0.0
 */

export class CoverageService {
    /**
     * The collected coverage, with the project folder that every path is relative to.
     *
     * @example
     * ```ts
     * coverage.collector.metrics().lines; // { covered: 4, total: 5 }
     * ```
     *
     * @since 1.0.0
     */

    readonly collector: CollectorService;

    /**
     * Creates the coverage of one run.
     *
     * @param options - The coverage settings, each one left out takes Jest's default
     * @param cwd - The project folder that the patterns, the reports, and the coverage folder are relative to
     *
     * @remarks
     * Nothing is instrumented or written yet.
     * The plugin instruments as the suites build, and {@link CoverageService.write} writes at the end.
     *
     * @example
     * ```ts
     * const coverage = new CoverageService({ reporters: [ 'text-summary' ], thresholds: { lines: 80 } });
     * ```
     *
     * @since 1.0.0
     */

    constructor(private readonly options: CoverageOptionsInterface = {}, cwd: string = process.cwd()) {
        this.collector = new CollectorService(options, cwd);
    }

    /**
     * Returns the esbuild plugin that adds counters to the covered files.
     *
     * @returns The plugin
     *
     * @remarks
     * The plugin asks the collector which files are covered, so the files it instruments are the files the reports count.
     *
     * @example
     * ```ts
     * await esbuild.build({ entryPoints: [ 'src/main.ts' ], bundle: true, plugins: [ coverage.plugin() ] });
     * ```
     *
     * @since 1.0.0
     */

    plugin(): Plugin {
        return probePlugin(this.collector.included, this.collector.cwd);
    }

    /**
     * Writes the configured reports and checks the thresholds.
     *
     * @param print - Receives each printed report, such as `text`, with a blank line before and after it
     * @returns A message for each threshold that is not met, empty when all are
     *
     * @remarks
     * Printed reports go to `print`, unless their options name a `file`, which gets them without colors.
     * File reports go to the coverage folder, which is created only when a reporter writes to it.
     * With `all` set, the files that no test loaded are added first, with one search for all the reports.
     * The caller decides what a failed threshold does, such as setting the exit code.
     *
     * @example
     * ```ts
     * const failures = coverage.write(text => process.stdout.write(text));
     * process.exitCode = failures.length ? 1 : 0;
     * ```
     *
     * @since 1.0.0
     */

    write(print: (text: string) => void): Array<string> {
        this.addUntested();
        const directory = resolve(this.collector.cwd, this.options.directory ?? DEFAULT_DIRECTORY);

        for (const entry of this.options.reporters ?? DEFAULT_REPORTERS) {
            const reporter = typeof entry === 'string' ? entry : entry[0];
            const settings = (typeof entry === 'string' ? undefined : entry[1]) ?? {};

            if (PRINTED_REPORTERS[reporter]) {
                if (settings.file) writeReport(join(directory, settings.file), `${ this.produce(reporter, { ...settings, colors: false }) }\n`);
                else print(`\n${ this.produce(reporter, settings) }\n`);
                continue;
            }

            if (reporter === 'html' || reporter === 'lcov') {
                htmlReport(this.collector, join(directory, settings.subdir ?? (reporter === 'lcov' ? 'lcov-report' : '')), settings);
            }

            const file = REPORT_FILES[reporter];
            if (file) writeReport(join(directory, settings.file ?? file), this.produce(reporter, settings)!);
        }

        return checkThresholds(this.collector, this.options.thresholds);
    }

    /**
     * Produces one report as a string, without printing or writing anything.
     *
     * @param reporter - The reporter, such as `json`, `lcov`, `cobertura`, or `text`
     * @param options - Its options, the same as in {@link CoverageOptionsInterface.reporters}
     * @returns The report, or `undefined` for `html`, which is a folder of pages, and for `none`
     *
     * @remarks
     * Use it to send a report somewhere other than the console or the coverage folder:
     * an HTTP request, a CI annotation, a database, or a test assertion.
     * The text reports carry ANSI colors unless `colors` is `false`.
     * `text-lcov` is the LCOV data trimmed for printing, while `lcov` and `lcovonly` keep the final line break of the file.
     * With `all` set, the files that no test loaded are added first.
     *
     * @example
     * ```ts
     * coverage.render('json-summary');            // '{"total":{"lines":{"total":5,"covered":4,...'
     * coverage.render('cobertura');               // '<?xml version="1.0" ?>...'
     * coverage.render('text', { colors: false }); // the table, without ANSI codes
     * ```
     *
     * @since 1.0.0
     */

    render(reporter: CoverageReporterType, options: CoverageReporterOptionsInterface = {}): string | undefined {
        this.addUntested();

        return this.produce(reporter, options);
    }

    /**
     * Adds the files that `include` matches but no test loaded, with every counter at zero, when `all` is set.
     *
     * @remarks
     * Each such file is parsed as the plugin would instrument it, so its statements, functions,
     * and branches are the same ones that a run would count, all of them not run.
     * A file that a test loaded keeps its counts, and a file with nothing to count, such as one with only types,
     * is left out, so calling it again only searches the folders.
     * {@link CoverageService.write} and {@link CoverageService.render} call it, so a caller rarely needs to.
     *
     * @example
     * ```ts
     * const coverage = new CoverageService({ include: [ 'src/**' ], all: true });
     * coverage.addUntested();
     *
     * coverage.collector.files.has('/project/src/never-imported.ts'); // true
     * ```
     *
     * @since 1.1.0
     */

    addUntested(): void {
        if (!this.options.all) return;

        const { collector } = this;
        for (const file of sourceFiles(collector.cwd, this.options.include ?? DEFAULT_INCLUDE, collector.included)) {
            if (collector.files.has(file)) continue;

            let code: string;
            try {
                code = readFileSync(file, 'utf8');
            } catch {
                continue;
            }

            const probe = new ProbeService(code, file);
            probe.instrument();

            const { meta } = probe;
            if (!meta.statements.length && !meta.functions.length) continue;

            collector.add({
                [file]: {
                    meta,
                    statements: new Array<number>(meta.statements.length).fill(0),
                    functions: new Array<number>(meta.functions.length).fill(0),
                    branches: new Array<number>(meta.branches.length).fill(0)
                }
            });
        }
    }

    /**
     * Runs the report function of a reporter.
     *
     * @param reporter - The reporter
     * @param options - Its options
     * @returns The report, or `undefined` for a reporter without a text form
     *
     * @remarks
     * {@link CoverageService.write} calls it for each reporter after one search for untested files,
     * rather than {@link CoverageService.render}, which would search again for every report.
     *
     * @since 1.1.0
     */

    private produce(reporter: CoverageReporterType, options: CoverageReporterOptionsInterface): string | undefined {
        switch (reporter) {
            case 'text': return textReport(this.collector, options);
            case 'text-summary': return textSummaryReport(this.collector, options);
            case 'text-lcov': return lcovReport(this.collector).trimEnd();
            case 'teamcity': return teamcityReport(this.collector);
            case 'json': return jsonReport(this.collector);
            case 'json-summary': return jsonSummaryReport(this.collector);
            case 'lcov':
            case 'lcovonly': return lcovReport(this.collector);
            case 'clover': return cloverReport(this.collector);
            case 'cobertura': return coberturaReport(this.collector);
            default: return undefined;
        }
    }
}
