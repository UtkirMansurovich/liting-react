import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
    plugins: [react()],
    server: {
        // PORT muhit o'zgaruvchisi (CRA'dagidek) ustun turadi.
        port: Number(process.env.PORT) || 3000,
    },
    preview: {
        port: 3000,
    },
    build: {
        // Deploy jarayoni o'zgarmasin: build/ papkasi hostdagi public_html ga yuklanadi.
        outDir: "build",
        // Hash'li fayllar /static/ ichida bo'lsin: public/.htaccess ularni 1 yil keshlaydi,
        // /assets/ esa template fayllari (public/assets) bilan band.
        assetsDir: "static",
        // Template skriptlari (jQuery va plaginlar) public/assets dan oddiy <script> bilan yuklanadi.
        chunkSizeWarningLimit: 2000,
    },
});
