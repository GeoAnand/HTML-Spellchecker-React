import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],

    server: {
        port: 5173,

        // Proxy API calls to the existing Express backend
        // (server.js) so fetch("/scan") etc. keep working
        // exactly like they did in the original static site.
        proxy: {
            "/scan": "http://localhost:3000",
            "/scan-pdf-text": "http://localhost:3000",
            "/dictionary": "http://localhost:3000"
        }
    },

    build: {
        outDir: "dist"
    }
});
