import {stripLang} from "./utills/locale";

/*
 * Sahifa chunk'lari (React.lazy) va ularni oldindan yuklash. Har yuklovchi bitta promise'ni eslab qoladi
 * (xato bo'lsa unutadi — keyingi urinish qayta yuklaydi), shuning uchun lazy() va oldindan yuklash bir xil
 * so'rovni ulashadi.
 */
const once = (load) => {
    let promise;
    return () => {
        if (!promise) promise = load().catch((err) => {
            promise = undefined;
            throw err;
        });
        return promise;
    };
};

export const loaders = {
    home: once(() => import("./Pages/Home")),
    page: once(() => import("./Pages/Page")),
    blogs: once(() => import("./Pages/BlogPages")),
    search: once(() => import("./Pages/SearchPage")),
    quiz: once(() => import("./Pages/QuizPage")),
    notFound: once(() => import("./Pages/NotFound")),
};

/** Til prefiksisiz yo'l → yuklovchi ("/page/12-…" va "/blogs/9/1" → page, "/blogs/9" → blogs). */
export function loaderFor(path) {
    if (path === "/" || path === "") return loaders.home;
    if (/^\/page\/[^/]+\/?$/.test(path) || /^\/blogs\/[^/]+\/[^/]+\/?$/.test(path)) return loaders.page;
    if (/^\/blogs\/[^/]+\/?$/.test(path)) return loaders.blogs;
    if (/^\/search\/?$/.test(path)) return loaders.search;
    if (/^\/quiz\/?$/.test(path)) return loaders.quiz;
    return null;
}

/** Yuklanayotgan sahifa skeleti shakli (SkeletonPage variant) — loaderFor bilan bir xil qoida. */
export function skeletonVariant(path) {
    const load = loaderFor(path);
    if (load === loaders.home) return "home";
    if (load === loaders.blogs) return "list";
    if (load === loaders.page) return "article";
    return "plain";
}

const prefetch = (load) => load?.().catch(() => {});

/** Sekin yoki tejamkor internetda oldindan yuklamaymiz. */
const saveData = () => {
    const c = typeof navigator !== "undefined" ? navigator.connection : null;
    return Boolean(c && (c.saveData || /2g/.test(c.effectiveType || "")));
};

/**
 * Oldindan yuklash: (1) sahifa to'liq yuklanib, brauzer bo'sh qolganda eng ko'p ochiladigan sahifalar kodi
 * (ichki sahifa/yangilik, yangiliklar ro'yxati, bosh sahifa); (2) sayt ichidagi istalgan havola ustiga
 * kelinganda, fokus olganda yoki bosila boshlaganda — o'sha sahifa kodi. Qaytaradi: tozalash funksiyasi.
 */
export function startRoutePrefetch() {
    const onIntent = (e) => {
        const a = e.target.closest?.("a[href]");
        if (!a || a.target === "_blank") return;
        let url;
        try {
            url = new URL(a.href, window.location.href);
        } catch {
            return;
        }
        if (url.origin !== window.location.origin) return;
        prefetch(loaderFor(stripLang(url.pathname)));
    };
    const events = ["pointerover", "focusin", "touchstart"];
    events.forEach((type) => document.addEventListener(type, onIntent, {passive: true}));

    let idleId;
    let timer;
    const idle = () => {
        if (saveData()) return;
        const run = () => [loaders.page, loaders.blogs, loaders.home].forEach(prefetch);
        if (window.requestIdleCallback) idleId = window.requestIdleCallback(run, {timeout: 5000});
        else timer = setTimeout(run, 2000);
    };
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, {once: true});

    return () => {
        events.forEach((type) => document.removeEventListener(type, onIntent));
        window.removeEventListener("load", idle);
        if (idleId && window.cancelIdleCallback) window.cancelIdleCallback(idleId);
        clearTimeout(timer);
    };
}
