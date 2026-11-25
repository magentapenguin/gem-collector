import type * as kt from 'kaplay';
import { k } from './kaplay';
import { button, randomPos } from './utils';
import { objs } from './resources';
import './winScreen';

for (const obj of objs) {
    k.loadCrew('sprite', obj);
}

k.loadCrew('font', 'happy');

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

    const { p1, p2 } = setupPlayers();

    function findCollectiblePos() {
        let out = randomPos(50);
        do {
            out = randomPos(50);
        } while (out.dist(p1.pos) < 50 || out.dist(p2.pos) < 50);
        return out;
    }

    const collectible = k.add([
        k.sprite(k.choose(objs)),
        k.pos(findCollectiblePos()),
        k.body(),
        k.anchor('center'),
        k.area(),
    ]);

    collectible.onCollide('player', (p) => {
        p.score += 1;
        p.stamina += 15;
        collectible.pos = findCollectiblePos();
        collectible.sprite = k.choose(objs);
    });
});

k.scene('game_shoot', () => {
    k.setGravity(0);

    
    p1.onUpdate(() => {
        if (p1.stamina <= 5) {
            p2.score += 1;
            p1.stamina = 100;
            p1.pos = randomPos(50);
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
k.onUpdate(() => {
    k.go('main_menu');
});
