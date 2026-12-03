import * as v from 'valibot';

export const moveMessageSchema = v.object({
    x: v.number(),
    y: v.number(),
    stamina: v.optional(v.number()),
    recharging: v.optional(v.boolean()),
});

export const aimMessageSchema = v.object({
    aimX: v.number(),
    aimY: v.number(),
});

export const avatarMessageSchema = v.object({
    avatarId: v.string(),
});

export const switchMessageSchema = v.object({
    weaponIndex: v.number(),
});

export const fireMessageSchema = v.object({
    weaponIndex: v.number(),
    angle: v.number(),
    targetId: v.optional(v.string()),
    x: v.optional(v.number()),
    y: v.optional(v.number()),
});

export const collectMessageSchema = v.object({});

export const knockOutMessageSchema = v.object({
    attackerId: v.optional(v.string()),
});
