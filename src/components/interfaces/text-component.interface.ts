/**
 * A piece of text that the probe inserts into the code.
 *
 * @since 1.0.0
 */

export interface InsertInterface {
    /**
     * The offset in the original code where the text goes.
     *
     * @since 1.0.0
     */

    at: number;

    /**
     * The text, which never holds a line break.
     *
     * @since 1.0.0
     */

    text: string;
}
