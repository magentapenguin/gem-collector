import { PLAYER_SPEED, processMoveVel } from '.';
import { k } from './kaplay';
import { objs } from './resources';
import { button } from './utils';

interface WinnerInfo {
    avatar: string;
    name: string;
    isLocal: boolean;
}

k.scene('winner', (winner: WinnerInfo | string) => {
    const info: WinnerInfo =
        typeof winner === 'string'
            ? {
                  avatar: winner === 'P1' ? 'bean' : 'mark',
                  name: winner,
                  isLocal: false,
              }
            : winner;

    k.setGravity(1000);
    const spawner = k.add([k.timer()]);
    spawner.loop(0.02, () => {
        const x = k.randi(0, k.width() / 2) + k.randi(0, k.width() / 2); // Prefer center
        const obj = spawner.add([
            k.sprite(k.choose(objs)),
            k.pos(x, -60),
            k.anchor('center'),
            k.area({ collisionIgnore: ['wall', 'outer_wall', 'falling'] }),
            k.body({ stickToPlatform: false }),
            k.offscreen({ destroy: true }),
            'falling',
        ]);
        obj.onCollide('player', (player) => {
            obj.destroy();
            player.score += 1;
        });
    });

    const player = k.add([
        k.sprite(info.avatar || 'bean'),
        k.pos(k.width() / 2, k.height() - 50),
        k.anchor('center'),
        k.area(),
        k.body(),
        { moveVel: k.vec2(), score: 0 },
        'player',
    ]);

    k.add([
        k.pos(k.width() / 2, k.height() / 2),
        k.text(
            info.isLocal
                ? `Winner: ${info.name} (You!)`
                : `Winner: ${info.name}`,
            { size: 32 },
        ),
        k.anchor('center'),
    ]);

    player.onButtonDown('left', () => {
        player.moveVel.x = -PLAYER_SPEED;
    });
    player.onButtonDown('right', () => {
        player.moveVel.x = PLAYER_SPEED;
    });
    player.onButtonPress('up', () => {
        if (player.isGrounded()) {
            player.jump();
        }
    });

    player.onUpdate(() => {
        player.moveBy(processMoveVel(player.moveVel).scale(2));
        player.moveVel.x = 0;
        player.moveVel.y = 0;
    });
    player.onDraw(() => {
        k.drawText({
            text: `Score: ${player.score}`,
            pos: k.vec2(0, -50),
            size: 16,
            anchor: 'center',
        });
    });
    button('Main Menu', k.vec2(k.width() / 2, k.height() / 2 + 50), () => {
        k.go('main_menu');
    });
});
