/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { ThresholdsType } from '@components/interfaces/threshold-component.interface';
import type { TextReportOptionsInterface } from '@providers/interfaces/text-provider.interface';
import type { CollectorOptionsInterface } from '@services/interfaces/collector-service.interface';

/**
 * The coverage reporters, with the names and outputs of Jest's.
 *
 * @remarks
 * | Reporter | Output |
 * | --- | --- |
 * | `text` | the coverage table, printed |
 * | `text-summary` | the four totals, printed |
 * | `text-lcov` | the LCOV data, printed |
 * | `teamcity` | TeamCity service messages with the totals, printed |
 * | `json` | `coverage-final.json`, the Istanbul format that WebStorm and other IDEs import |
 * | `json-summary` | `coverage-summary.json` |
 * | `lcov` | `lcov.info` and an HTML report in `lcov-report/` |
 * | `lcovonly` | `lcov.info` |
 * | `html` | an HTML report, `index.html` and a page per file |
 * | `clover` | `clover.xml` |
 * | `cobertura` | `cobertura-coverage.xml`, which GitLab and Azure DevOps read |
 * | `none` | nothing |
 *
 * @since 1.0.0
 */

export type CoverageReporterType =
    | 'clover' | 'cobertura' | 'html' | 'json' | 'json-summary' | 'lcov' | 'lcovonly'
    | 'none' | 'teamcity' | 'text' | 'text-lcov' | 'text-summary';

/**
 * The options of one reporter, given as `[ name, options ]`, as in Jest.
 *
 * @remarks
 * `skipFull`, `maxCols`, and `colors` come from the text report, and `skipEmpty` also applies to `html`.
 *
 * @example
 * ```ts
 * reporters: [ [ 'text', { skipFull: true } ], [ 'json', { file: 'coverage.json' } ] ]
 * ```
 *
 * @since 1.0.0
 */

export interface CoverageReporterOptionsInterface extends TextReportOptionsInterface {
    /**
     * The file name of a file reporter inside the coverage folder,
     * or a file that a printed reporter writes to instead of printing.
     *
     * @remarks
     * A printed report written to a file never has colors.
     *
     * @since 1.0.0
     */

    file?: string;

    /**
     * The folder of an HTML report inside the coverage folder.
     *
     * @since 1.0.0
     */

    subdir?: string;
}

/**
 * A reporter, by name or with its options.
 *
 * @since 1.0.0
 */

export type CoverageReporterEntryType = CoverageReporterType | [ CoverageReporterType, CoverageReporterOptionsInterface? ];

/**
 * The coverage settings of one run, named as Jest names them.
 *
 * @since 1.0.0
 */

export interface CoverageOptionsInterface extends CollectorOptionsInterface {
    /**
     * The reports to write or print, `clover`, `json`, `lcov`, and `text` by default, as in Jest.
     *
     * @since 1.0.0
     */

    reporters?: Array<CoverageReporterEntryType>;

    /**
     * The folder that the file reports go to, relative to the project folder, `coverage` by default.
     *
     * @since 1.0.0
     */

    directory?: string;

    /**
     * The minimums that the run must meet, in Jest's `coverageThreshold` form.
     *
     * @since 1.0.0
     */

    thresholds?: ThresholdsType;

    /**
     * Whether the reports also list the files that `include` matches but no test loaded, at 0%.
     *
     * @remarks
     * Without it, a report lists only the files that a test loaded, since only those are instrumented.
     * With it, {@link CoverageService.write} and {@link CoverageService.render} first search the folders
     * that `include` names, and count every covered script that the run never loaded as not run.
     * Jest does the same when `collectCoverageFrom` is set.
     *
     * @since 1.1.0
     */

    all?: boolean;
}
