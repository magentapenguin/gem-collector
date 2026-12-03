/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_SERVER_HOST: string;
    // add env variables here
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
