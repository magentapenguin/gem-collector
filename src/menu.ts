import { k } from './kaplay';
import { button } from './utils';
import { avatars } from './resources';
import { assets } from '@kaplayjs/crew';

k.scene('main_menu', () => {
    k.add([
        k.text('Gem Collector', { size: 48 }),
        k.anchor('center'),
        k.pos(k.width() / 2, 100),
    ]);
    button('Play', k.vec2(k.width() / 2, 200), () => k.go('game_grab'), {
        fontSize: 24,
    });
    button(
        'Play Battle Mode',
        k.vec2(k.width() / 2, 260),
        () => k.go('game_shoot'),
        {
            fontSize: 24,
        },
    );

    let selectedAvatar: (typeof avatars)[number] =
        (localStorage.getItem('selectedAvatar') as (typeof avatars)[number]) ??
        k.choose(avatars);
    let selectedAvatarInfo = assets[selectedAvatar as keyof typeof assets];
    let avatarSprites = [];

    for (const avatar of avatars) {
        const sprite = k.add([
            k.sprite(avatar),
            k.pos(0, 500),
            k.anchor('center'),
            k.scale(2),
            k.area(),
            k.opacity(1),
            k.z(1),
            { previousDiff: 0, avatar },
        ]);
        sprite.onUpdate(() => {
            const diff =
                avatars.indexOf(avatar) - avatars.indexOf(selectedAvatar);
            const adjustedDiff = k.lerp(sprite.previousDiff, diff, k.dt() * 10);
            sprite.z = Math.round(1 - Math.abs(adjustedDiff));
            sprite.pos.x =
                adjustedDiff * (150 - Math.abs(adjustedDiff) * 35) +
                k.width() / 2;
            sprite.opacity = 1 - Math.abs(adjustedDiff) / 4;
            sprite.scaleTo(
                Math.max(
                    0,
                    (diff === 0 ? 2.5 : 2) -
                        Math.abs(adjustedDiff * adjustedDiff * 0.25),
                ),
            );
            sprite.previousDiff = adjustedDiff;
        });
        sprite.onClick(() => {
            selectedAvatar = avatar;
            localStorage.setItem('selectedAvatar', avatar);
            selectedAvatarInfo = assets[selectedAvatar as keyof typeof assets];
        });

        const avatarInfo = sprite.add([
            k.text(`${avatar}`, {
                size: 12,
            }),
            k.pos(0, sprite.height / 2 + 5),
            k.anchor('center'),
            k.z(1),
            k.opacity(1),
        ]);

        avatarInfo.onUpdate(() => {
            avatarInfo.opacity = sprite.opacity;
        });

        avatarSprites.push(sprite);
    }

    k.add([
        k.text('Select your Avatar'),
        k.pos(k.width() / 2, 400),
        k.anchor('center'),
        k.z(2),
    ]);
});
