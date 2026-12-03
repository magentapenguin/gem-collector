import { Room, Client, CloseCode } from 'colyseus';
import { MyRoomState, Player } from './schema/MyRoomState.js';
import {
    moveMessageSchema,
    switchMessageSchema,
    fireMessageSchema,
    knockOutMessageSchema,
    aimMessageSchema,
    avatarMessageSchema,
} from './schema/messageSchemas.js';
import {
    ProjectileManager,
    ProjectileType,
    projectiles as projectileDefs,
} from './projectiles.js';
import * as v from 'valibot';

const ARENA_WIDTH = 4 * 300;
const ARENA_HEIGHT = 3 * 300;
const SPAWN_PADDING = 50;
const WIN_SCORE = 10;

const avatars = [
    'glady',
    'bean',
    'bag',
    'btfly',
    'bobo',
    'ghostiny',
    'ghosty',
    'mark',
];

const collectibleSprites = [
    'apple',
    'lightning',
    'coin',
    'egg',
    'key',
    'meat',
    'mushroom',
];

function clamp(val: number, min: number, max: number) {
    return Math.max(min, Math.min(max, val));
}

function randomInt(min: number, max: number) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

export class MyRoom extends Room<{ state: MyRoomState }> {
    maxClients = 4;
    state = new MyRoomState();
    private playerCounter = 0;
    private projectileManager!: ProjectileManager;

    private randomSpawnPos(avoidPlayers = false): { x: number; y: number } {
        for (let attempt = 0; attempt < 20; attempt++) {
            const x = randomInt(SPAWN_PADDING, ARENA_WIDTH - SPAWN_PADDING);
            const y = randomInt(SPAWN_PADDING, ARENA_HEIGHT - SPAWN_PADDING);
            if (!avoidPlayers) {
                return { x, y };
            }
            let tooClose = false;
            this.state.players.forEach((player) => {
                const dx = player.x - x;
                const dy = player.y - y;
                if (Math.hypot(dx, dy) < 80) {
                    tooClose = true;
                }
            });
            if (!tooClose) {
                return { x, y };
            }
        }
        return {
            x: randomInt(SPAWN_PADDING, ARENA_WIDTH - SPAWN_PADDING),
            y: randomInt(SPAWN_PADDING, ARENA_HEIGHT - SPAWN_PADDING),
        };
    }

    private respawnCollectible() {
        const pos = this.randomSpawnPos(true);
        this.state.collectible.x = pos.x;
        this.state.collectible.y = pos.y;
        this.state.collectible.sprite =
            collectibleSprites[
                Math.floor(Math.random() * collectibleSprites.length)
            ];
    }

    private awardPoint(player: Player) {
        if (this.state.winnerSessionId) return;
        player.score += 1;
        if (player.score >= WIN_SCORE) {
            this.state.winnerSessionId = player.sessionId;
            this.state.winnerAvatar = player.avatar;
            this.state.winnerName = player.name;
            this.broadcast('winner', {
                sessionId: player.sessionId,
                avatar: player.avatar,
                name: player.name,
            });
        }
    }

    onCreate(options: { mode?: string }) {
        this.state.mode = options?.mode === 'shoot' ? 'shoot' : 'grab';
        this.respawnCollectible();
        this.projectileManager = new ProjectileManager(
            this.state,
            ARENA_WIDTH,
            ARENA_HEIGHT,
        );
        this.patchRate = 1000 / 30;
        this.setTimestep((deltaTime) => {
            if (this.state.winnerSessionId) return;
            const dt = Math.min(deltaTime / 1000, 0.1);
            this.projectileManager.update(
                dt,
                ({ victim, sender, senderId, damage, vamp }) => {
                    victim.stamina = clamp(
                        victim.stamina - Math.max(0, damage),
                        0,
                        100,
                    );
                    // if (victim.stamina < 20) {
                    //     victim.recharging = true;
                    // }
                    this.clients.get(victim.sessionId)?.send('hit', {
                        senderId,
                        damage,
                    });
                    if (sender && senderId !== victim.sessionId && vamp > 0) {
                        sender.stamina = clamp(sender.stamina + vamp, 0, 100);
                        this.clients
                            .get(senderId)
                            ?.send('stamina_boost', { amount: vamp });
                    }
                },
            );
        }, 1000 / 60);
    }

    messages = {
        move: (client: Client, message: unknown) => {
            if (this.state.winnerSessionId) return;
            const player = this.state.players.get(client.sessionId);
            if (!player) return;
            const parsed = v.safeParse(moveMessageSchema, message);
            if (!parsed.success) return;
            player.x = clamp(parsed.output.x, 0, ARENA_WIDTH);
            player.y = clamp(parsed.output.y, 0, ARENA_HEIGHT);
            if (parsed.output.stamina !== undefined) {
                player.stamina = clamp(parsed.output.stamina, 0, 100);
            }
            // if (parsed.output.recharging !== undefined) {
            //     player.recharging = parsed.output.recharging;
            // }
        },
        switch: (client: Client, message: unknown) => {
            if (this.state.winnerSessionId) return;
            const player = this.state.players.get(client.sessionId);
            if (!player) return;
            const parsed = v.safeParse(switchMessageSchema, message);
            if (!parsed.success) return;
            player.selectedWeapon = parsed.output.weaponIndex;
        },
        fire: (client: Client, message: unknown) => {
            if (this.state.winnerSessionId) return;
            const player = this.state.players.get(client.sessionId);
            if (!player) return;
            const parsed = v.safeParse(fireMessageSchema, message);
            if (!parsed.success) return;
            const weaponType = parsed.output.weaponIndex as ProjectileType;
            const def = projectileDefs[weaponType];
            if (!def) return;
            if (parsed.output.x !== undefined) {
                player.x = clamp(parsed.output.x, 0, ARENA_WIDTH);
            }
            if (parsed.output.y !== undefined) {
                player.y = clamp(parsed.output.y, 0, ARENA_HEIGHT);
            }
            if (player.stamina <= def.staminaCost) return;
            player.selectedWeapon = weaponType;
            player.stamina = clamp(player.stamina - def.staminaCost, 0, 100);
            if (player.stamina < 20) {
                // player.recharging = true;
            }
            let targetId = parsed.output.targetId;
            if (!targetId || !this.state.players.has(targetId)) {
                this.state.players.forEach((other) => {
                    if (!targetId && other.sessionId !== client.sessionId) {
                        targetId = other.sessionId;
                    }
                });
            }
            this.projectileManager.spawn(
                player,
                parsed.output.angle,
                targetId,
                weaponType,
            );
        },
        collect: (client: Client) => {
            if (this.state.winnerSessionId || this.state.mode !== 'grab')
                return;
            const player = this.state.players.get(client.sessionId);
            if (!player) return;
            const dist = Math.hypot(
                player.x - this.state.collectible.x,
                player.y - this.state.collectible.y,
            );
            if (dist > 140) return;
            player.stamina = clamp(player.stamina + 15, 0, 100);
            this.awardPoint(player);
            this.respawnCollectible();
        },
        knockout: (client: Client, message: unknown) => {
            if (this.state.winnerSessionId || this.state.mode !== 'shoot')
                return;
            const victim = this.state.players.get(client.sessionId);
            if (!victim) return;
            const parsed = v.safeParse(knockOutMessageSchema, message);
            const attackerId = parsed.success
                ? parsed.output.attackerId
                : undefined;

            let scorer: Player | undefined;
            if (attackerId && attackerId !== client.sessionId) {
                scorer = this.state.players.get(attackerId);
            }
            if (!scorer) {
                this.state.players.forEach((candidate) => {
                    if (!scorer && candidate.sessionId !== client.sessionId) {
                        scorer = candidate;
                    }
                });
            }

            const pos = this.randomSpawnPos(true);
            victim.x = pos.x;
            victim.y = pos.y;
            victim.stamina = 100;

            client.send('respawn', { x: pos.x, y: pos.y });

            if (scorer) {
                this.awardPoint(scorer);
            }
        },
        aim: (client: Client, message: unknown) => {
            if (this.state.winnerSessionId) return;
            const player = this.state.players.get(client.sessionId);
            if (!player) return;
            const parsed = v.safeParse(aimMessageSchema, message);
            if (!parsed.success) return;
            player.aimX = parsed.output.aimX;
            player.aimY = parsed.output.aimY;
        },
        avatar: (client: Client, message: unknown) => {
            if (this.state.winnerSessionId) return;
            const player = this.state.players.get(client.sessionId);
            if (!player) return;
            const parsed = v.safeParse(avatarMessageSchema, message);
            if (!parsed.success) return;
            if (!avatars.includes(parsed.output.avatarId)) return;
            player.avatar = parsed.output.avatarId;
        },
    };

    onJoin(client: Client, options?: { avatar?: string }) {
        console.log(client.sessionId, 'joined!');

        const pos = this.randomSpawnPos(true);
        const player = new Player();
        player.x = pos.x;
        player.y = pos.y;
        player.sessionId = client.sessionId;
        player.selectedWeapon = 0;
        player.score = 0;
        player.stamina = 100;

        this.playerCounter += 1;
        player.name = `P${this.playerCounter}`;

        if (options?.avatar && avatars.includes(options.avatar)) {
            player.avatar = options.avatar;
        } else {
            const usedAvatars = new Set<string>();
            this.state.players.forEach((p) => usedAvatars.add(p.avatar));
            const available = avatars.filter((a) => !usedAvatars.has(a));
            const pool = available.length > 0 ? available : avatars;
            player.avatar = pool[Math.floor(Math.random() * pool.length)];
        }

        this.state.players.set(client.sessionId, player);
    }

    onLeave(client: Client, code: CloseCode) {
        this.state.players.delete(client.sessionId);
        console.log(client.sessionId, 'left!', code);
    }

    onDispose() {
        console.log('room', this.roomId, 'disposing...');
    }
}
