import { Client } from '@colyseus/sdk';

const serverHost =
    import.meta.env.VITE_SERVER_HOST ||
    `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}`;

export const colyseusSDK = new Client(serverHost);
