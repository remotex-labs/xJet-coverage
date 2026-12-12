/**
 * The options of the HTML report, named as Jest names them.
 *
 * @since 1.0.0
 */

export interface HtmlReportOptionsInterface {
    /**
     * Leaves out the files without a statement, such as one with only types.
     *
     * @since 1.0.0
     */

    skipEmpty?: boolean;
}
