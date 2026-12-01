import type * as kt from 'kaplay';
import { k } from './kaplay';
import { button } from './utils';
import { objs, avatars } from './resources';
import { setupPlayers } from './player';
import './winScreen';

for (const obj of objs) {
    k.loadCrew('sprite', obj);
}

for (const avatar of avatars) {
    k.loadCrew('sprite', avatar);
}

k.loadCrew('sprite', 'bean');
k.loadCrew('sprite', 'mark');

const bg = k.add([
    k.pos(0, 0),
    k.rect(k.width(), k.height()),
    k.color('#c499f2'),
    k.fixed(),
    k.stay(),
    k.z(-1),
]);

export const PLAYER_SPEED = 2e2;

k.add([
    k.pos(0, -30),
    k.rect(k.width(), 30),
    k.color('#422c59'),
    k.area(),
    k.stay(),
    k.body({
        isStatic: true,
    }),
    k.z(-1),
    'outer_wall',
]);
k.add([
    k.pos(0, k.height()),
    k.rect(k.width(), 30),
    k.color('#422c59'),
    k.area(),
    k.stay(),
    k.body({
        isStatic: true,
    }),
    k.z(-1),
    'outer_wall',
]);
k.add([
    k.pos(k.width(), 0),
    k.rect(30, k.height()),
    k.color('#422c59'),
    k.area(),
    k.stay(),
    k.body({
        isStatic: true,
    }),
    k.z(-1),
    'outer_wall',
]);
k.add([
    k.pos(-30, 0),
    k.rect(30, k.height()),
    k.color('#422c59'),
    k.area(),
    k.stay(),
    k.body({
        isStatic: true,
    }),
    k.z(-1),
    'outer_wall',
]);

export function processMoveVel(vec: kt.Vec2) {
    const length = vec.len() / PLAYER_SPEED;
    if (length > 0) {
        vec = vec.scale(Math.min(1, 1 / length));
    }
    return k.vec2(vec.x * k.dt(), vec.y * k.dt());
}

k.scene('game_grab', () => {
    k.setGravity(0);

    const session = setupPlayers({
        mode: 'grab',
        onRoomJoined: (room) => {
            const initial = room.state.collectible;
            const collectible = k.add([
                k.sprite(initial?.sprite || 'coin'),
                k.pos(initial?.x ?? k.width() / 2, initial?.y ?? k.height() / 2),
                k.anchor('center'),
                k.area({ isSensor: true }),
            ]);

            let lastCollectSent = 0;
            collectible.onUpdate(() => {
                const c = room.state.collectible;
                if (!c) return;
                collectible.pos = k.vec2(c.x, c.y);
                if (c.sprite && collectible.sprite !== c.sprite) {
                    collectible.sprite = c.sprite;
                }
            });

            collectible.onCollide('player', (p) => {
                if (!p.isLocal || !room.state.collectible) return;
                const now = k.time();
                if (now - lastCollectSent < 0.15) return;
                lastCollectSent = now;
                p.stamina = k.clamp(p.stamina + 15, 0, 100);
                room.send('move', {
                    x: p.pos.x,
                    y: p.pos.y,
                    stamina: p.stamina,
                    recharging: p.recharging,
                });
                room.send('collect', {});
            });
        },
    });

    void session;
});

k.scene('game_shoot', () => {
    k.setGravity(0);

    const session = setupPlayers({ mode: 'shoot' });
    let pendingKnockout = false;

    k.onUpdate(() => {
        const room = session.getRoom();
        if (!room) return;
        const localPlayer = session.players.get(room.sessionId);
        if (!localPlayer) return;

        if (localPlayer.stamina > 5) {
            pendingKnockout = false;
            return;
        }

        if (!pendingKnockout) {
            pendingKnockout = true;
            const payload = localPlayer.lastAttackerId
                ? { attackerId: localPlayer.lastAttackerId }
                : {};
            room.send('knockout', payload);
        }
    });
});

k.scene('main_menu', () => {
    k.add([
        k.text('Gem Collector'),
        k.anchor('center'),
        k.pos(k.width() / 2, 100),
    ]);
    button('Play', k.vec2(k.width() / 2, 200), () => k.go('game_grab'), {
        fontSize: 24,
    });
    button(
        'Play Battle Mode',
        k.vec2(k.width() / 2, 260),
        () => k.go('game_shoot'),
        {
            fontSize: 24,
        },
    );
});
k.add([
    k.text('Loading...', {
        font: 'monospace',
    }),
    k.anchor('center'),
    k.pos(k.width() / 2, k.height() / 2),
]);
k.onLoad(() => {
    k.go('main_menu');
});