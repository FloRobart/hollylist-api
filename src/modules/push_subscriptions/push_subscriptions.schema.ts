import { z } from "zod";
import { DatabaseIdSchema } from "../../core/schemas/common.schema";



/*
 * Push services of the browsers: Chrome, Firefox, Safari and Edge.
 * The API calls the endpoint sent by the client: without this list, a user could make it call any server.
 */
const PUSH_SERVICE_HOSTS = /(^|\.)(googleapis\.com|google\.com|mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;

/**
 * Schema of the address of a browser at its push service.
 */
const EndpointSchema = z.url({ protocol: /^https$/, hostname: PUSH_SERVICE_HOSTS }).max(2048);



/*========*/
/* SELECT */
/*========*/
/**
 * Schema of the public key of the API, null when it cannot send notifications.
 */
export const PushPublicKeySchema = z.object({
    public_key: z.string().nullable(),
});

/**
 * Schema of the subscription of a browser, as stored in the database.
 */
export const PushSubscriptionsSchema = z.object({
    id: DatabaseIdSchema,
    endpoint: z.string(),
    p256dh_key: z.string(),
    auth_key: z.string(),

    user_id: DatabaseIdSchema,

    created_at: z.date().readonly(),
    updated_at: z.date().readonly(),
});



/*========*/
/* INSERT */
/*========*/
/**
 * Schema of the subscription of a browser sent by the client, in the format of the browsers.
 * The keys are in base64url: 65 bytes for the first one, 16 bytes for the second one.
 */
export const PushSubscriptionsInsertSchema = z.object({
    endpoint: EndpointSchema,
    keys: z.object({
        p256dh: z.string().regex(/^[A-Za-z0-9_-]{87}=?$/),
        auth: z.string().regex(/^[A-Za-z0-9_-]{22}(==)?$/),
    }),
});



/*========*/
/* DELETE */
/*========*/
/**
 * Schema of the subscription to delete.
 */
export const PushSubscriptionsDeleteSchema = z.object({
    endpoint: EndpointSchema,
});
