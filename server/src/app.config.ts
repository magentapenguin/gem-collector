import {
    defineServer,
    defineRoom,
    monitor,
    playground,
    createRouter,
    createEndpoint,
} from 'colyseus';

/**
 * Import your Room files
 */
import { MyRoom } from './rooms/MyRoom.js';

export const server = defineServer({
    /**
     * Define your room handlers:
     */
    rooms: {
        my_room: defineRoom(MyRoom, { mode: 'grab' }).filterBy(['mode']),
        battle_room: defineRoom(MyRoom, { mode: 'shoot' }).filterBy(['mode']),
    },

    devMode: process.env.NODE_ENV !== 'production',

    /**
     * Experimental: Define API routes. Built-in integration with the "playground" and SDK.
     *
     * Usage from SDK:
     *   client.http.get("/api/hello").then((response) => {})
     *
     */
    routes: createRouter({
        api_hello: createEndpoint(
            '/api/hello',
            { method: 'GET' },
            async (ctx) => {
                return { message: 'Hello World' };
            },
        ),
    }),

    /**
     * Bind your custom express routes here:
     * Read more: https://expressjs.com/en/starter/basic-routing.html
     */
    express: (app) => {
        /**
         * Use @colyseus/monitor
         * If you expose it in production, make sure to protect it with a password:
         * https://docs.colyseus.io/tools/monitoring#password-protection
         */
        if (process.env.NODE_ENV !== 'production') {
            app.use('/monitor', monitor());
        }

        /**
         * Use @colyseus/playground
         * (It is not recommended to expose this route in a production environment)
         */
        if (process.env.NODE_ENV !== 'production') {
            app.use('/', playground());
        }

        app.get('/status', (req, res) => {
            res.send('ok');
        });

        // cors
        app.use((req, res, next) => {
            res.header('Access-Control-Allow-Origin', '*');
            res.header(
                'Access-Control-Allow-Methods',
                'GET,PUT,POST,DELETE,OPTIONS',
            );
            res.header(
                'Access-Control-Allow-Headers',
                'Content-Type, Authorization, Content-Length, X-Requested-With',
            );
            next();
        });
    },
});

export default server;
