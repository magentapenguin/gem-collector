export default {
    async fetch(request, env) {
        console.log(request.url);
        const url = new URL(request.url);
        if (url.pathname === '/') {
            return new Response('', {
                status: 302,
                headers: { Location: '/gem-collector' },
            });
        }
        return env.ASSETS.fetch(request);
    },
};
