import { Room, Client, CloseCode } from 'colyseus';
import { MyRoomState, Player } from './schema/MyRoomState.js';
import { moveMessageSchema, switchMessageSchema, fireMessageSchema } from './schema/messageSchemas.js';
import * as v from 'valibot';


const avatars = [
    'glady',
    'dino',
    'bean',
    'bag',
    'btfly',
    'bobo',
    'ghostiny',
    'ghosty',
    'mark',
];

export class MyRoom extends Room<{ state: MyRoomState }> {
    maxClients = 4;
    state = new MyRoomState();

    messages = {
        move: (client: Client, message: any) => {
            const player = this.state.players.get(client.sessionId);
            if (!player) return;
            const parsed = v.parse(moveMessageSchema, message);
            player.x = parsed.x;
            player.y = parsed.y;
        },
        switch: (client: Client, message: any) => {
            const player = this.state.players.get(client.sessionId);
            if (!player) return;
            const parsed = v.parse(switchMessageSchema, message);
            player.selectedWeapon = parsed.weaponIndex;
        },
        fire: (client: Client, message: any) => {
            const player = this.state.players.get(client.sessionId);
            if (!player) return;
            const parsed = v.parse(fireMessageSchema, message);
            player.selectedWeapon = parsed.weaponIndex;
        }
    };

    onJoin(client: Client, options: any) {
        console.log(client.sessionId, 'joined!');

        const player = new Player();
        player.x = Math.floor(Math.random() * 400);
        player.y = Math.floor(Math.random() * 400);
        player.sessionId = client.sessionId;
        player.selectedWeapon = 0;
        // get a random avatar for the player
        player.avatar = avatars[Math.floor(Math.random() * avatars.length)];

        this.state.players.set(client.sessionId, player);
    }

    onLeave(client: Client, code: CloseCode) {
        /**
         * Called when a client leaves the room.
         */
        this.state.players.delete(client.sessionId);
        console.log(client.sessionId, 'left!', code);
    }

    onDispose() {
        /**
         * Called when the room is disposed.
         */
        console.log('room', this.roomId, 'disposing...');
    }
}
