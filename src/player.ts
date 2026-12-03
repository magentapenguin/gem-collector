import type * as kt from 'kaplay';
import { PLAYER_SPEED, processMoveVel } from '.';
import { getStateCallbacks, type Room } from '@colyseus/sdk';
import type {
    MyRoomState,
    Player,
} from '../server/src/rooms/schema/MyRoomState';
import { k } from './kaplay';
import {
    ProjectileType,
    projectiles,
    createProjectileVisual,
} from './projectile';
import { stamina } from './stamina';
import { colyseusSDK } from './colyseus';

export type GameMode = 'grab' | 'shoot';

export type PlayerObject = kt.GameObj & {
    score: number;
    selectedWeapon: ProjectileType;
    sessionId: string;
    playerName: string;
    avatar: string;
    isLocal: boolean;
    moveVel: kt.Vec2;
    stamina: number;
    recharging: boolean;
    lastAttackerId?: string;
    consumeStamina: (amount: number) => void;
};

export interface MultiplayerSession {
    players: Map<string, PlayerObject>;
    getRoom: () => Room<any, MyRoomState> | undefined;
    leave: () => void;
}

export interface SetupPlayersOptions {
    mode: GameMode;
    onRoomJoined?: (room: Room<any, MyRoomState>) => void;
    onError?: (error: unknown) => void;
}

async function createPlayer(
    player: Player,
    room: Room<any, MyRoomState>,
    players: Map<string, PlayerObject>,
    isLocal: boolean,
): Promise<PlayerObject> {
    const asset = await k.getSprite('bean');
    if (!asset) throw new Error('Failed to load sprite asset');
    const character = k.add([
        k.sprite(player.avatar || 'bean'),
        k.pos(player.x, player.y),
        k.anchor('center'),
        k.area({
            shape: new k.Rect(k.vec2(0, 0), asset.width, asset.height),
        }),
        k.body(),
        stamina(),
        {
            moveVel: k.vec2(),
            score: player.score ?? 0,
            selectedWeapon: (player.selectedWeapon ?? 0) as ProjectileType,
            sessionId: player.sessionId,
            playerName: player.name || (isLocal ? 'You' : 'Player'),
            avatar: player.avatar || 'bean',
            isLocal,
            lastAttackerId: undefined as string | undefined,
        },
        'player',
    ]) as PlayerObject;

    character.stamina = player.stamina ?? 100;
    character.onDraw(() => {
        if (isLocal) {
            const aimAngle = k.mousePos().angle(character.pos);
            const aimDir = k.Vec2.fromAngle(aimAngle);
            k.drawLine({
                p1: aimDir.scale(26),
                p2: aimDir.scale(42),
                width: 2,
                color: k.WHITE,
                opacity: 0.7,
            });
        }
        k.drawText({
            text: isLocal
                ? `${character.playerName} (You)`
                : character.playerName,
            size: 16,
            pos: k.vec2(0, -36),
            anchor: 'center',
            align: 'center',
        });
        if (isLocal) {
            k.drawText({
                text: projectiles[character.selectedWeapon]?.name ?? '',
                size: 12,
                pos: k.vec2(0, 34),
                anchor: 'center',
                align: 'center',
            });
        }
    });

    let updateElapsed = 0;
    character.onUpdate(() => {
        character.score = player.score ?? 0;
        character.playerName = player.name || character.playerName;
        if (player.avatar && character.avatar !== player.avatar) {
            character.avatar = player.avatar;
            character.sprite = player.avatar;
        }

        if (isLocal) {
            const highestScore = Array.from(players.values()).reduce(
                (max, p) => Math.max(max, p.score),
                0,
            );
            if (character.score < highestScore && character.stamina < 100) {
                character.stamina = k.clamp(
                    character.stamina + k.dt() * 20,
                    0,
                    100,
                );
            }

            character.moveBy(
                processMoveVel(character.moveVel).scale(
                    k.clamp(character.stamina / 50, 0.2, 1),
                ),
            );
            character.moveVel = k.vec2();
            updateElapsed += k.dt();
            if (updateElapsed >= 0.05) {
                room.send('move', {
                    x: character.pos.x,
                    y: character.pos.y,
                    stamina: character.stamina,
                    recharging: character.recharging,
                });
                updateElapsed = 0;
            }
        } else {
            const targetPos = k.vec2(
                player.x ?? character.pos.x,
                player.y ?? character.pos.y,
            );
            if (character.pos.dist(targetPos) > 150) {
                character.pos = targetPos;
            } else {
                character.pos = character.pos.lerp(
                    targetPos,
                    Math.min(1, k.dt() * 20),
                );
            }
            character.selectedWeapon = (player.selectedWeapon ??
                0) as ProjectileType;
            character.stamina = player.stamina ?? 100;
        }
    });

    if (isLocal) {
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
            if (
                character.stamina <= 20 ||
                character.recharging ||
                character.moveVel.len() === 0
            )
                return;
            character.moveBy(processMoveVel(character.moveVel).scale(5));
            character.consumeStamina(200 * k.dt());
        });

        character.onButtonPress('switch', () => {
            const count = Object.keys(projectiles).length;
            character.selectedWeapon = (character.selectedWeapon + 1) % count;
            if (
                projectiles[character.selectedWeapon].hidden &&
                !(window as any)?.extra
            ) {
                character.selectedWeapon =
                    (character.selectedWeapon + 1) % count;
            }
            room.send('switch', { weaponIndex: character.selectedWeapon });
        });

        character.onMouseMove(() => {
            const mousePos = k.mousePos();
            character.aimX = mousePos.x;
            character.aimY = mousePos.y;
            room.send('aim', { aimX: mousePos.x, aimY: mousePos.y });
        });

        character.onButtonPress('fire', () => {
            if (
                character.stamina <=
                    projectiles[character.selectedWeapon].staminaCost ||
                character.recharging
            )
                return;
            const mousePos = k.mousePos();
            const aimAngle = mousePos.angle(character.pos);
            const target = Array.from(players.values())
                .filter((other) => other !== character)
                .sort((a, b) => a.pos.dist(mousePos) - b.pos.dist(mousePos))[0];

            character.consumeStamina(
                projectiles[character.selectedWeapon].staminaCost,
            );
            const payload: {
                weaponIndex: ProjectileType;
                angle: number;
                targetId?: string;
                x: number;
                y: number;
            } = {
                weaponIndex: character.selectedWeapon,
                angle: aimAngle,
                x: character.pos.x,
                y: character.pos.y,
            };
            if (target?.sessionId) {
                payload.targetId = target.sessionId;
            }
            room.send('fire', payload);
        });
    }

    return character;
}

export function setupPlayers(options: SetupPlayersOptions): MultiplayerSession {
    const players = new Map<string, PlayerObject>();
    let activeRoom: Room<any, MyRoomState> | undefined;
    let disposed = false;

    const leave = () => {
        if (disposed) return;
        disposed = true;
        activeRoom?.leave();
        activeRoom = undefined;
    };

    k.onSceneLeave(() => {
        leave();
    });

    k.onKeyPress('escape', () => {
        leave();
        k.go('main_menu');
    });

    // Scoreboard HUD
    k.add([k.fixed(), k.z(2)]).onDraw(() => {
        const list = Array.from(players.values()).sort((a, b) =>
            a.playerName.localeCompare(b.playerName),
        );
        const textStr =
            list.length > 0
                ? list.map((p) => `${p.playerName}: ${p.score}`).join('  |  ')
                : 'Connecting...';
        const formatted = k.formatText({
            text: textStr,
            pos: k.vec2(k.width() / 2, 10),
            size: 24,
            align: 'center',
        });
        formatted.opt.pos = k.vec2(k.width() / 2 - formatted.width / 2, 10);
        k.drawFormattedText(formatted);

        if (list.length === 1) {
            const waiting = k.formatText({
                text: 'Waiting for another player...',
                pos: k.vec2(k.width() / 2, 44),
                size: 16,
                align: 'center',
            });
            waiting.opt.pos = k.vec2(k.width() / 2 - waiting.width / 2, 44);
            k.drawFormattedText(waiting);
        }
    });

    const roomName = options.mode === 'shoot' ? 'battle_room' : 'my_room';
    const selectedAvatar = localStorage.getItem('selectedAvatar') || undefined;
    colyseusSDK
        .joinOrCreate<MyRoomState>(roomName, {
            mode: options.mode,
            avatar: selectedAvatar,
        })
        .then((room) => {
            if (disposed) {
                room.leave();
                return;
            }
            activeRoom = room;
            const callbacks = getStateCallbacks(room);

            callbacks(room.state).players.onAdd(async (player, sessionId) => {
                if (disposed) return;
                if (sessionId === room.sessionId) {
                    const selectedAvatar =
                        localStorage.getItem('selectedAvatar');
                    if (selectedAvatar) {
                        room.send('avatar', { avatarId: selectedAvatar });
                    }
                }
                k.debug.log('Player joined: ' + sessionId);
                players.set(
                    sessionId,
                    await createPlayer(
                        player,
                        room,
                        players,
                        sessionId === room.sessionId,
                    ),
                );
            });

            callbacks(room.state).players.onChange((player, sessionId) => {
                if (disposed) return;
                const playerObj = players.get(sessionId);
                if (
                    playerObj &&
                    player.avatar &&
                    playerObj.avatar !== player.avatar
                ) {
                    playerObj.avatar = player.avatar;
                    playerObj.sprite = player.avatar;
                }
            });

            callbacks(room.state).players.onRemove((_player, sessionId) => {
                players.get(sessionId)?.destroy();
                players.delete(sessionId);
                k.debug.log('Player left: ' + sessionId);
            });

            const projectileObjects = new Map<string, kt.GameObj>();

            callbacks(room.state).projectiles.onAdd((proj, id) => {
                if (disposed) return;
                projectileObjects.set(id, createProjectileVisual(proj));
            });

            callbacks(room.state).projectiles.onRemove((_proj, id) => {
                projectileObjects.get(id)?.destroy();
                projectileObjects.delete(id);
            });

            room.onMessage(
                'hit',
                (message: { senderId: string; damage: number }) => {
                    if (disposed) return;
                    const localPlayer = players.get(room.sessionId);
                    if (!localPlayer) return;
                    localPlayer.consumeStamina(message.damage);
                    if (
                        message.senderId &&
                        message.senderId !== room.sessionId
                    ) {
                        localPlayer.lastAttackerId = message.senderId;
                    }
                },
            );

            room.onMessage('stamina_boost', (message: { amount: number }) => {
                if (disposed) return;
                const localPlayer = players.get(room.sessionId);
                if (localPlayer) {
                    localPlayer.stamina = k.clamp(
                        localPlayer.stamina + message.amount,
                        0,
                        100,
                    );
                }
            });

            room.onMessage('respawn', (message: { x: number; y: number }) => {
                if (disposed) return;
                const localPlayer = players.get(room.sessionId);
                if (localPlayer) {
                    localPlayer.pos = k.vec2(message.x, message.y);
                    localPlayer.stamina = 100;
                    localPlayer.recharging = false;
                    localPlayer.lastAttackerId = undefined;
                }
            });

            room.onMessage(
                'winner',
                (message: {
                    sessionId: string;
                    avatar: string;
                    name: string;
                }) => {
                    if (disposed) return;
                    const isLocalWinner = message.sessionId === room.sessionId;
                    leave();
                    k.go('winner', {
                        avatar: message.avatar,
                        name: message.name,
                        isLocal: isLocalWinner,
                    });
                },
            );

            options.onRoomJoined?.(room);
        })
        .catch((error: Error) => {
            console.error('Unable to join the multiplayer room:', error);
            options.onError?.(error);
            k.debug.error('Unable to join the multiplayer room', error);
            leave();
            k.go('main_menu');
        });

    return {
        players,
        getRoom: () => activeRoom,
        leave,
    };
}
