import type { Api } from '../types';
import { http } from './http';

export const DEMO = !!import.meta.env.VITE_DEMO;
export const api: Api = DEMO ? (await import('./demo')).demo : http;
export { SessionError } from './http';
