import { Schema, MapSchema, type } from '@colyseus/schema';

export class Player extends Schema {
    @type('string') public sessionId: string = '';
    @type('string') public userId: string = '';
    @type('string') public avatar: string = 'bean';
    @type('string') public name: string = '';
    @type('number') public x: number = 0;
    @type('number') public y: number = 0;
    @type('number') public selectedWeapon: number = 0;
    @type('number') public score: number = 0;
    @type('number') public stamina: number = 100;
    @type('number') public aimX: number = 0;
    @type('number') public aimY: number = 0;
}

export class Collectible extends Schema {
    @type('number') public x: number = 600;
    @type('number') public y: number = 450;
    @type('string') public sprite: string = 'coin';
}

export class Projectile extends Schema {
    @type('string') public id: string = '';
    @type('string') public senderId: string = '';
    @type('number') public type: number = 0;
    @type('number') public x: number = 0;
    @type('number') public y: number = 0;
    @type('number') public angle: number = 0;
    @type('number') public width: number = 5;
    @type('number') public height: number = 5;
    @type('number') public opacity: number = 1;
}

export class MyRoomState extends Schema {
    @type('string') public mode: string = 'grab';
    @type('string') public winnerSessionId: string = '';
    @type('string') public winnerAvatar: string = '';
    @type('string') public winnerName: string = '';
    @type(Collectible) public collectible = new Collectible();
    @type({ map: Player }) players = new MapSchema<Player>();
    @type({ map: Projectile }) projectiles = new MapSchema<Projectile>();
}
