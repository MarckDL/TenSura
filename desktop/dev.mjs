// Vite dev server + Electron apuntando a él; al cerrar la ventana se detiene Vite.
import { spawn } from "node:child_process";
import { createServer } from "vite";

const server = await createServer({ server: { port: 5173, strictPort: true } });
await server.listen();
const bin = (await import("electron")).default;
const app = spawn(bin, ["."], { stdio: "inherit", env: { ...process.env, DESKTOP_DEV_URL: "http://localhost:5173" } });
app.on("exit", async () => { await server.close(); process.exit(0); });
