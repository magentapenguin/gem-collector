import { defineConfig } from 'vite';
import { colyseus } from 'colyseus/vite';
import { cloudflare } from '@cloudflare/vite-plugin';

export default defineConfig({
    plugins: [
        colyseus({
            serverEntry: '/server/src/index.ts',
        }),
        cloudflare(),
    ],
    base: '/gem-collector',
});
