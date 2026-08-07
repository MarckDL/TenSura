import { useRef } from "react";
import { usePersistenceStore } from "../../store/usePersistenceStore";

const formatDate = (timestamp: number | null): string => timestamp ? new Date(timestamp).toLocaleString() : "Sin guardado";

export function PersistencePanel() {
  const fileInput = useRef<HTMLInputElement>(null);
  const status = usePersistenceStore((state) => state.status);
  const lastSavedAt = usePersistenceStore((state) => state.lastSavedAt);
  const message = usePersistenceStore((state) => state.message);
  const saveNow = usePersistenceStore((state) => state.saveNow);
  const loadSave = usePersistenceStore((state) => state.loadSave);
  const exportSave = usePersistenceStore((state) => state.exportSave);
  const importSave = usePersistenceStore((state) => state.importSave);

  const handleExport = () => {
    const blob = new Blob([exportSave()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "tensura-save.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    importSave(await file.text());
    event.target.value = "";
  };

  return (
    <section className="mx-auto mb-5 max-w-6xl rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Persistencia</p>
          <p className="mt-1 text-sm text-slate-300">Guardado automático activo · Último guardado: {formatDate(lastSavedAt)}</p>
          <p className="mt-1 text-xs text-slate-500">El combate activo no se guarda; al cargar vuelve a estado idle.</p>
          {message && <p className={`mt-1 text-xs ${status === "error" ? "text-rose-300" : "text-emerald-300"}`}>{message}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={saveNow} className="rounded-lg bg-sky-400 px-3 py-2 text-xs font-bold text-slate-950">Guardar ahora</button>
          <button type="button" onClick={loadSave} className="rounded-lg border border-slate-600 px-3 py-2 text-xs font-semibold text-slate-200">Cargar partida</button>
          <button type="button" onClick={handleExport} className="rounded-lg border border-slate-600 px-3 py-2 text-xs font-semibold text-slate-200">Exportar JSON</button>
          <button type="button" onClick={() => fileInput.current?.click()} className="rounded-lg border border-slate-600 px-3 py-2 text-xs font-semibold text-slate-200">Importar JSON</button>
          <input ref={fileInput} type="file" accept="application/json,.json" onChange={handleImport} className="hidden" />
        </div>
      </div>
    </section>
  );
}
