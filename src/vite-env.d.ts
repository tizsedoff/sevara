/// <reference types="vite/client" />
declare module '*/shared/servicio.js' { export const crearServicio: (db: any, o?: any) => any; export class DatoInvalido extends Error { status: number } }
