import { MyRoomState, Player, Projectile } from './schema/MyRoomState.js';
// @ts-ignore
import { ProjectileType, projectiles } from '../../../src/projectileData.js';
export { ProjectileType, projectiles };


export interface ProjectileHitEvent {
    victim: Player;
    sender: Player | undefined;
    senderId: string;
    damage: number;
    vamp: number;
}

interface ProjectileRuntime {
    schema: Projectile;
    speed: number;
    turnRate: number;
    tracking: boolean;
    damage: number;
    vamp: number;
    age: number;
    maxAge: number | null;
    isBeam: boolean;
}

const PLAYER_HALF_WIDTH = 22;
const PLAYER_HALF_HEIGHT = 22;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function clamp(val: number, min: number, max: number) {
    return Math.max(min, Math.min(max, val));
}

function randRange(min: number, max: number) {
    return min + Math.random() * (max - min);
}

function angleBetween(x1: number, y1: number, x2: number, y2: number) {
    return Math.atan2(y1 - y2, x1 - x2) * RAD_TO_DEG;
}

function lerpAngle(a: number, b: number, t: number) {
    let diff = ((((b - a + 180) % 360) + 360) % 360) - 180;
    return a + diff * clamp(t, 0, 1);
}

function pointToSegmentDistSq(
    px: number,
    py: number,
    ax: number,
    ay: number,
    bx: number,
    by: number,
) {
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) {
        const ex = px - ax;
        const ey = py - ay;
        return ex * ex + ey * ey;
    }
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1);
    const cx = ax + t * dx;
    const cy = ay + t * dy;
    const ex = px - cx;
    const ey = py - cy;
    return ex * ex + ey * ey;
}

export class ProjectileManager {
    private runtimes = new Map<string, ProjectileRuntime>();
    private nextId = 0;

    constructor(
        private state: MyRoomState,
        private arenaWidth: number,
        private arenaHeight: number,
    ) {}

    private addProjectile(opts: {
        senderId: string;
        type: ProjectileType;
        x: number;
        y: number;
        angle: number;
        width?: number;
        height?: number;
        speed?: number;
        turnRate?: number;
        tracking?: boolean;
        damage?: number;
        vamp?: number;
        maxAge?: number | null;
        maxAgeRange?: number;
        isBeam?: boolean;
    }) {
        const id = `p${++this.nextId}`;
        const schema = new Projectile();
        schema.id = id;
        schema.senderId = opts.senderId;
        schema.type = opts.type;
        schema.x = opts.x;
        schema.y = opts.y;
        schema.angle = opts.angle;
        schema.width = opts.width ?? 5;
        schema.height = opts.height ?? 5;
        schema.opacity = 1;

        let maxAge = opts.maxAge ?? null;
        if (opts.maxAgeRange !== undefined && maxAge !== null) {
            maxAge += randRange(-opts.maxAgeRange, opts.maxAgeRange);
        }

        const runtime: ProjectileRuntime = {
            schema,
            speed: opts.speed ?? 300,
            turnRate: opts.turnRate ?? 0,
            tracking: opts.tracking ?? false,
            damage: opts.damage ?? 20,
            vamp: opts.vamp ?? 15,
            age: 0,
            maxAge,
            isBeam: opts.isBeam ?? false,
        };

        this.runtimes.set(id, runtime);
        this.state.projectiles.set(id, schema);
    }

    private removeProjectile(id: string) {
        this.runtimes.delete(id);
        this.state.projectiles.delete(id);
    }

    public spawn(
        shooter: Player,
        angle: number,
        targetId: string | undefined,
        type: ProjectileType,
    ) {
        switch (type) {
            case ProjectileType.SCATTER: {
                const count = 5;
                for (let i = 0; i < count; i++) {
                    const a = angle - (count * 5) / 2 + i * 5;
                    this.addProjectile({
                        senderId: shooter.sessionId,
                        type,
                        x: shooter.x,
                        y: shooter.y,
                        angle: a,
                        speed: 300,
                        damage: 5,
                        vamp: 0,
                        maxAge: 2,
                    });
                }
                break;
            }

            case ProjectileType.TRACKING: {
                this.addProjectile({
                    senderId: shooter.sessionId,
                    type,
                    x: shooter.x,
                    y: shooter.y,
                    angle,
                    width: 15,
                    height: 5,
                    speed: 150,
                    turnRate: 5,
                    tracking: true,
                    damage: 90,
                    vamp: 95,
                    maxAge: 8,
                });
                break;
            }

            case ProjectileType.SCATTERTRACK: {
                const count = 8;
                for (let i = 0; i < count; i++) {
                    const a = angle - (count * 15) / 2 + i * 15;
                    this.addProjectile({
                        senderId: shooter.sessionId,
                        type,
                        x: shooter.x,
                        y: shooter.y,
                        angle: a,
                        width: 8,
                        height: 5,
                        speed: 400,
                        turnRate: 8,
                        tracking: true,
                        damage: 1,
                        vamp: 0,
                        maxAge: 12,
                    });
                }
                break;
            }

            case ProjectileType.TRANSGENDERDEATHRAY: {
                this.addProjectile({
                    senderId: shooter.sessionId,
                    type,
                    x: shooter.x,
                    y: shooter.y,
                    angle: angle + 180,
                    width: this.arenaWidth + this.arenaHeight,
                    height: 20,
                    speed: 0,
                    damage: 0,
                    vamp: 2,
                    maxAge: null,
                    isBeam: true,
                });
                break;
            }

            case ProjectileType.NORMAL:
            default: {
                this.addProjectile({
                    senderId: shooter.sessionId,
                    type: ProjectileType.NORMAL,
                    x: shooter.x,
                    y: shooter.y,
                    angle,
                    speed: 300,
                    damage: 20,
                    vamp: 15,
                    maxAge: null,
                });
                break;
            }
        }
    }

    public update(dt: number, onHit: (event: ProjectileHitEvent) => void) {
        const toRemove = new Set<string>();

        for (const [id, proj] of this.runtimes) {
            if (toRemove.has(id)) continue;
            const s = proj.schema;
            proj.age += dt;

            if (proj.isBeam) {
                s.opacity -= clamp(1 - s.opacity + 0.01, 0, 1) * 4 * dt;
                if (s.opacity <= 0) {
                    toRemove.add(id);
                    continue;
                }

                const shooter = this.state.players.get(s.senderId);
                if (!shooter) continue;

                s.x = shooter.x;
                s.y = shooter.y;
                s.angle = angleBetween(shooter.x, shooter.y, shooter.aimX, shooter.aimY);

                // Beam extends from (s.x, s.y) along (s.angle - 180)
                const dirRad = (s.angle - 180) * DEG_TO_RAD;
                const endX = s.x + Math.cos(dirRad) * s.width;
                const endY = s.y + Math.sin(dirRad) * s.width;
                const hitRadius = s.height / 2 + PLAYER_HALF_WIDTH;
                const hitRadiusSq = hitRadius * hitRadius;

                this.state.players.forEach((player) => {
                    if (player.sessionId === s.senderId) return;
                    const distSq = pointToSegmentDistSq(
                        player.x,
                        player.y,
                        s.x,
                        s.y,
                        endX,
                        endY,
                    );
                    if (distSq <= hitRadiusSq) {
                        // Scale beam damage roughly to match per-frame opacity damage at 60fps
                        const frameScale = dt * 60;
                        onHit({
                            victim: player,
                            sender: this.state.players.get(s.senderId),
                            senderId: s.senderId,
                            damage: s.opacity * frameScale,
                            vamp: proj.vamp * frameScale,
                        });
                    }
                });
                continue;
            }

            if (proj.maxAge !== null) {
                if (proj.age > proj.maxAge) {
                    toRemove.add(id);
                    continue;
                } else if (proj.age + 2 > proj.maxAge) {
                    s.opacity = clamp((proj.maxAge - proj.age) / 2, 0, 1);
                }
            }

            if (proj.turnRate > 0 && proj.tracking) {
                const sender = this.state.players.get(s.senderId);
                if (sender) {
                    const desiredAngle = angleBetween(
                        sender.aimX,
                        sender.aimY,
                        s.x,
                        s.y,
                    );
                    s.angle = lerpAngle(
                        s.angle,
                        desiredAngle,
                        dt * proj.turnRate,
                    );
                }
            }

            const rad = s.angle * DEG_TO_RAD;
            s.x += Math.cos(rad) * proj.speed * dt;
            s.y += Math.sin(rad) * proj.speed * dt;

            // Offscreen destroy
            if (
                s.x < -50 ||
                s.x > this.arenaWidth + 50 ||
                s.y < -50 ||
                s.y > this.arenaHeight + 50
            ) {
                toRemove.add(id);
                continue;
            }

            // Player collisions
            const projRadius = Math.max(s.width, s.height) / 2;
            let hitPlayer = false;
            this.state.players.forEach((player) => {
                if (hitPlayer) return;
                if (player.sessionId === s.senderId && proj.age < 1) return;
                const dx = Math.abs(player.x - s.x);
                const dy = Math.abs(player.y - s.y);
                if (
                    dx <= PLAYER_HALF_WIDTH + projRadius &&
                    dy <= PLAYER_HALF_HEIGHT + projRadius
                ) {
                    hitPlayer = true;
                    toRemove.add(id);
                    onHit({
                        victim: player,
                        sender: this.state.players.get(s.senderId),
                        senderId: s.senderId,
                        damage: proj.damage,
                        vamp: proj.vamp,
                    });
                }
            });
        }

        // Projectile-to-projectile collisions (non-beam, different senders)
        const active = Array.from(this.runtimes.entries()).filter(
            ([id, p]) => !toRemove.has(id) && !p.isBeam,
        );
        for (let i = 0; i < active.length; i++) {
            const [idA, a] = active[i];
            if (toRemove.has(idA)) continue;
            const rA = Math.max(a.schema.width, a.schema.height) / 2;
            for (let j = i + 1; j < active.length; j++) {
                const [idB, b] = active[j];
                if (toRemove.has(idB)) continue;
                const rB = Math.max(b.schema.width, b.schema.height) / 2;
                const dx = a.schema.x - b.schema.x;
                const dy = a.schema.y - b.schema.y;
                const combined = rA + rB;
                if (dx * dx + dy * dy <= combined * combined) {
                    if (a.schema.senderId === b.schema.senderId) {
                        // push projectiles apart
                        const overlap = combined - Math.sqrt(dx * dx + dy * dy);
                        const pushX = (dx / Math.sqrt(dx * dx + dy * dy)) * (overlap / 2);
                        const pushY = (dy / Math.sqrt(dx * dx + dy * dy)) * (overlap / 2);
                        a.schema.x += pushX;
                        a.schema.y += pushY;
                        b.schema.x -= pushX;
                        b.schema.y -= pushY;
                        continue;
                    }
                    toRemove.add(idA);
                    toRemove.add(idB);
                    break;
                }
            }
        }

        for (const id of toRemove) {
            this.removeProjectile(id);
        }
    }

    public clear() {
        for (const id of Array.from(this.runtimes.keys())) {
            this.removeProjectile(id);
        }
    }
}
