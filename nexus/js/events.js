// Tiny event bus shared by the game and the UI layer.
const listeners = new Map();

export const bus = {
  on(type, fn) {
    if (!listeners.has(type)) listeners.set(type, new Set());
    listeners.get(type).add(fn);
    return () => listeners.get(type).delete(fn);
  },
  emit(type, payload) {
    const set = listeners.get(type);
    if (set) for (const fn of [...set]) fn(payload);
  },
};
