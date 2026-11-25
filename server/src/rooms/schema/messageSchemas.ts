import * as v from 'valibot';

export const moveMessageSchema = v.object({
    x: v.number(),
    y: v.number(),
});

export const switchMessageSchema = v.object({
    weaponIndex: v.number(),
});

export const fireMessageSchema = v.object({
    weaponIndex: v.number(),
});