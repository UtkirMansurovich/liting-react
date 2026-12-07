import {useCallback, useEffect, useState} from "react";

/*
 * API so'rovlari (axios o'rniga oddiy fetch).
 *   - Bir vaqtda bir xil URL so'ralsa, bitta tarmoq so'rovi ulashiladi (masalan, sahifa va breadcrumbs).
 *   - Javob 5 daqiqa xotirada turadi: ortga qaytish yoki til almashtirish qayta yuklamaydi. Ko'pi bilan
 *     CACHE_LIMIT ta javob saqlanadi (ba'zi sahifalar base64 rasmlar bilan o'nlab MB).
 *   - Hamma iste'molchi bekor qilsa (sahifadan chiqildi), tugamagan so'rov ham to'xtatiladi.
 * Javob obyektlari ulashiladi — ularni o'zgartirmang (mutate qilmang).
 */

const TTL = 5 * 60 * 1000;
const CACHE_LIMIT = 20;
const cache = new Map(); // url → {promise, controller, users, done, time}

function trim() {
    if (cache.size <= CACHE_LIMIT) return;
    for (const [url, entry] of cache) {
        if (cache.size <= CACHE_LIMIT) break;
        if (entry.done) cache.delete(url);
    }
}

const abortError = () => {
    try {
        return new DOMException("Aborted", "AbortError");
    } catch {
        const error = new Error("Aborted");
        error.name = "AbortError";
        return error;
    }
};

export const isAbortError = (error) => error?.name === "AbortError";

/** GET → JSON. signal bekor qilinsa AbortError bilan rad etiladi. */
export function fetchJson(url, {signal} = {}) {
    let entry = cache.get(url);
    if (entry && entry.done && Date.now() - entry.time > TTL) {
        cache.delete(url);
        entry = null;
    }
    if (!entry) {
        // index.html JS bundle'dan oldin boshlagan so'rov ({promise, controller}) — bir marta ishlatiladi
        const early = typeof window !== "undefined" ? window.__earlyFetch?.[url] : undefined;
        if (early) delete window.__earlyFetch[url];
        const controller = early?.controller || new AbortController();
        const created = {controller, users: 0, done: false, time: Date.now()};
        created.promise = (early?.promise || fetch(url, {signal: controller.signal, headers: {Accept: "application/json"}}))
            .then((res) => {
                if (!res.ok) {
                    const error = new Error(`HTTP ${res.status}`);
                    error.status = res.status;
                    throw error;
                }
                return res.json();
            })
            .then(
                (data) => {
                    created.done = true;
                    created.time = Date.now();
                    return data;
                },
                (error) => {
                    if (cache.get(url) === created) cache.delete(url);
                    throw error;
                }
            );
        cache.set(url, created);
        trim();
        entry = created;
    }

    const current = entry;
    current.users += 1;
    return new Promise((resolve, reject) => {
        let settled = false;
        const finish = () => {
            settled = true;
            current.users -= 1;
            signal?.removeEventListener("abort", onAbort);
        };
        function onAbort() {
            if (settled) return;
            finish();
            if (!current.done && current.users === 0) {
                current.controller.abort();
                if (cache.get(url) === current) cache.delete(url);
            }
            reject(abortError());
        }
        if (signal?.aborted) {
            onAbort();
            return;
        }
        signal?.addEventListener("abort", onAbort, {once: true});
        current.promise.then(
            (value) => {
                if (settled) return;
                finish();
                resolve(value);
            },
            (error) => {
                if (settled) return;
                finish();
                reject(error);
            }
        );
    });
}

/**
 * GET so'rov holati: {data, loading, error, retry}. retry() — xatodan keyin qayta so'rash (kesh tozalanadi;
 * «Qayta urinish» tugmalari, ui/LoadError). url o'zgarsa eski so'rov bekor qilinadi
 * (tez almashtirilgan sahifada eski javob yangisining ustiga yozilmaydi). url null bo'lsa so'rov yuborilmaydi.
 * Effekt async emas — React 18 qoidasi (CLAUDE.md).
 */
export function useFetch(url) {
    const [state, setState] = useState({data: null, loading: Boolean(url), error: null, url});
    const [attempt, setAttempt] = useState(0);
    const retry = useCallback(() => {
        const entry = url && cache.get(url);
        if (entry?.done) cache.delete(url);
        setAttempt((n) => n + 1);
    }, [url]);

    useEffect(() => {
        if (!url) {
            setState({data: null, loading: false, error: null, url});
            return undefined;
        }
        const controller = new AbortController();
        setState((prev) => ({...prev, loading: true, error: null}));
        fetchJson(url, {signal: controller.signal})
            .then((data) => setState({data, loading: false, error: null, url}))
            .catch((error) => {
                if (isAbortError(error)) return;
                setState({data: null, loading: false, error, url});
            });
        return () => controller.abort();
    }, [url, attempt]);

    // Javob hali kelmagan bo'lsa (url endigina o'zgargan render), eski ma'lumot "yuklanmoqda" deb ko'rsatiladi
    const stale = state.url !== url;
    return {data: state.data, loading: state.loading || stale, error: stale ? null : state.error, retry};
}
