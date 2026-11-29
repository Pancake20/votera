import { EventEmitter } from 'node:events';

export const bus = new EventEmitter();
bus.setMaxListeners(0);

export const emitLeaderboard = (eventId, payload = {}) => {
  bus.emit('leaderboard', { eventId, at: new Date().toISOString(), ...payload });
};
