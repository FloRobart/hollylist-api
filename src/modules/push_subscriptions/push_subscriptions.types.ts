import { z } from "zod";
import {
    PushPublicKeySchema,
    PushSubscriptionsDeleteSchema,
    PushSubscriptionsInsertSchema,
    PushSubscriptionsSchema,
} from "./push_subscriptions.schema";



/* SELECT */
export type PushPublicKey = z.infer<typeof PushPublicKeySchema>;
export type PushSubscription = z.infer<typeof PushSubscriptionsSchema>;

/* INSERT */
export type PushSubscriptionInsert = z.infer<typeof PushSubscriptionsInsertSchema>;

/* DELETE */
export type PushSubscriptionDelete = z.infer<typeof PushSubscriptionsDeleteSchema>;
