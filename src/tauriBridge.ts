// En Tauri reproduce el puente window.tensura de desktop/preload.cjs; en Electron y web no hace nada.
import { Channel, invoke, isTauri } from "@tauri-apps/api/core";
import type { TensuraBridge } from "./store/useUpdates";

if (isTauri()) {
  type Progress = Parameters<Parameters<TensuraBridge["onDownloadProgress"]>[0]>[0];
  let listener: ((p: Progress) => void) | null = null;
  window.tensura = {
    checkForUpdates: () => invoke("check_for_updates"),
    openExternal: (url) => invoke("open_external", { url: String(url) }),
    downloadUpdate: () => {
      const onProgress = new Channel<Progress>();
      onProgress.onmessage = (p) => listener?.(p);
      return invoke("download_update", { onProgress });
    },
    showDownloadedUpdate: () => invoke("show_downloaded_update"),
    onDownloadProgress: (cb) => {
      listener = cb;
      return () => { if (listener === cb) listener = null; };
    },
  };
}
