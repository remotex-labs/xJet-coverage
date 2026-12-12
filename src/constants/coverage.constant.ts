/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { CoverageReporterEntryType, CoverageReporterType } from '@services/interfaces/coverage-service.interface';

/**
 * The reporters of a run that sets none, as in Jest.
 *
 * @since 1.0.0
 */

export const DEFAULT_REPORTERS: Array<CoverageReporterEntryType> = [ 'clover', 'json', 'lcov', 'text' ];

/**
 * The folder of the file reports when the run sets none, as in Jest.
 *
 * @since 1.0.0
 */

export const DEFAULT_DIRECTORY = 'coverage';

/**
 * The file that each file reporter writes by default, named as Jest names it.
 *
 * @since 1.0.0
 */

export const REPORT_FILES: Readonly<Partial<Record<CoverageReporterType, string>>> = {
    'json': 'coverage-final.json',
    'json-summary': 'coverage-summary.json',
    'lcov': 'lcov.info',
    'lcovonly': 'lcov.info',
    'clover': 'clover.xml',
    'cobertura': 'cobertura-coverage.xml'
};

/**
 * The reporters whose output is printed rather than written to the coverage folder.
 *
 * @since 1.0.0
 */

export const PRINTED_REPORTERS: Readonly<Partial<Record<CoverageReporterType, true>>> = {
    'text': true,
    'teamcity': true,
    'text-lcov': true,
    'text-summary': true
};
