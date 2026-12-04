import { writeReminderBody, writeReminderTitle } from '../../../src/core/push/reminder_message';
import { EventRow, EventType } from '../../../src/modules/events/events.types';
import { GiftStatus, Occurrence, ReminderPeople } from '../../../src/modules/reminders/reminders.types';



/**
 * Titles of the reminders
 */
describe('Reminder titles tests', () => {
    it('Names the person for a birthday', () => {
        expect(writeTitle('birthday', ['Marie'])).toBe('Anniversaire de Marie dans 1 mois');
        expect(writeTitle('birthday', ['Léo', 'Mia'])).toBe('Anniversaire de Léo et Mia dans 1 mois');
    });


    it('Writes "d\'" before a vowel sound', () => {
        expect(writeTitle('birthday', ['Alice'])).toBe('Anniversaire d\'Alice dans 1 mois');
        expect(writeTitle('birthday', ['Émile'])).toBe('Anniversaire d\'Émile dans 1 mois');
        expect(writeTitle('birthday', ['Hugo'])).toBe('Anniversaire d\'Hugo dans 1 mois');
        expect(writeTitle('birthday', ['Yves'])).toBe('Anniversaire d\'Yves dans 1 mois');
        expect(writeTitle('birthday', ['Yann'])).toBe('Anniversaire de Yann dans 1 mois');
    });


    it('Does not name the people for an event shared by everyone', () => {
        expect(writeTitle('christmas', ['Marie', 'Paul'])).toBe('Noël dans 1 mois');
        expect(writeTitle('mothers_day', ['Maman'])).toBe('Fête des mères dans 1 mois');
    });


    it('Uses the name of the event when it has one', () => {
        expect(writeTitle('housewarming', ['Paul'], 'Crémaillère à Lyon')).toBe('Crémaillère à Lyon dans 1 mois');
    });


    it('Names an event without anyone concerned', () => {
        expect(writeTitle('wedding', [])).toBe('Mariage dans 1 mois');
    });
});



/**
 * Bodies of the reminders
 */
describe('Reminder bodies tests', () => {
    it('Gives the date, and where the gift of the person stands', () => {
        expect(writeBody([buildPeople('Marie', 'missing')])).toBe(
            'C\'est le vendredi 25 décembre. Pas encore de cadeau : c\'est le moment d\'en chercher un.',
        );
        expect(writeBody([buildPeople('Marie', 'missing', 1)])).toContain('Pas encore de cadeau, mais 1 idée est notée.');
        expect(writeBody([buildPeople('Marie', 'missing', 2)])).toContain('Pas encore de cadeau, mais 2 idées sont notées.');
        expect(writeBody([buildPeople('Marie', 'to_buy')])).toContain('Le cadeau est choisi, il reste à l\'acheter.');
        expect(writeBody([buildPeople('Marie', 'ready')])).toContain('Le cadeau est prêt.');
    });


    it('Names the people whose gift is missing, or must still be purchased', () => {
        const body = writeBody([
            buildPeople('Marie', 'missing'),
            buildPeople('Paul', 'ready'),
            buildPeople('Léa', 'missing'),
            buildPeople('Alice', 'to_buy'),
        ]);

        expect(body).toBe('C\'est le vendredi 25 décembre. Il manque un cadeau pour Marie et Léa. Il reste à acheter le cadeau d\'Alice.');
    });


    it('Names at most three people', () => {
        const names = ['Marie', 'Paul', 'Léa', 'Tom', 'Zoé'];

        expect(writeBody(names.map((name) => buildPeople(name, 'missing')))).toContain('Il manque un cadeau pour Marie, Paul, Léa et 2 autres.');
    });


    it('Says when everything is ready', () => {
        expect(writeBody([buildPeople('Marie', 'ready'), buildPeople('Paul', 'ready')])).toContain('Tous les cadeaux sont prêts.');
    });


    it('Only gives the date of an event without anyone concerned', () => {
        expect(writeBody([])).toBe('C\'est le vendredi 25 décembre.');
    });


    it('Gives the age for a birthday, unless nobody knows the year of birth', () => {
        const people = buildPeople('Marie', 'ready', 0, '1990-12-25');

        expect(writeBody([people], 'birthday')).toBe('Marie aura 36 ans le vendredi 25 décembre. Le cadeau est prêt.');
        expect(writeBody([{ ...people, is_birth_year_known: false }], 'birthday')).toContain('C\'est le vendredi 25 décembre.');
    });


    it('Writes the first day of a month as in French', () => {
        const occurrence = { ...buildOccurrence('party', []), date: '2027-04-01' };

        expect(writeReminderBody(occurrence, [])).toBe('C\'est le jeudi 1er avril.');
    });
});



/*=========*/
/* HELPERS */
/*=========*/
/**
 * Writes the title of a reminder sent one month before an event.
 * @param eventType The type of the event
 * @param names The first names of the people concerned
 * @param eventName The name of the event
 * @returns The title
 */
function writeTitle(eventType: EventType, names: string[], eventName: string | null = null): string {
    const peoples = names.map((name) => buildPeople(name, 'missing'));

    return writeReminderTitle(buildOccurrence(eventType, peoples, eventName), 'dans 1 mois');
}

/**
 * Writes the body of a reminder of an event on Christmas Day.
 * @param peoples The people concerned
 * @param eventType The type of the event
 * @returns The body
 */
function writeBody(peoples: ReminderPeople[], eventType: EventType = 'christmas'): string {
    return writeReminderBody(buildOccurrence(eventType, peoples), peoples);
}

/**
 * Builds an event on Christmas Day.
 * @param eventType The type of the event
 * @param peoples The people concerned
 * @param eventName The name of the event
 * @returns The event on its date
 */
function buildOccurrence(eventType: EventType, peoples: ReminderPeople[], eventName: string | null = null): Occurrence {
    const event = { id: 1, event_type: eventType, event_name: eventName } as EventRow;

    return { event, date: '2026-12-25', peoples };
}

/**
 * Builds a person concerned by a reminder.
 * @param firstName The first name
 * @param giftStatus Where its gift stands
 * @param ideasCount The number of its ideas
 * @param dateOfBirth Its date of birth
 * @returns The person
 */
function buildPeople(firstName: string, giftStatus: GiftStatus, ideasCount: number = 0, dateOfBirth: string | null = null): ReminderPeople {
    return {
        people_id: 1,
        first_name: firstName,
        date_of_birth: dateOfBirth,
        is_birth_year_known: true,
        gift_status: giftStatus,
        ideas_count: ideasCount,
    };
}
