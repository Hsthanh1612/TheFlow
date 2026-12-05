import { useSyncExternalStore } from 'react';

let open = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
export const startTour = (): void => { open = true; emit(); };
export const stopTour = (): void => { open = false; emit(); };
export const useTourOpen = (): boolean => useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, () => open);
