import { z } from "zod";



/* Largest value of an INTEGER column of PostgreSQL: beyond it, the database refuses the query,
   and the client would get a 500 instead of a 400 */
const MAX_DATABASE_ID = 2_147_483_647;

/* Days accepted from the client, written like the DATE columns of PostgreSQL */
const OLDEST_CALENDAR_DATE = "1900-01-01";
const LATEST_CALENDAR_DATE = "2200-12-31";



/**
 * Schema of the identifier of a row of the database.
 */
export const DatabaseIdSchema = z.int().min(1).max(MAX_DATABASE_ID);

/**
 * Schema of the parameters of a URL ending with an identifier, such as "/peoples/12".
 * Only digits are accepted: Number() alone would also read "1e3" or "0x10".
 */
export const IdParamsSchema = z.object({
    id: z.string().trim().regex(/^\d+$/).transform((id) => Number(id)).pipe(DatabaseIdSchema),
});

/**
 * Schema of a day of the calendar sent by the client, as "YYYY-MM-DD".
 * Such texts are in the same order alphabetically and chronologically.
 */
export const CalendarDateSchema = z.iso.date().refine(
    (date) => date >= OLDEST_CALENDAR_DATE && date <= LATEST_CALENDAR_DATE,
);

/**
 * Schema of an optional text sent by the client. A missing, empty or blank text is stored as null.
 * @param maxLength The maximum length of the text, once trimmed
 * @returns The Zod schema of the text
 */
export function nullableTextSchema(maxLength: number) {
    return z.preprocess(
        (text) => (typeof text === "string" && text.trim() === "") ? null : text,
        z.string().trim().max(maxLength).nullable(),
    ).default(null);
}

/**
 * Schema of a list of short texts sent by the client. A text written twice is kept once.
 * @param maxItems The maximum number of texts
 * @param maxLength The maximum length of each text, once trimmed
 * @returns The Zod schema of the list
 */
export function textListSchema(maxItems: number, maxLength: number) {
    return z.array(z.string().trim().min(1).max(maxLength)).max(maxItems).transform(removeDuplicates);
}

/**
 * Schema of a list of identifiers sent by the client. An identifier written twice is kept once.
 * @param maxItems The maximum number of identifiers
 * @returns The Zod schema of the list
 */
export function databaseIdListSchema(maxItems: number) {
    return z.array(DatabaseIdSchema).max(maxItems).transform(removeDuplicates);
}



/*===========*/
/* UTILITIES */
/*===========*/
/**
 * Removes the values already met in a list.
 * @param values The list
 * @returns The list without duplicates, in the same order
 */
function removeDuplicates<T>(values: T[]): T[] {
    return [...new Set(values)];
}
