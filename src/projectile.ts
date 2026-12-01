import type * as kt from 'kaplay';
import { k } from './kaplay';
import type { Projectile } from '../server/src/rooms/schema/MyRoomState';

export enum ProjectileType {
    NORMAL = 0,
    TRACKING = 1,
    SCATTERTRACK = 2,
    SCATTER = 3,
    TRANSGENDERDEATHRAY = 4,
}

export const projectiles: Record<
    ProjectileType,
    { staminaCost: number; name: string; hidden?: boolean }
> = {
    [ProjectileType.NORMAL]: {
        staminaCost: 10,
        name: 'Standard',
    },
    [ProjectileType.TRACKING]: {
        staminaCost: 70,
        name: 'Tracking',
    },
    [ProjectileType.SCATTERTRACK]: {
        staminaCost: 50,
        name: 'Scatter Tracking',
    },
    [ProjectileType.SCATTER]: {
        staminaCost: 12,
        name: 'Scatter',
    },
    [ProjectileType.TRANSGENDERDEATHRAY]: {
        hidden: true,
        staminaCost: 0,
        name: 'Transgender Deathray',
    },
};

export function createProjectileVisual(proj: Projectile): kt.GameObj {
    const type = proj.type as ProjectileType;

    if (type === ProjectileType.TRANSGENDERDEATHRAY) {
        const obj = k.add([
            k.pos(proj.x, proj.y),
            k.rect(proj.width, proj.height),
            k.color(k.rgb(0, 225, 255)),
            k.rotate(proj.angle),
            k.anchor('right'),
            k.opacity(proj.opacity),
            'projectile',
        ]);
        obj.onDraw(() => {
            k.drawRect({
                width: obj.width,
                height: (obj.height / 5) * 3,
                anchor: 'right',
                color: k.rgb(255, 0, 255),
                opacity: obj.opacity,
            });
            k.drawRect({
                width: obj.width,
                height: obj.height / 5,
                anchor: 'right',
                color: k.rgb(255, 255, 255),
                opacity: obj.opacity,
            });
        });
        obj.onUpdate(() => {
            obj.pos = k.vec2(proj.x, proj.y);
            obj.angle = proj.angle;
            obj.opacity = proj.opacity;
        });
        return obj;
    }

    const obj = k.add([
        k.pos(proj.x, proj.y),
        k.rect(proj.width, proj.height),
        k.color(k.WHITE),
        k.rotate(proj.angle),
        k.anchor('center'),
        k.opacity(proj.opacity),
        'projectile',
    ]);
    obj.onUpdate(() => {
        const targetPos = k.vec2(proj.x, proj.y);
        if (obj.pos.dist(targetPos) > 150) {
            obj.pos = targetPos;
        } else {
            obj.pos = obj.pos.lerp(targetPos, Math.min(1, k.dt() * 30));
        }
        obj.angle = proj.angle;
        obj.opacity = proj.opacity;
    });
    return obj;
}
