import { EventType } from '../../modules/events/events.types';
import { Occurrence, ReminderPeople } from '../../modules/reminders/reminders.types';
import { getYear } from '../utils/calendar';



/*
 * French texts of the reminders, shown on the screen of the device, even locked.
 * They never name a gift: whoever sees the screen may be the person it is for.
 */



/* Beyond this number, the names would hide the end of the notification */
const MAX_NAMES = 3;

const EVENT_LABELS: Record<EventType, string> = {
    birthday: "Anniversaire",
    christmas: "Noël",
    valentines_day: "Saint-Valentin",
    easter: "Pâques",
    grandmothers_day: "Fête des grands-mères",
    mothers_day: "Fête des mères",
    fathers_day: "Fête des pères",
    grandfathers_day: "Fête des grands-pères",
    name_day: "Fête",
    wedding_anniversary: "Anniversaire de mariage",
    wedding: "Mariage",
    birth: "Naissance",
    baptism: "Baptême",
    housewarming: "Crémaillère",
    graduation: "Diplôme",
    retirement: "Départ à la retraite",
    party: "Fête",
    other: "Événement",
};

/* Events shared by everyone: their title does not name the people they concern */
const SHARED_EVENT_TYPES: EventType[] = [
    'christmas',
    'valentines_day',
    'easter',
    'grandmothers_day',
    'mothers_day',
    'fathers_day',
    'grandfathers_day',
];



/*=======*/
/* TITLE */
/*=======*/
/**
 * Writes the title of a reminder, such as "Anniversaire de Marie dans 1 mois".
 * @param occurrence The announced event.
 * @param timeLeft The time left before the event, such as "dans 1 mois".
 * @returns The title.
 */
export function writeReminderTitle(occurrence: Occurrence, timeLeft: string): string {
    return `${writeEventLabel(occurrence)} ${timeLeft}`;
}

/**
 * Names an event, such as "Noël" or "Anniversaire de Marie".
 * @param occurrence The event.
 * @returns The name of the event.
 */
function writeEventLabel({ event, peoples }: Occurrence): string {
    if (event.event_name !== null) { return event.event_name; }

    const label = EVENT_LABELS[event.event_type];
    if (SHARED_EVENT_TYPES.includes(event.event_type) || peoples.length === 0) { return label; }

    return `${label} ${writeOf(writeNames(peoples))}`;
}



/*======*/
/* BODY */
/*======*/
/**
 * Writes the body of a reminder: the date of the event, then where the gifts stand.
 * @param occurrence The announced event.
 * @param peoples The people concerned, with where their gifts stand.
 * @returns The body.
 */
export function writeReminderBody(occurrence: Occurrence, peoples: ReminderPeople[]): string {
    return [writeDateSentence(occurrence), ...writeGiftSentences(peoples)].join(' ');
}

/**
 * Writes the date of an event, with the age of the person for a birthday.
 * @param occurrence The event.
 * @returns The sentence.
 */
function writeDateSentence({ event, date, peoples }: Occurrence): string {
    const [people] = peoples;
    const isAgeKnown = event.event_type === 'birthday' && peoples.length === 1 && people.is_birth_year_known;
    if (!isAgeKnown || people.date_of_birth === null) { return `C'est le ${writeDate(date)}.`; }

    const age = getYear(date) - getYear(people.date_of_birth);
    return `${people.first_name} aura ${pluralize(age, "an", "ans")} le ${writeDate(date)}.`;
}

/**
 * Writes where the gifts of an event stand.
 * @param peoples The people concerned, with where their gifts stand.
 * @returns The sentences, none without anyone concerned.
 */
function writeGiftSentences(peoples: ReminderPeople[]): string[] {
    if (peoples.length === 0) { return []; }
    if (peoples.length === 1) { return [writeGiftSentence(peoples[0])]; }

    const missing = peoples.filter((people) => people.gift_status === 'missing');
    const toBuy = peoples.filter((people) => people.gift_status === 'to_buy');
    if (missing.length === 0 && toBuy.length === 0) { return ["Tous les cadeaux sont prêts."]; }

    return [
        ...(missing.length > 0 ? [`Il manque un cadeau pour ${writeNames(missing)}.`] : []),
        ...(toBuy.length > 0 ? [`Il reste à acheter le cadeau ${writeOf(writeNames(toBuy))}.`] : []),
    ];
}

/**
 * Writes where the gift of the only person concerned stands.
 * @param people The person.
 * @returns The sentence.
 */
function writeGiftSentence(people: ReminderPeople): string {
    if (people.gift_status === 'ready') { return "Le cadeau est prêt."; }
    if (people.gift_status === 'to_buy') { return "Le cadeau est choisi, il reste à l'acheter."; }
    if (people.ideas_count === 0) { return "Pas encore de cadeau : c'est le moment d'en chercher un."; }

    const ideas = pluralize(people.ideas_count, "idée est notée", "idées sont notées");
    return `Pas encore de cadeau, mais ${ideas}.`;
}



/*===========*/
/* UTILITIES */
/*===========*/
/**
 * Writes a day in French, such as "samedi 12 décembre" or "jeudi 1er avril".
 * @param date The day, as "YYYY-MM-DD".
 * @returns The written day.
 */
function writeDate(date: string): string {
    const formatter = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

    return formatter.format(new Date(`${date}T00:00:00Z`)).replace(" 1 ", " 1er ");
}

/**
 * Lists the first names of people, such as "Marie, Paul et Léa" or "Marie, Paul, Léa et 2 autres".
 * @param peoples The people, at least one.
 * @returns The list.
 */
function writeNames(peoples: { first_name: string }[]): string {
    const names = peoples.slice(0, MAX_NAMES).map((people) => people.first_name);
    const othersCount = peoples.length - names.length;
    const items = othersCount === 0 ? names : [...names, pluralize(othersCount, "autre", "autres")];

    const lastItem = items[items.length - 1];
    return items.length === 1 ? lastItem : `${items.slice(0, -1).join(", ")} et ${lastItem}`;
}

/**
 * Writes "de" before a name, or "d'" before a vowel sound: "de Marie", "d'Alice", "d'Hugo", "d'Yves", "de Yann".
 * @param name The name.
 * @returns The name after "de" or "d'".
 */
function writeOf(name: string): string {
    const nameWithoutAccents = name.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
    const startsWithVowelSound = /^([aeiouh]|y[^aeiou])/.test(nameWithoutAccents);

    return startsWithVowelSound ? `d'${name}` : `de ${name}`;
}

/**
 * Writes a number followed by its word. In French, zero and one are singular.
 * @param count The number.
 * @param singular The word in the singular.
 * @param plural The word in the plural.
 * @returns The number and its word.
 */
function pluralize(count: number, singular: string, plural: string): string {
    return `${count} ${count > 1 ? plural : singular}`;
}
