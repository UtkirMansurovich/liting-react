import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";

// Kam o'zgaradigan kutubxonalar alohida chunk'larda: sayt kodi yangilanganda foydalanuvchi ularni
// keshdan oladi (.htaccess: /static/* 1 yil). jsPDF faqat dinamik import qilinadi — o'z chunk'iga tushadi.
const VENDOR_CHUNKS = {
    react: ["react", "react-dom", "scheduler", "react-router", "react-router-dom", "history"],
    i18n: ["i18next", "react-i18next", "i18next-http-backend", "i18next-browser-languagedetector", "js-cookie"],
};

function vendorChunk(id) {
    if (!id.includes("node_modules")) return undefined;
    const path = id.split("node_modules/").pop();
    const pkg = path.startsWith("@") ? path.split("/").slice(0, 2).join("/") : path.split("/")[0];
    return Object.keys(VENDOR_CHUNKS).find((name) => VENDOR_CHUNKS[name].includes(pkg));
}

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
        // Hash'li fayllar /static/ ichida: .htaccess ularni 1 yil keshlaydi; /assets/ — public/assets
        // (rasmlar, tarjimalar) bilan band.
        assetsDir: "static",
        rollupOptions: {
            output: {
                manualChunks: vendorChunk,
            },
        },
    },
});
