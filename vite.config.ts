import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => ({
  // Escritorio (Electron, file://) necesita rutas relativas; la web conserva "/".
  base: mode === "desktop" ? "./" : "/",
  plugins: [react()],
}));
