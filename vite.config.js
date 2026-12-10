import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";
import net from "node:net";
import {fileURLToPath} from "node:url";
import {colorMixFallback} from "./vite-plugins/colorMixFallback.mjs";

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

// Portda kimdir tinglayaptimi — IPv4 va IPv6 ikkalasi ham tekshiriladi. Vite'ning o'z tekshiruvi faqat o'zi
// bind qiladigan manzilni ko'radi: boshqa loyiha 127.0.0.1:3000 da tursa ham, Vite ::1:3000 da bemalol ishga
// tushib qolardi va localhost:3000 ikki loyiha orasida bo'linib ketardi.
function isPortBusy(port) {
    const probe = (host) => new Promise((resolve) => {
        const socket = net.connect({port, host});
        const done = (busy) => {
            socket.destroy();
            resolve(busy);
        };
        socket.setTimeout(300, () => done(false));
        socket.once("connect", () => done(true));
        socket.once("error", () => done(false));
    });
    return Promise.all([probe("127.0.0.1"), probe("::1")]).then((r) => r.some(Boolean));
}

// start, start+1, … dan birinchi bo'sh port
async function findFreePort(start) {
    for (let port = start; port < start + 50; port++) {
        if (!(await isPortBusy(port))) return port;
    }
    return start;
}

// Lokal serverlarda PHP ishlamaydi: «Tashriflar» paneli (/visitors.php) jonli saytdan olinadi, so'rov liting.uz'ga
// faqat shu dev/preview server orqali boradi. Build'ga va saytning o'ziga ta'siri yo'q.
const VISITORS_PROXY = {
    "/visitors.php": {target: "https://liting.uz", changeOrigin: true, secure: true},
};

export default defineConfig(async ({command}) => ({
    // colorMixFallback: eski brauzerlar (Windows 7/8 dagi Chrome 109, eski Safari) uchun har color-mix() oldiga
    // tokenlardan hisoblangan tayyor rang (vite-plugins/colorMixFallback.mjs)
    plugins: [react(), colorMixFallback({tokensFile: fileURLToPath(new URL("./src/styles/tokens.css", import.meta.url))})],
    // Port faqat serverlar uchun qidiriladi (build'da emas). strictPort: tanlangan port band bo'lib qolsa,
    // Vite boshqa manzilga jim o'tib ketmasin.
    server: {
        // PORT muhit o'zgaruvchisi (CRA'dagidek) boshlang'ich port; band bo'lsa 3001, 3002, …
        port: command === "serve" ? await findFreePort(Number(process.env.PORT) || 3000) : undefined,
        strictPort: true,
        proxy: VISITORS_PROXY,
    },
    preview: {
        port: command === "serve" ? await findFreePort(3000) : undefined,
        strictPort: true,
        proxy: VISITORS_PROXY,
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
}));
