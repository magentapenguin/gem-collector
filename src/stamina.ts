import type * as kt from 'kaplay';

import { k } from './kaplay';

interface StaminaComp extends kt.Comp {
    stamina: number;
    /**
     * @deprecated recharging is no longer used
     */
    recharging: boolean;
    isLocal?: boolean;
    consumeStamina: (amount: number) => void;
}
export function stamina(): StaminaComp {
    return {
        id: 'stamina',
        require: ['pos'],
        stamina: 100,
        recharging: false,
        draw() {
            const { stamina } = this as StaminaComp;
            if (!Number.isFinite(stamina) || stamina >= 100) return;
            k.drawCircle({
                pos: k.vec2(-25, -25),
                radius: 10,
                color: k.BLACK,
            });
            const innerRadius = Math.round(
                (k.clamp(stamina, 0, 100) / 100) * 10,
            );
            if (innerRadius > 0) {
                k.drawCircle({
                    pos: k.vec2(-25, -25),
                    radius: innerRadius,
                    color: k.GREEN,
                });
            }
        },
        consumeStamina(amount: number) {
            this.stamina -= amount;
            if (this.stamina < 0) {
                this.stamina = 0;
            }
        },
        update() {
            if ((this as StaminaComp).isLocal === false) return;
            this.stamina += k.dt() * 10;
            this.recharging = false; // Recharging removed
            this.stamina = k.clamp(this.stamina, 0, 100);
        },
    };
}
