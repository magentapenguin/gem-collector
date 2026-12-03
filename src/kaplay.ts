import { crew } from '@kaplayjs/crew';
import kaplay from 'kaplay';

export const k = kaplay({
    plugins: [crew],
    font: 'happy',
    width: 4 * 300,
    height: 3 * 300,
    letterbox: true,
    pixelDensity: 2,
    background: '#422c59',
    buttons: {
        up: {
            keyboard: 'w',
        },
        down: {
            keyboard: 's',
        },
        left: {
            keyboard: 'a',
        },
        right: {
            keyboard: 'd',
        },
        fire: {
            keyboard: 'space',
            mouse: 'left',
        },
        dash: {
            keyboard: 'shift',
        },
        switch: {
            keyboard: 'e',
        },
    },
});

k.loadCrew('font', 'happy');
