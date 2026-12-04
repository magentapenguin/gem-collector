
export enum ProjectileType {
    NORMAL = 0,
    TRACKING = 1,
    SCATTERTRACK = 2,
    SCATTER = 3,
    TRANSGENDERDEATHRAY = 4
}

export const projectiles: Record<
    ProjectileType, { staminaCost: number; name: string; hidden?: boolean; }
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
        staminaCost: 23,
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
