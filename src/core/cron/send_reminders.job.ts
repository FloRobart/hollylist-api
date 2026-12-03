import AppConfig from '../../config/AppConfig';
import * as RemindersService from '../../modules/reminders/reminders.service';
import { isWebPushEnabled } from '../push/web_push_sender';
import { getLocalTime } from '../utils/calendar';
import * as logger from '../utils/logger';



/* The job looks for the reminders to send every hour: after a restart, the ones of the day are not lost */
const RUN_INTERVAL = 60 * 60 * 1000;

/* A reminder must not wake anyone up */
const FIRST_HOUR = 9;
const LAST_HOUR = 20;



/**
 * Starts the job that sends the reminders of the events to the browsers, now and then every hour.
 * Without its private key, the API cannot send any notification: the job does not start.
 */
export function startSendRemindersJob(): void {
    if (!isWebPushEnabled()) {
        logger.warning("WEB_PUSH_PRIVATE_KEY is not set: no reminder is sent to the browsers");
        return;
    }

    sendReminders();
    setInterval(sendReminders, RUN_INTERVAL);
}

/**
 * Sends the reminders of the day, unless it is too early or too late in the day.
 * Never throws: an error must not stop the API, and the next run tries again.
 */
async function sendReminders(): Promise<void> {
    const { hour } = getLocalTime(AppConfig.time_zone);
    if (hour < FIRST_HOUR || hour > LAST_HOUR) return;

    try {
        await RemindersService.sendDueReminders();
    } catch (error) {
        logger.error("Reminders not sent :", error);
    }
}
