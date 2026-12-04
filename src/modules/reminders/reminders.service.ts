import AppConfig from '../../config/AppConfig';
import { writeReminderBody, writeReminderTitle } from '../../core/push/reminder_message';
import { addDays, addMonths, getDaysBetween, getToday, getYear } from '../../core/utils/calendar';
import * as logger from '../../core/utils/logger';
import { CalendarEventTypeSchema } from '../events/events.schema';
import * as EventsService from '../events/events.service';
import { EventPeople, EventRow } from '../events/events.types';
import * as GiftsService from '../gifts/gifts.service';
import { Gift } from '../gifts/gifts.types';
import * as PushSubscriptionsService from '../push_subscriptions/push_subscriptions.service';
import * as RemindersRepository from './reminders.repository';
import { GiftStatus, Occurrence, Reminder, ReminderPeople } from './reminders.types';



/* When an event is announced: early enough to find a gift, then to buy it */
const REMINDER_TIMES = [
    { timeLeft: "dans 1 mois", getReminderDate: (date: string) => addMonths(date, -1) },
    { timeLeft: "dans 1 semaine", getReminderDate: (date: string) => addDays(date, -7) },
];

/* Days during which a reminder can still be sent after its date, when the API was stopped on that day */
const MAX_DELAY_IN_DAYS = 3;



/*========*/
/* SELECT */
/*========*/
/**
 * Gets the reminders to come of a user, for the devices that plan their notifications by themselves.
 * @param userId The ID of the user.
 * @returns The reminders, from the closest to the furthest.
 * @throws AppError if the events or the gifts cannot be retrieved.
 */
export async function selectReminders(userId: number): Promise<Reminder[]> {
    const today = getToday(AppConfig.time_zone);
    const reminders = await buildReminders(userId, today);

    return reminders
        .filter((reminder) => reminder.reminder_date >= today)
        .sort((first, second) => first.reminder_date.localeCompare(second.reminder_date));
}


/*======*/
/* SEND */
/*======*/
/**
 * Sends the reminders of the day to the browsers of every user.
 * A failure for a user does not keep the other ones from being reminded.
 * @throws AppError if the users cannot be retrieved.
 */
export async function sendDueReminders(): Promise<void> {
    const userIds = await PushSubscriptionsService.selectSubscribedUserIds();

    for (const userId of userIds) {
        await sendDueRemindersOf(userId).catch((error) => logger.error(`Reminders of user-${userId} not sent :`, error));
    }
}

/**
 * Sends the reminders of the day to the browsers of a user.
 * @param userId The ID of the user.
 * @throws AppError if the events, the gifts or the subscriptions cannot be retrieved.
 */
async function sendDueRemindersOf(userId: number): Promise<void> {
    const today = getToday(AppConfig.time_zone);
    const reminders = await buildReminders(userId, today);
    const dueReminders = reminders.filter((reminder) => isDue(reminder, today));

    for (const reminder of dueReminders) {
        await sendReminder(userId, reminder);
    }
}

/**
 * Sends a reminder once. It is written down first, so that two runs at the same time do not send it twice.
 * @param userId The ID of the user.
 * @param reminder The reminder.
 * @throws AppError if the reminder cannot be written down, or the subscriptions retrieved.
 */
async function sendReminder(userId: number, reminder: Reminder): Promise<void> {
    const isFirstTime = await RemindersRepository.insertSentReminder(userId, reminder);
    if (!isFirstTime) { return; }

    const { title, body, path } = reminder;
    const isReceived = await PushSubscriptionsService.notifyUser(userId, { title, body, path });
    if (isReceived) { return; }

    /* No browser got it: the next run tries again */
    await RemindersRepository.deleteSentReminder(userId, reminder);
}



/*===========*/
/* UTILITIES */
/*===========*/
/**
 * Builds every reminder of the next date of each event of a user, past ones included.
 * @param userId The ID of the user.
 * @param today The current day.
 * @returns The reminders.
 * @throws AppError if the events or the gifts cannot be retrieved.
 */
async function buildReminders(userId: number, today: string): Promise<Reminder[]> {
    const [events, gifts] = await Promise.all([EventsService.selectEventRows(userId), GiftsService.selectGifts(userId)]);
    const occurrences = events.flatMap((event) => findNextOccurrences(event, today));

    return occurrences.flatMap((occurrence) => buildRemindersOf(occurrence, gifts, today));
}

/**
 * Builds the reminders of an event on one of its dates.
 * @param occurrence The event on its date.
 * @param gifts The gifts of the user.
 * @param today The current day.
 * @returns The reminders, one for each time the event is announced.
 */
function buildRemindersOf(occurrence: Occurrence, gifts: Gift[], today: string): Reminder[] {
    const peoples = occurrence.peoples.map((people) => toReminderPeople(people, occurrence, gifts));
    const isForOnePerson = peoples.length === 1;

    return REMINDER_TIMES.map(({ timeLeft, getReminderDate }) => {
        const reminderDate = getReminderDate(occurrence.date);
        const exactTimeLeft = reminderDate >= today ? timeLeft : writeDaysLeft(today, occurrence.date);

        return {
            event_id: occurrence.event.id,
            occurrence_date: occurrence.date,
            reminder_date: reminderDate,
            title: writeReminderTitle(occurrence, exactTimeLeft),
            body: writeReminderBody(occurrence, peoples),
            path: isForOnePerson ? `/peoples/${peoples[0].people_id}` : `/events/${occurrence.event.id}`,
        };
    });
}

/**
 * Finds the next dates of an event: a single one, except for the birthdays.
 * An event of the calendar without anyone concerned is not worth a reminder.
 * @param event The event.
 * @param today The current day.
 * @returns The event on each of its next dates, none when nobody knows them or when the event is over.
 */
function findNextOccurrences(event: EventRow, today: string): Occurrence[] {
    if (event.event_type === 'birthday') { return findNextBirthdays(event, today); }

    const date = EventsService.findNextDate(event, null, today);
    const isCalendarEvent = CalendarEventTypeSchema.safeParse(event.event_type).success;
    const isForNobody = isCalendarEvent && event.peoples.length === 0;

    return date === null || isForNobody ? [] : [{ event, date, peoples: event.peoples }];
}

/**
 * Finds the next birthday of each person. People born on the same day share the same date.
 * @param event The event of the birthdays.
 * @param today The current day.
 * @returns The event on each of its next dates, without the people whose date of birth nobody knows.
 */
function findNextBirthdays(event: EventRow, today: string): Occurrence[] {
    const peoplesByDate = new Map<string, EventPeople[]>();

    for (const people of event.peoples) {
        const date = EventsService.findNextDate(event, people.date_of_birth, today);
        if (date === null) { continue; }

        peoplesByDate.set(date, [...(peoplesByDate.get(date) ?? []), people]);
    }

    return [...peoplesByDate].map(([date, peoples]) => ({ event, date, peoples }));
}

/**
 * Finds where the gifts of a person stand for an event.
 * @param people The person.
 * @param occurrence The event on its date.
 * @param gifts The gifts of the user.
 * @returns The person, with the status of its gifts and the number of its ideas, for any event.
 */
function toReminderPeople(people: EventPeople, occurrence: Occurrence, gifts: Gift[]): ReminderPeople {
    const giftsOfPeople = gifts.filter((gift) => gift.people_id === people.people_id);
    const giftsOfOccurrence = giftsOfPeople.filter((gift) => isPlannedFor(gift, occurrence));

    return {
        ...people,
        gift_status: findGiftStatus(giftsOfOccurrence),
        ideas_count: giftsOfPeople.filter(isIdea).length,
    };
}

/**
 * Tells where the gifts planned for an event stand.
 * @param gifts The gifts planned for the event.
 * @returns The status.
 */
function findGiftStatus(gifts: Gift[]): GiftStatus {
    if (gifts.length === 0) { return 'missing'; }

    return gifts.every((gift) => gift.is_purchased) ? 'ready' : 'to_buy';
}

/**
 * Tells whether a gift is planned for an event on its date. An event that comes back every year needs
 * the right year. The other ones happen once: any gift that is more than an idea is for that date.
 * @param gift The gift.
 * @param occurrence The event on its date.
 * @returns true if the gift is planned for this date.
 */
function isPlannedFor(gift: Gift, { event, date }: Occurrence): boolean {
    if (gift.event_id !== event.id) { return false; }

    return event.is_yearly ? gift.gift_year === getYear(date) : !isIdea(gift);
}

/**
 * Tells whether a gift is only an idea: no date, no purchase done nor planned.
 * @param gift The gift.
 * @returns true if the gift is an idea.
 */
function isIdea(gift: Gift): boolean {
    return gift.gift_year === null && !gift.is_purchased && gift.purchase_date === null;
}

/**
 * Tells whether a reminder must be sent today, possibly a little late.
 * @param reminder The reminder.
 * @param today The current day.
 * @returns true if the reminder must be sent.
 */
function isDue(reminder: Reminder, today: string): boolean {
    const oldestDueDate = addDays(today, -MAX_DELAY_IN_DAYS);

    return reminder.reminder_date <= today && reminder.reminder_date >= oldestDueDate;
}

/**
 * Writes the time left before an event, for a reminder sent late.
 * @param today The current day.
 * @param date The date of the event.
 * @returns The time left, such as "dans 5 jours".
 */
function writeDaysLeft(today: string, date: string): string {
    return `dans ${getDaysBetween(today, date)} jours`;
}
