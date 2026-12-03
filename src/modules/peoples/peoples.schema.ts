import { z } from "zod";
import { DatabaseIdSchema, databaseIdListSchema, nullableTextSchema, textListSchema } from "../../core/schemas/common.schema";



/* Oldest date of birth accepted from the client */
const OLDEST_DATE_OF_BIRTH = "1900-01-01";

/* Limits of the lists of a person: far above the needs, only there to bound the size of a row */
const MAX_TASTES = 50;
const MAX_TASTE_LENGTH = 100;
const MAX_EVENTS_PER_PEOPLE = 1_000;

const ONE_DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;



/*========*/
/* SELECT */
/*========*/
/**
 * Schema of a person, as stored in the database.
 * Lenient on purpose: it also describes the rows imported from the former installation,
 * which were never checked as strictly as a creation is now.
 */
export const PeoplesSchema = z.object({
    id: DatabaseIdSchema,
    first_name: z.string(),
    last_name: z.string().nullable(),
    date_of_birth: z.iso.date().nullable(),
    is_birth_year_known: z.boolean(),
    people_description: z.string().nullable(),
    interests: z.string().array(),
    dislikes: z.string().array(),

    user_id: DatabaseIdSchema,

    created_at: z.date().readonly(),
    updated_at: z.date().readonly(),
});



/*========*/
/* INSERT */
/*========*/
/**
 * Schema of a date of birth sent by the client, as "YYYY-MM-DD".
 */
const DateOfBirthSchema = z.iso.date().refine(isPossibleDateOfBirth);

/**
 * Schema of what a person likes, or does not like.
 */
const TastesSchema = textListSchema(MAX_TASTES, MAX_TASTE_LENGTH);

/**
 * Schema of the events that concern a person. The ones that are not events of the user are ignored.
 */
const PeopleEventIdsSchema = databaseIdListSchema(MAX_EVENTS_PER_PEOPLE);

/**
 * Schema of a person sent by the client, to create it.
 * There is no user_id: the user always comes from the authentication server.
 * When the year of birth is not known, only the day and the month of the date of birth are right.
 */
export const PeoplesInsertSchema = z.object({
    first_name: z.string().trim().min(1).max(255),
    last_name: nullableTextSchema(255),
    date_of_birth: DateOfBirthSchema.nullable().default(null),
    is_birth_year_known: z.boolean().default(true),
    people_description: nullableTextSchema(5000),
    interests: TastesSchema.default([]),
    dislikes: TastesSchema.default([]),

    event_ids: PeopleEventIdsSchema.default([]),
});



/*========*/
/* UPDATE */
/*========*/
/**
 * Schema of a person sent by the client, to replace an existing one: the same fields as a creation.
 * The ones the former versions of the application do not know are required: such a version gets an error,
 * instead of erasing them without knowing it.
 */
export const PeoplesUpdateSchema = PeoplesInsertSchema.extend({
    is_birth_year_known: z.boolean(),
    interests: TastesSchema,
    dislikes: TastesSchema,

    event_ids: PeopleEventIdsSchema,
});



/*===========*/
/* UTILITIES */
/*===========*/
/**
 * Tells whether a date of birth is possible: not before OLDEST_DATE_OF_BIRTH, nor after tomorrow.
 * Tomorrow rather than today, because the day of the client can already be the next one in UTC.
 * Dates written "YYYY-MM-DD" are in the same order alphabetically and chronologically.
 * @param dateOfBirth The date of birth, as "YYYY-MM-DD"
 * @returns true if the date of birth is possible
 */
function isPossibleDateOfBirth(dateOfBirth: string): boolean {
    const tomorrow = new Date(Date.now() + ONE_DAY_IN_MILLISECONDS).toISOString().slice(0, 10);

    return dateOfBirth >= OLDEST_DATE_OF_BIRTH && dateOfBirth <= tomorrow;
}
