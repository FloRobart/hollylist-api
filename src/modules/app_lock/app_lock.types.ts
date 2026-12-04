import { z } from "zod";
import {
    AppLockCodeSchema,
    AppLockRowsSchema,
    AppLockSchema,
    AppLockUpdateSchema,
    AppLockVerificationSchema,
} from "./app_lock.schema";



/* SELECT */
export type AppLockRow = z.infer<typeof AppLockRowsSchema>;
export type AppLock = z.infer<typeof AppLockSchema>;
export type AppLockVerification = z.infer<typeof AppLockVerificationSchema>;

/* INSERT */
export type AppLockCode = z.infer<typeof AppLockCodeSchema>;

/* UPDATE */
export type AppLockUpdate = z.infer<typeof AppLockUpdateSchema>;
