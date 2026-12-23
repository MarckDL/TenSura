import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";

const { version } = JSON.parse(readFileSync("./package.json", "utf8"));

export default defineConfig(({ mode }) => ({
  // Escritorio (Electron, file://) necesita rutas relativas; la web conserva "/".
  base: mode === "desktop" ? "./" : "/",
  plugins: [react()],
  // cargo escribe miles de archivos en src-tauri/target.
  server: { watch: { ignored: ["**/src-tauri/**"] } },
  define: { __APP_VERSION__: JSON.stringify(version) },
}));
