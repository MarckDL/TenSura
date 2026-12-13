import type { StoreApi } from "zustand";

type AnyFn = (...args: never[]) => unknown;
const ORIGINAL = Symbol("original");

// Envuelve una acción de un store para avisar SOLO cuando se ejecuta de verdad (cargar partida o importar no pasan por aquí).
// Idempotente: reenvolver parte de la acción original. Devuelve la función que la restaura.
export function onAction<S extends object, K extends keyof S>(store: StoreApi<S>, key: K, after: (before: S, now: S, result: unknown, args: unknown[]) => void): () => void {
  const current = store.getState()[key] as unknown as AnyFn & { [ORIGINAL]?: AnyFn };
  const original = (current[ORIGINAL] ?? current) as AnyFn;
  const wrapped = ((...args: never[]) => {
    const before = store.getState();
    const result = original(...args);
    try { after(before, store.getState(), result, args as unknown[]); } catch { /* un aviso nunca rompe la acción */ }
    return result;
  }) as AnyFn & { [ORIGINAL]?: AnyFn };
  wrapped[ORIGINAL] = original;
  store.setState({ [key]: wrapped } as unknown as Partial<S>);
  return () => { if (store.getState()[key] === (wrapped as unknown)) store.setState({ [key]: original } as unknown as Partial<S>); };
}
