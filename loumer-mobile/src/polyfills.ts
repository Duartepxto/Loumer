/*
 * O motor 3D (three) chama process.emitWarning ao carregar, e no telemóvel essa função não existe:
 * sem isto a app fechava logo ao abrir. Tem de ser o primeiro ficheiro a carregar (ver index.ts).
 */
const proc = (globalThis as { process?: { emitWarning?: (...a: unknown[]) => void } }).process;
if (proc && typeof proc.emitWarning !== "function") proc.emitWarning = () => {};
