import { APP_VERSION, RELEASES_URL, bridge, isDesktop, useUpdates } from "../../store/useUpdates";

const mb = (n: number) => `${(n / 1048576).toFixed(1)} MB`;
const btn = "rounded-lg border border-sky-400/50 px-3 py-1.5 text-sm text-sky-200 hover:bg-sky-400/10 disabled:opacity-40";

export function UpdatesSection() {
  const { autoCheck, status, info, error, download, setAutoCheck, check, startDownload } = useUpdates();
  const desktop = isDesktop();
  const open = (url: string) => void bridge()?.openExternal(url);
  return (
    <section className="rounded-xl border border-slate-700 p-4" aria-label="Actualizaciones">
      <h3 className="font-semibold text-white">Actualizaciones</h3>
      <p className="mt-1 text-sm text-slate-400">Versión instalada: <span className="font-semibold text-slate-200">{APP_VERSION}</span></p>
      {!desktop ? (
        <a href={RELEASES_URL} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm text-sky-300 underline">Ver versiones y descargas en GitHub</a>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-200">
            <button type="button" onClick={() => void check()} disabled={status === "checking"} className={btn}>{status === "error" ? "Reintentar" : "Buscar actualizaciones"}</button>
            <label className="flex items-center gap-2"><input type="checkbox" checked={autoCheck} onChange={(e) => setAutoCheck(e.target.checked)} /> Buscar al iniciar</label>
          </div>
          <div role="status" aria-live="polite" className="mt-3 text-sm text-slate-200">
            {status === "checking" && <p>Comprobando…</p>}
            {status === "uptodate" && <p>Estás al día (versión {info?.current}).</p>}
            {status === "error" && <p className="text-rose-300">{error}</p>}
            {status === "available" && info && (
              <div className="space-y-2">
                <p className="font-semibold text-amber-200">Nueva versión {info.latest} disponible (tienes la {info.current}).</p>
                {info.notes && <pre className="max-h-40 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-950/70 p-2 text-xs text-slate-300">{info.notes}</pre>}
                <div className="flex flex-wrap items-center gap-3">
                  {info.downloadUrl && download.state !== "done" && <button type="button" onClick={() => void startDownload()} disabled={download.state === "downloading"} className={btn}>{download.state === "error" ? "Reintentar descarga" : "Descargar"}</button>}
                  {download.state === "done" && <button type="button" onClick={() => void bridge()?.showDownloadedUpdate()} className={btn}>Mostrar en carpeta</button>}
                  <button type="button" onClick={() => open(info.releaseUrl)} className="text-sky-300 underline">Ver en GitHub</button>
                </div>
                {!info.downloadUrl && <p className="text-slate-400">No hay archivo para tu sistema en esta versión; usa «Ver en GitHub».</p>}
                {download.state === "downloading" && (
                  <p><progress value={download.received} max={download.total || undefined} aria-label="Progreso de la descarga" className="mr-2 align-middle" /> {mb(download.received)}{download.total ? ` / ${mb(download.total)}` : ""}</p>
                )}
                {download.state === "done" && <p className="text-emerald-300">Descargada en tu carpeta de Descargas. Cierra el juego y abre el archivo nuevo: tus partidas se conservan.</p>}
                {download.state === "error" && <p className="text-rose-300">{download.error}</p>}
              </div>
            )}
          </div>
          <p className="mt-3 text-xs text-slate-500">Consejo: antes de actualizar, usa «Exportar JSON» en Guardado (arriba) como copia de seguridad. La app no instala ni ejecuta nada por sí sola.</p>
        </>
      )}
    </section>
  );
}
