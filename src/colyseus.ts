import { Client } from "@colyseus/sdk";

export const colyseusSDK = new Client(`${location.protocol}//${import.meta.env.VITE_SERVER_HOST}`);
