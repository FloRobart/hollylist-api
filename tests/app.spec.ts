import axios from 'axios';
import { once } from 'node:events';
import { Server } from 'node:http';
import { AddressInfo } from 'node:net';
import app from '../src/app';
import { Database } from '../src/core/models/Database.model';



/* The authentication server is replaced by a mock */
jest.mock('axios');
const axiosGetMock = axios.get as jest.Mock;

/* Nothing needs to be printed: neither the expected errors nor the access logs */
jest.mock('../src/core/utils/logger');
jest.mock('morgan', () => Object.assign(
    () => (_req: unknown, _res: unknown, next: () => void) => next(),
    { token: jest.fn() },
));

const AUTHORIZATION_HEADER = 'Bearer header.payload.signature';

/* A token of the link of a shared wishlist: 43 characters of base64url */
const SHARE_TOKEN = 'q3Xv9dK2pL0sT8wYbN4mZ1cR7eF6gH5jA2uI9oP3kQx';

const USER_FROM_AUTHENTICATION_SERVER = {
    id: 42,
    email: 'user@hollylist.fr',
    pseudo: 'user',
    auth_methods_id: 1,
    is_connected: true,
    is_verified_email: true,
    last_logout_at: '2026-11-01T00:00:00.000Z',
    created_at: '2026-01-01T00:00:00.000Z',
};

const PEOPLE_ROW = {
    id: 1,
    first_name: 'Alice',
    last_name: null,
    date_of_birth: '1990-05-12',
    is_birth_year_known: true,
    people_description: null,
    interests: ['Cuisine'],
    dislikes: [],
    user_id: 42,
    created_at: new Date('2026-11-01T10:00:00.000Z'),
    updated_at: new Date('2026-11-01T10:00:00.000Z'),
};



/**
 * Tests of the whole API, through a real HTTP server
 */
describe('Application tests', () => {
    let server: Server;
    let baseUrl: string;
    let executeMock: jest.SpyInstance;


    beforeAll(async () => {
        server = app.listen(0, '127.0.0.1');
        await once(server, 'listening');
        baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    });


    afterAll(() => {
        server.close();
    });


    beforeEach(() => {
        axiosGetMock.mockResolvedValue({ status: 200, data: USER_FROM_AUTHENTICATION_SERVER });
        executeMock = jest.spyOn(Database, 'execute').mockResolvedValue([PEOPLE_ROW]);
    });


    afterEach(() => {
        jest.restoreAllMocks();
    });


    it('Answers the health check without authentication', async () => {
        const response = await fetch(`${baseUrl}/`);

        expect(response.status).toBe(200);
        expect(axiosGetMock).not.toHaveBeenCalled();
    });


    it('Refuses a request without token, without reading the database', async () => {
        const response = await fetch(`${baseUrl}/peoples`);

        expect(response.status).toBe(401);
        expect(executeMock).not.toHaveBeenCalled();
    });


    it('Answers the people of the user given by the authentication server, never the one of the body', async () => {
        const response = await fetch(`${baseUrl}/peoples`, {
            method: 'GET',
            headers: { Authorization: AUTHORIZATION_HEADER },
        });

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual([{ ...PEOPLE_ROW, created_at: '2026-11-01T10:00:00.000Z', updated_at: '2026-11-01T10:00:00.000Z' }]);
        expect(executeMock).toHaveBeenCalledWith(expect.objectContaining({ values: [USER_FROM_AUTHENTICATION_SERVER.id] }));
    });


    it('Answers an empty array, not 204, when the user has no people', async () => {
        executeMock.mockResolvedValue([]);

        const response = await fetch(`${baseUrl}/peoples`, { headers: { Authorization: AUTHORIZATION_HEADER } });

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual([]);
    });


    it('Creates a person for the user of the token, even if the body names another user', async () => {
        /* First query: the number of people of the user, under the limit */
        executeMock.mockResolvedValueOnce([{ count: 0 }]);

        const response = await sendJson('POST', '/peoples', { first_name: 'Alice', user_id: 1, user: { id: 1 } });

        expect(response.status).toBe(201);
        const insertQuery = executeMock.mock.calls[1][0];
        expect(insertQuery.text).toContain('INSERT INTO peoples');
        expect(insertQuery.values).toEqual(['Alice', null, null, true, null, [], [], USER_FROM_AUTHENTICATION_SERVER.id, []]);
    });


    it('Refuses an invalid body with 400, without writing in the database', async () => {
        const response = await sendJson('POST', '/gifts', { gift_name: '', people_id: 'abc' });

        expect(response.status).toBe(400);
        expect(executeMock).not.toHaveBeenCalled();
    });


    it('Never answers the hash of the code of the application', async () => {
        executeMock.mockResolvedValue([{ code_hash: 'scrypt$16384$8$1$c2FsdA==$a2V5', failed_attempts: 0, blocked_until: null }]);

        const response = await fetch(`${baseUrl}/app_lock`, { headers: { Authorization: AUTHORIZATION_HEADER } });

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ is_code_set: true, is_without_code: false });
    });


    it('Refuses with 403 to forget the code of the application without a recent login', async () => {
        const response = await sendJson('DELETE', '/app_lock', {});

        expect(response.status).toBe(403);
        expect(executeMock).not.toHaveBeenCalled();
    });


    it('Refuses an invalid identifier in the URL with 400', async () => {
        const response = await sendJson('DELETE', '/gifts/1e3', {});

        expect(response.status).toBe(400);
        expect(executeMock).not.toHaveBeenCalled();
    });


    it('Answers a shared wishlist without authentication, and without the user it belongs to', async () => {
        executeMock
            .mockResolvedValueOnce([{
                wishlist_id: 7,
                owner_name: 'Floris',
                wishlist_name: null,
                occasion_type: 'christmas',
                occasion_year: 2026,
                occasion_date: null,
            }])
            .mockResolvedValueOnce([{ id: 1, wish_name: 'Livre', wish_description: null, price: '29.90', link: null, is_reserved: true, reserved_by: 'Mamie' }]);

        const response = await fetch(`${baseUrl}/shared_wishlists/${SHARE_TOKEN}`);

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({
            owner_name: 'Floris',
            wishlist_name: null,
            occasion_type: 'christmas',
            occasion_year: 2026,
            occasion_date: '2026-12-25',
            wishes: [{ id: 1, wish_name: 'Livre', wish_description: null, price: 29.9, link: null, is_reserved: true, reserved_by: 'Mamie' }],
        });
        expect(axiosGetMock).not.toHaveBeenCalled();
        expect(executeMock.mock.calls[0][0].values[0]).toBe(SHARE_TOKEN);
        expect(executeMock.mock.calls[1][0].values).toEqual([7]);
    });


    it('Refuses an invalid link of a shared wishlist with 400, without reading the database', async () => {
        const response = await fetch(`${baseUrl}/shared_wishlists/not-a-token`);

        expect(response.status).toBe(400);
        expect(executeMock).not.toHaveBeenCalled();
    });


    it('Refuses to manage the shared link of a wishlist without token', async () => {
        const response = await fetch(`${baseUrl}/wishlist_share/7`, { method: 'POST' });

        expect(response.status).toBe(401);
        expect(executeMock).not.toHaveBeenCalled();
    });


    it('Shows the pseudo given by the authentication server to the relatives, never a name of the body', async () => {
        executeMock.mockImplementation(async (query) => [{ wishlist_id: 7, share_token: query.values[2], expires_on: null }]);

        const response = await sendJson('POST', '/wishlist_share/7', { owner_name: 'Someone else' });

        expect(response.status).toBe(201);
        const upsertQuery = executeMock.mock.calls[0][0];
        expect(upsertQuery.values[0]).toBe(USER_FROM_AUTHENTICATION_SERVER.id);
        expect(upsertQuery.values[1]).toBe(7);
        expect(upsertQuery.values[3]).toBe(USER_FROM_AUTHENTICATION_SERVER.pseudo);
        expect(await response.json()).toEqual({ wishlist_id: 7, share_token: upsertQuery.values[2], expires_on: null });
    });


    it('Refuses with 400 a link that would already be expired, without writing in the database', async () => {
        const response = await sendJson('POST', '/wishlist_share/7', { expires_on: '2000-01-01' });

        expect(response.status).toBe(400);
        expect(executeMock).not.toHaveBeenCalled();
    });


    it('Refuses with 400 a wish without wishlist, without writing in the database', async () => {
        const response = await sendJson('POST', '/wishes', { wish_name: 'Livre' });

        expect(response.status).toBe(400);
        expect(executeMock).not.toHaveBeenCalled();
    });


    it('Answers 404 to an unknown URL', async () => {
        const response = await fetch(`${baseUrl}/unknown`, { headers: { Authorization: AUTHORIZATION_HEADER } });

        expect(response.status).toBe(404);
    });


    /**
     * Sends a JSON body with the token of the user.
     * @param method The HTTP method
     * @param path The path of the URL
     * @param body The body, encoded in JSON
     * @returns The response
     */
    async function sendJson(method: string, path: string, body: object): Promise<Response> {
        return await fetch(`${baseUrl}${path}`, {
            method,
            headers: { Authorization: AUTHORIZATION_HEADER, 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
    }
});
