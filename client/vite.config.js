import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Backend for local dev. Defaults to the hosted Render API; set
// API_PROXY_TARGET=http://localhost:3000 to use a local server.js instead.
const API_TARGET =
    process.env.API_PROXY_TARGET || "https://spellchecker-pro.onrender.com";
const proxyOptions = { target: API_TARGET, changeOrigin: true };

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],

    server: {
        port: 5173,

        // Proxy API calls to the Express backend (see API_TARGET).
        proxy: {
            "/scan": proxyOptions,
            "/scan-pdf-text": proxyOptions,
            "/dictionary": proxyOptions
        }
    },

    build: {
        outDir: "dist"
    }
});
