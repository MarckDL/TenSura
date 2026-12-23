import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SettingsScreen } from "../src/components/Game/SettingsScreen";
import { APP_VERSION, useUpdates, type TensuraBridge, type UpdateInfo } from "../src/store/useUpdates";

const info: UpdateInfo = { current: "0.3.0", latest: "0.4.0", available: true, notes: "Novedades X", downloadUrl: "https://github.com/MarckDL/TenSura/releases/download/v0.4.0/a", assetName: "a", assetSize: 2097152, publishedAt: null, releaseUrl: "https://github.com/MarckDL/TenSura/releases/tag/v0.4.0" };
const fresh = { status: "idle" as const, info: null, error: null, download: { state: "idle" as const, received: 0, total: 0, error: null } };
const install = (over: Partial<TensuraBridge> = {}) => {
  const b: TensuraBridge = {
    checkForUpdates: vi.fn(async () => ({ ok: true as const, ...info })), openExternal: vi.fn(async () => true),
    downloadUpdate: vi.fn(async () => ({ ok: true as const, path: "/d/a" })), showDownloadedUpdate: vi.fn(async () => true),
    onDownloadProgress: vi.fn(() => () => {}), ...over,
  };
  window.tensura = b;
  return b;
};
beforeEach(() => { window.localStorage.clear(); useUpdates.setState(fresh); });
afterEach(() => { cleanup(); delete window.tensura; });

describe("Ajustes > Actualizaciones", () => {
  it("web: solo versión y enlace a las releases, sin botón", () => {
    render(<SettingsScreen />);
    expect(screen.getByText(APP_VERSION)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /GitHub/ })).toHaveAttribute("href", "https://github.com/MarckDL/TenSura/releases");
    expect(screen.queryByRole("button", { name: /Buscar actualizaciones/ })).toBeNull();
  });
  it("web: check() no hace nada", async () => {
    await useUpdates.getState().check();
    expect(useUpdates.getState().status).toBe("idle");
  });
  it("escritorio: nueva versión con notas, descarga y mostrar en carpeta", async () => {
    const b = install();
    render(<SettingsScreen />);
    fireEvent.click(screen.getByRole("button", { name: "Buscar actualizaciones" }));
    expect(await screen.findByText(/Nueva versión 0.4.0/)).toBeInTheDocument();
    expect(screen.getByText("Novedades X")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Descargar" }));
    expect(await screen.findByText(/tus partidas se conservan/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mostrar en carpeta" }));
    expect(b.showDownloadedUpdate).toHaveBeenCalled();
  });
  it("escritorio: al día", async () => {
    install({ checkForUpdates: vi.fn(async () => ({ ok: true as const, ...info, latest: "0.3.0", available: false })) });
    render(<SettingsScreen />);
    fireEvent.click(screen.getByRole("button", { name: "Buscar actualizaciones" }));
    expect(await screen.findByText(/Estás al día/)).toBeInTheDocument();
  });
  it("escritorio: error con reintento", async () => {
    const check = vi.fn().mockResolvedValueOnce({ ok: false, error: "timeout" }).mockResolvedValueOnce({ ok: true, ...info });
    install({ checkForUpdates: check });
    render(<SettingsScreen />);
    fireEvent.click(screen.getByRole("button", { name: "Buscar actualizaciones" }));
    expect(await screen.findByText(/tardó demasiado/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText(/Nueva versión 0.4.0/)).toBeInTheDocument();
  });
  it("escritorio: progreso y error de descarga con reintento", async () => {
    let emit: (p: { received: number; total: number }) => void = () => {};
    let finish: (v: { ok: false; error: string }) => void = () => {};
    install({ onDownloadProgress: vi.fn((cb) => { emit = cb; return () => {}; }), downloadUpdate: vi.fn(() => new Promise((r) => { finish = r as typeof finish; })) });
    render(<SettingsScreen />);
    fireEvent.click(screen.getByRole("button", { name: "Buscar actualizaciones" }));
    fireEvent.click(await screen.findByRole("button", { name: "Descargar" }));
    await act(async () => emit({ received: 1048576, total: 2097152 }));
    expect(screen.getByText(/1\.0 MB \/ 2\.0 MB/)).toBeInTheDocument();
    await act(async () => finish({ ok: false, error: "size" }));
    expect(await screen.findByText(/incompleta/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reintentar descarga" })).toBeInTheDocument();
  });
  it("«Buscar al iniciar»: por defecto activa en escritorio, se persiste", async () => {
    install();
    useUpdates.setState({ autoCheck: true });
    render(<SettingsScreen />);
    const box = screen.getByRole("checkbox", { name: /Buscar al iniciar/ });
    expect(box).toBeChecked();
    fireEvent.click(box);
    await waitFor(() => expect(JSON.parse(window.localStorage.getItem("tensura-updates-v1")!)).toEqual({ autoCheck: false }));
  });
  it("la sección convive con Exportar JSON (copia de seguridad)", () => {
    install();
    render(<SettingsScreen />);
    expect(screen.getByRole("button", { name: /Exportar JSON/ })).toBeInTheDocument();
    expect(screen.getByText(/Exportar JSON/, { selector: "p" })).toBeInTheDocument();
  });
});
