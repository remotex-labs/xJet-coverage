/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { FileCoverageInterface, MetricsInterface } from '@services/interfaces/collector-service.interface';

/**
 * Which files {@link groupFiles} leaves out.
 *
 * @since 1.0.0
 */

export interface GroupOptionsInterface {
    /**
     * Leaves out the files without a statement, such as one with only types.
     *
     * @since 1.0.0
     */

    skipEmpty?: boolean;

    /**
     * Leaves out the files with every line, function, and branch covered.
     *
     * @since 1.0.0
     */

    skipFull?: boolean;
}

/**
 * A covered file, as the reports list it.
 *
 * @since 1.0.0
 */

export interface ReportFileInterface {
    /**
     * The coverage of the file.
     *
     * @since 1.0.0
     */

    file: FileCoverageInterface;

    /**
     * The file name, without its folder.
     *
     * @since 1.0.0
     */

    name: string;

    /**
     * The metrics of the file, computed once.
     *
     * @since 1.0.0
     */

    metrics: MetricsInterface;
}

/**
 * A folder of covered files, as the reports list it.
 *
 * @since 1.0.0
 */

export interface ReportFolderInterface {
    /**
     * The path relative to the project folder, empty for the project folder itself.
     *
     * @since 1.0.0
     */

    path: string;

    /**
     * The metrics of the files in the folder, added up.
     *
     * @since 1.0.0
     */

    metrics: MetricsInterface;

    /**
     * The files, sorted by name.
     *
     * @since 1.0.0
     */

    files: Array<ReportFileInterface>;
}
