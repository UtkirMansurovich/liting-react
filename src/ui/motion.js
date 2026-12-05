import {useCallback, useEffect, useLayoutEffect, useRef, useState} from "react";

/*
 * Harakat (animatsiya) yordamchilari. Kutubxonasiz: IntersectionObserver + CSS transition/keyframes,
 * davomiylik va masofalar src/styles/tokens.css dagi motion tokenlaridan olinadi. Global CSS: src/styles/motion.css.
 * Qoidalar CLAUDE.md «Motion» bo'limida.
 */

/** Foydalanuvchi harakatni kamaytirishni so'ragan yoki oq-qora rejim yoqilgan — animatsiya qilinmaydi. */
export function motionDisabled() {
    if (typeof window === "undefined") return true;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return true;
    return document.documentElement.getAttribute("data-contrast") === "bw";
}

/** CSS token qiymati millisekundda (masalan, "--duration-count" → 1400). Topilmasa — fallback. */
export function tokenMs(name, fallback = 0) {
    if (typeof window === "undefined") return fallback;
    const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    if (!raw) return fallback;
    const n = Number.parseFloat(raw);
    if (Number.isNaN(n)) return fallback;
    return raw.endsWith("ms") ? n : raw.endsWith("s") ? n * 1000 : n;
}

// ---------- Bitta umumiy IntersectionObserver (har element uchun alohida observer yaratilmaydi) ----------

const REVEAL_ROOT_MARGIN = "0px 0px -8% 0px";
const MAX_STAGGER = 5;
const callbacks = new WeakMap();
let sharedObserver = null;

function getObserver() {
    if (sharedObserver || typeof IntersectionObserver === "undefined") return sharedObserver;
    sharedObserver = new IntersectionObserver((entries) => {
        // Bir vaqtda ko'ringan elementlar (masalan, to'rning bir qatori) DOM tartibida ketma-ket chiqadi
        const visible = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => (a.target.compareDocumentPosition(b.target) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
        visible.forEach((entry, i) => {
            const cb = callbacks.get(entry.target);
            sharedObserver.unobserve(entry.target);
            callbacks.delete(entry.target);
            cb?.(Math.min(i, MAX_STAGGER));
        });
    }, {rootMargin: REVEAL_ROOT_MARGIN, threshold: 0});
    return sharedObserver;
}

/** Element ekranga birinchi marta kirganda cb(staggerIndex) bir marta chaqiriladi. Qaytaradi: bekor qilish. */
export function observeOnce(el, cb) {
    const observer = getObserver();
    if (!observer) {
        cb(0);
        return () => {};
    }
    callbacks.set(el, cb);
    observer.observe(el);
    return () => {
        callbacks.delete(el);
        observer.unobserve(el);
    };
}

// ---------- Scroll'da paydo bo'lish ----------

const CLEANUP_AFTER = 1600; // reveal + eng katta stagger tugagach data-reveal olib tashlanadi

/**
 * Element ekranga kirganda yumshoq paydo bo'ladi (opacity + translateY, src/styles/motion.css).
 * Qaytaradi: ref — elementga bering. Faqat birinchi chizishda ekrandan PASTDA turgan element yashiriladi;
 * ekrandagi (yoki yuqoridagi) elementlar darhol ko'rinadi, ya'ni JS ishlamasa yoki kechiksa ham kontent
 * yo'qolmaydi. opacity: 0 matnni ekran o'quvchidan yashirmaydi; fokus element ichiga kelsa (Tab) u darhol
 * ko'rsatiladi. Reduced motion / oq-qora rejimda hech narsa yashirilmaydi.
 * Hover'da o'zi transform/transition qiladigan elementga emas, uning o'ramiga (li, div) qo'ying.
 */
export function useReveal() {
    const ref = useRef(null);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el || motionDisabled() || typeof IntersectionObserver === "undefined") return undefined;
        if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return undefined;

        let timer = null;
        let stop = () => {};
        const show = (index = 0) => {
            el.removeEventListener("focusin", onFocus);
            stop();
            el.style.setProperty("--reveal-index", String(index));
            el.setAttribute("data-reveal", "shown");
            timer = window.setTimeout(() => {
                el.removeAttribute("data-reveal");
                el.style.removeProperty("--reveal-index");
            }, CLEANUP_AFTER);
        };
        const onFocus = () => show(0);

        el.setAttribute("data-reveal", "hidden");
        el.addEventListener("focusin", onFocus);
        stop = observeOnce(el, show);

        return () => {
            el.removeEventListener("focusin", onFocus);
            stop();
            window.clearTimeout(timer);
            el.removeAttribute("data-reveal");
            el.style.removeProperty("--reveal-index");
        };
    }, []);

    return ref;
}

/** Element ekranga kirganmi (bir marta true bo'ladi). Harakat o'chiq bo'lsa yoki IO yo'q bo'lsa — darhol true. */
export function useInViewOnce(ref) {
    const [inView, setInView] = useState(() => motionDisabled() || typeof IntersectionObserver === "undefined");
    useEffect(() => {
        if (inView || !ref.current) return undefined;
        return observeOnce(ref.current, () => setInView(true));
    }, [inView, ref]);
    return inView;
}

// ---------- Yopilish animatsiyasi uchun mount'ni ushlab turish ----------

export const EXIT_MS = 200; // tokens.css --duration-exit bilan bir xil

/**
 * Modal/drawer kabi shartli render qilinadigan oynalar: open false bo'lganda element yana EXIT_MS davomida
 * DOM'da qoladi (closing: true — CSS chiqish animatsiyasini o'ynaydi), keyin olib tashlanadi.
 * Harakat o'chiq bo'lsa darhol yopiladi.
 */
export function usePresence(open, exitMs = EXIT_MS) {
    const [prevOpen, setPrevOpen] = useState(open);
    const [closing, setClosing] = useState(false);

    // Render paytida holatni moslash (React hujjatidagi «adjusting state when a prop changes»):
    // open → false bo'lgan birinchi render'dayoq closing true, element bir kadr ham yo'qolmaydi.
    if (open !== prevOpen) {
        setPrevOpen(open);
        setClosing(!open && exitMs > 0 && !motionDisabled());
    }

    useEffect(() => {
        if (!closing) return undefined;
        const id = window.setTimeout(() => setClosing(false), exitMs);
        return () => window.clearTimeout(id);
    }, [closing, exitMs]);

    return {mounted: open || closing, closing: !open && closing};
}

// ---------- Raqam sanog'i ----------

const easeOutCubic = (t) => 1 - (1 - t) ** 3;

/**
 * 0 → 1 progress, `start` true bo'lganda --duration-count davomida (requestAnimationFrame).
 * Harakat o'chiq bo'lsa yoki davomiylik 0 bo'lsa darhol 1.
 */
export function useProgress(start) {
    const [progress, setProgress] = useState(() => (motionDisabled() ? 1 : 0));

    useEffect(() => {
        if (!start || progress === 1) return undefined;
        const duration = motionDisabled() ? 0 : tokenMs("--duration-count", 1400);
        if (duration <= 0) {
            setProgress(1);
            return undefined;
        }
        let frame = 0;
        const begin = performance.now();
        const tick = (now) => {
            const t = Math.min(1, (now - begin) / duration);
            setProgress(easeOutCubic(t));
            if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
        // progress ataylab kuzatilmaydi: sanoq bir marta boshlanadi
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [start]);

    return progress;
}

let stopActiveScroll = null;
const USER_SCROLL_EVENTS = ["wheel", "touchstart", "keydown", "pointerdown"];

/**
 * Sahifani silliq aylantirish (rAF, ease-in-out). getTarget() har kadrda qayta chaqiriladi: yo'lda rasm/ma'lumot
 * yuklanib joylashuv o'zgarsa ham aniq yetadi (brauzerning smooth scroll'i bunday paytda to'xtab, manzilga yetmasdi).
 * Yangi chaqiruv oldingisini to'xtatadi; foydalanuvchi g'ildirak/sensor/klaviatura bilan aralashsa to'xtaydi.
 * motionDisabled() bo'lsa darhol o'tadi. Qaytaradi: to'xtatish funksiyasi.
 */
export function smoothScrollTo(getTarget) {
    const target = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        return Math.max(0, Math.min(max, Math.round(getTarget())));
    };
    stopActiveScroll?.();
    if (motionDisabled()) {
        window.scrollTo({top: target(), behavior: "instant"});
        return () => {};
    }
    const startY = window.scrollY;
    const duration = Math.min(900, Math.max(450, Math.abs(target() - startY) * 0.6));
    const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
    let frame = 0;
    let startTime = 0;
    const stop = () => {
        cancelAnimationFrame(frame);
        USER_SCROLL_EVENTS.forEach((type) => window.removeEventListener(type, stop));
        if (stopActiveScroll === stop) stopActiveScroll = null;
    };
    const step = (now) => {
        if (!startTime) startTime = now;
        const p = Math.min(1, (now - startTime) / duration);
        window.scrollTo({top: startY + (target() - startY) * ease(p), behavior: "instant"});
        if (p < 1) frame = requestAnimationFrame(step);
        else stop();
    };
    frame = requestAnimationFrame(step);
    // Bosishning o'zi allaqachon o'tgan — keyingi foydalanuvchi harakati animatsiyani to'xtatadi
    USER_SCROLL_EVENTS.forEach((type) => window.addEventListener(type, stop, {passive: true}));
    stopActiveScroll = stop;
    return stop;
}

/** 3D egilish va glare kabi kursor effektlari — faqat sichqonchali keng ekranda va harakat yoqilganda. */
export const richMotion = () =>
    !motionDisabled() && window.matchMedia?.("(min-width: 992px) and (hover: hover)").matches;

/**
 * Kartochkaning 3D egilishi (Departments, NewsSection): elementga --rx/--ry (-0.5…0.5) va glare joyi --gx/--gy (%),
 * egilish paytida data-tilting; bir kadrda bir marta. Qaytaradi: {onPointerMove, onPointerLeave} — elementga yoyiladi.
 */
export function useCardTilt() {
    const frame = useRef(0);
    useEffect(() => () => cancelAnimationFrame(frame.current), []);
    const onPointerMove = useCallback((e) => {
        if (e.pointerType !== "mouse" || !richMotion()) return;
        const el = e.currentTarget;
        const rect = el.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
            el.style.setProperty("--rx", (x - 0.5).toFixed(3));
            el.style.setProperty("--ry", (y - 0.5).toFixed(3));
            el.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
            el.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
            el.dataset.tilting = "";
        });
    }, []);
    const onPointerLeave = useCallback((e) => {
        cancelAnimationFrame(frame.current);
        const el = e.currentTarget;
        el.style.setProperty("--rx", "0");
        el.style.setProperty("--ry", "0");
        delete el.dataset.tilting;
    }, []);
    return {onPointerMove, onPointerLeave};
}
