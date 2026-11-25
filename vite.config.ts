import { defineConfig } from 'vite';
import { colyseus } from 'colyseus/vite';

export default defineConfig({
    plugins: [
        colyseus({
            serverEntry: '/server/src/index.ts',
        }),
    ],
});
