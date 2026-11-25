import { PLAYER_SPEED, processMoveVel } from '.';
import type { Player } from '../server/src/rooms/schema/MyRoomState';
import type { MyRoom } from '../server/src/rooms/MyRoom';
import { k } from './kaplay';
import { ProjectileType, projectiles, shootProjectile } from './projectile';
import { stamina } from './stamina';
import { randomPos } from './utils';
import { colyseusSDK } from './colyseus';

function createPlayer(player: Player, room: MyRoom) {
    const character = k.add([
        k.sprite(player.avatar),
        k.pos(randomPos(50)),
        k.anchor('center'),
        k.area(),
        k.body(),
        stamina(),
        {
            score: 0,
            selectedWeapon: ProjectileType.NORMAL,
        },
        'player',
    ]);

    character.onDraw(() => {
        k.drawText({
            text: 'P1',
            size: 16,
            pos: k.vec2(32, -30),
            align: 'center',
        });
        k.drawText({
            text: projectiles[character.selectedWeapon].name,
            size: 12,
            pos: k.vec2(0, 32),
            align: 'left',
        });
    });

    character.onButtonDown('up', () => {
        character.moveVel.y = -PLAYER_SPEED;
    });

    character.onButtonDown('down', () => {
        character.moveVel.y = PLAYER_SPEED;
    });

    character.onButtonDown('left', () => {
        character.moveVel.x = -PLAYER_SPEED;
    });

    character.onButtonDown('right', () => {
        character.moveVel.x = PLAYER_SPEED;
    });

    character.onButtonDown('dash', () => {
        if (character.stamina <= 20 || character.recharging || character.moveVel.len() === 0) return;
        character.moveBy(processMoveVel(character.moveVel).scale(5));
        character.consumeStamina(200 * k.dt());
    });

    // character.onUpdate(() => {
    //     if (character.score < p2.score && character.stamina < 100) {
    //         // give a stamina boost if behind
    //         character.stamina += k.dt() * 20;
    //     }
    // });

    character.onButtonPress('switch', () => {
        character.selectedWeapon =
            (character.selectedWeapon + 1) % Object.keys(projectiles).length;
        if (projectiles[character.selectedWeapon].hidden) {
            character.selectedWeapon =
                (character.selectedWeapon + 1) % Object.keys(projectiles).length;
        }
    });

    character.onButtonPress('fire', () => {
        if (
            character.stamina <= projectiles[character.selectedWeapon].staminaCost ||
            character.recharging
        )
            return;
        character.consumeStamina(projectiles[character.selectedWeapon].staminaCost);
        shootProjectile(character, p2, character.selectedWeapon);
    });
}
