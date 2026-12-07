import React, {useEffect, useId, useLayoutEffect, useMemo, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {Link, useNavigate} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {BASE_URL, BASE_URL_PHOTO} from "../../utills/constant";
import {formatDate, isoDate, pick} from "../../utills/lang";
import {postPath} from "../../utills/slug";
import {useFetch} from "../../utills/useFetch";
import {usePresence} from "../../ui/motion";
import {menuHref, menuLabel} from "./menu";
import {MenuIcon} from "./menuIcons";
import {IconClose, IconSearch} from "./icons";
import styles from "./SearchPalette.module.css";

const RESULT_LIMIT = 5;
const SECTION_LIMIT = 5;
const DEBOUNCE_MS = 300;
const RECENT_KEY = "searchRecent";
const RECENT_LIMIT = 5;
const CERTIFICATE_PAGE_ID = 74;
const FOCUSABLE = 'a[href]:not([tabindex="-1"]), button:not([disabled]), input:not([disabled])';
const LANGS = ["ru", "en", "uz", "oz"];

export const searchHref = (keyword) => `/search?page=0&keyword=${encodeURIComponent(keyword)}`;

// Taqqoslash uchun: kichik harf, apostrof/tutuq belgilari olib tashlanadi (oʻ, o', o’, Öʼ — bir xil)
const normalize = (s) => (s || "").toLocaleLowerCase().replace(/[ʼʻ'’‘`´]/g, "").replace(/\s+/g, " ").trim();

function readRecent() {
    try {
        const list = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
        return Array.isArray(list) ? list.filter((s) => typeof s === "string").slice(0, RECENT_LIMIT) : [];
    } catch {
        return [];
    }
}

function writeRecent(list) {
    try {
        if (list.length) localStorage.setItem(RECENT_KEY, JSON.stringify(list));
        else localStorage.removeItem(RECENT_KEY);
    } catch {
        /* localStorage yopiq (maxfiy rejim) — so'nggi qidiruvlar saqlanmaydi */
    }
}

/** Menyu daraxti → havolasi bor bandlar ro'yxati (yo'li bilan): bo'limlar bo'yicha darhol qidirish uchun. */
function flattenMenu(nodes, lang, trail = []) {
    return nodes.flatMap((node) => {
        const label = menuLabel(node, lang);
        const href = menuHref(node, lang);
        const own = href ? [{
            node, href, label, trail,
            // Har to'rt tildagi nom bo'yicha topiladi, ko'rsatiladi — joriy tilda
            haystack: LANGS.map((l) => normalize(menuLabel(node, l))),
        }] : [];
        return [...own, ...flattenMenu(node.children || [], lang, [...trail, label])];
    });
}

function matchSections(entries, query) {
    const q = normalize(query);
    if (!q) return [];
    return entries
        .map((entry) => {
            let best = Infinity;
            for (const text of entry.haystack) {
                const i = text.indexOf(q);
                if (i === -1) continue;
                // So'z boshidan mos kelishi yuqoriroq turadi
                const score = i === 0 ? 0 : /[\s«"(-]/.test(text[i - 1]) ? 1 : 2;
                best = Math.min(best, score);
            }
            return {entry, best};
        })
        .filter((m) => m.best !== Infinity)
        .sort((a, b) => a.best - b.best || a.entry.label.length - b.entry.label.length)
        .slice(0, SECTION_LIMIT)
        .map((m) => m.entry);
}

/** Matndagi so'rovni <mark> bilan ajratadi (apostrofsiz taqqoslash shart emas — oddiy, registrsiz). */
function Highlight({text, query}) {
    const q = query.trim();
    if (!q) return text;
    const lower = text.toLocaleLowerCase();
    const needle = q.toLocaleLowerCase();
    const parts = [];
    let from = 0;
    let i = lower.indexOf(needle);
    while (i !== -1 && parts.length < 20) {
        if (i > from) parts.push(text.slice(from, i));
        parts.push(<mark key={i} className={styles.mark}>{text.slice(i, i + needle.length)}</mark>);
        from = i + needle.length;
        i = lower.indexOf(needle, from);
    }
    if (from < text.length) parts.push(text.slice(from));
    return parts;
}

function useDebounced(value, ms) {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const id = window.setTimeout(() => setDebounced(value), ms);
        return () => window.clearTimeout(id);
    }, [value, ms]);
    return debounced;
}

const IconEnter = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M20 5v7a3 3 0 0 1-3 3H5"/><path d="m9 11-4 4 4 4"/>
    </svg>
);

const IconHistory = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>
    </svg>
);

const IconArrow = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M5 12h14M13 6l6 6-6 6"/>
    </svg>
);

/** Ctrl K / ⌘K — tugma va oynadagi yorliq uchun. */
export const shortcutLabel = () =>
    (typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "⌘K" : "Ctrl K");

/**
 * Qidiruv oynasi (spotlight / command palette). document.body'ga portal qilinadi (.all-contrast filtri
 * ichida position: fixed buzilmasin). Sahifa siljimaydi.
 *   bo'sh holat — so'nggi qidiruvlar (localStorage) va tez havolalar;
 *   yozilganda — «Bo'limlar» (menyu daraxtidan, so'rovsiz, 4 tildagi nom bo'yicha) va «Materiallar»
 *   (/api/blog/search, 300ms debounce, 5 ta) + «Barcha natijalar» → /search sahifasi.
 * ARIA combobox + listbox (aria-activedescendant): fokus doim input'da, ↑/↓ Home/End faol bandni
 * almashtiradi (suzuvchi fon), Enter ochadi (faol band bo'lmasa — /search), Escape yopadi, Tab oyna ichida.
 */
export function SearchPalette({open, onClose, items, lang}) {
    const {t} = useTranslation();
    const navigate = useNavigate();
    const {mounted, closing} = usePresence(open);
    const baseId = useId();
    const listId = `${baseId}-list`;
    const panelRef = useRef(null);
    const inputRef = useRef(null);
    const listRef = useRef(null);
    const highlightRef = useRef(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    const [query, setQuery] = useState("");
    const [active, setActive] = useState(-1);
    const [recent, setRecent] = useState(readRecent);
    const trimmed = query.trim();
    const debounced = useDebounced(trimmed, DEBOUNCE_MS);

    // Har ochilishda toza holat
    useEffect(() => {
        if (!open) return;
        setQuery("");
        setActive(-1);
        setRecent(readRecent());
    }, [open]);

    // Scroll qulfi, Escape, Tab oyna ichida; yopilganda fokus ochgan elementga qaytadi
    useEffect(() => {
        if (!open) return undefined;
        const html = document.documentElement;
        const body = document.body;
        const previous = [html.style.overflow, body.style.overflow];
        html.style.overflow = "hidden";
        body.style.overflow = "hidden";
        const returnTo = document.activeElement;
        inputRef.current?.focus();

        const onKeyDown = (e) => {
            if (e.key === "Escape") {
                e.preventDefault();
                onCloseRef.current();
                return;
            }
            if (e.key !== "Tab" || !panelRef.current) return;
            const focusable = [...panelRef.current.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (e.shiftKey && (document.activeElement === first || !panelRef.current.contains(document.activeElement))) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        };
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            html.style.overflow = previous[0];
            body.style.overflow = previous[1];
            if (returnTo instanceof HTMLElement && document.contains(returnTo)) returnTo.focus({preventScroll: true});
        };
    }, [open]);

    const entries = useMemo(() => flattenMenu(items || [], lang), [items, lang]);
    const sections = useMemo(() => matchSections(entries, trimmed), [entries, trimmed]);

    const quickLinks = useMemo(() => {
        const top = entries.filter((e) => e.trail.length === 0);
        const certificate = entries.find((e) => e.node.id === CERTIFICATE_PAGE_ID);
        return [...top, ...(certificate && !top.includes(certificate) ? [certificate] : [])].slice(0, 6);
    }, [entries]);

    const url = open && debounced
        ? `${BASE_URL}/api/blog/search?page=0&pageSize=${RESULT_LIMIT}&keyword=${encodeURIComponent(debounced)}`
        : null;
    const {data, loading, error} = useFetch(url);
    // Eskirgan javob (so'rov allaqachon o'zgargan) ko'rsatilmaydi
    const fresh = debounced === trimmed;
    const materials = fresh && Array.isArray(data?.object) ? data.object.filter(Boolean) : [];
    const total = fresh ? data?.totalElements || 0 : 0;
    const pending = !!trimmed && (!fresh || loading);

    const remember = (keyword) => {
        const k = keyword.trim();
        if (!k) return;
        const next = [k, ...readRecent().filter((r) => r.toLocaleLowerCase() !== k.toLocaleLowerCase())].slice(0, RECENT_LIMIT);
        writeRecent(next);
        setRecent(next);
    };

    const clearRecent = () => {
        writeRecent([]);
        setRecent([]);
        setActive(-1);
        inputRef.current?.focus();
    };

    const runSearch = (keyword) => {
        const k = keyword.trim();
        if (!k) return;
        remember(k);
        navigate(searchHref(k));
        onClose();
    };

    // Barcha bandlar bitta tekis ro'yxatda (klaviatura uchun); guruhlar faqat ko'rinish
    const groups = [];
    if (!trimmed) {
        if (recent.length) {
            groups.push({
                key: "recent", label: t("Search.recent"), action: true,
                options: recent.map((r) => ({key: `r-${r}`, kind: "recent", keyword: r, href: searchHref(r)})),
            });
        }
        if (quickLinks.length) {
            groups.push({
                key: "quick", label: t("Search.quickLinks"),
                options: quickLinks.map((e) => ({key: `q-${e.href}`, kind: "section", entry: e, href: e.href})),
            });
        }
    } else {
        if (sections.length) {
            groups.push({
                key: "sections", label: t("Search.sections"),
                options: sections.map((e) => ({key: `s-${e.href}`, kind: "section", entry: e, href: e.href})),
            });
        }
        if (pending && !materials.length) {
            groups.push({key: "loading", label: t("Search.materials"), content: "loading", options: []});
        } else if (materials.length) {
            groups.push({
                key: "materials", label: t("Search.materials"),
                options: materials.map((item) => ({
                    key: `m-${item.id}`, kind: "material", item, href: postPath(item, lang),
                })),
            });
        }
        if (!pending && !materials.length && !sections.length) {
            groups.push({key: "empty", label: null, content: error ? "error" : "empty", options: []});
        }
        groups.push({
            key: "all", label: null,
            options: [{key: "all", kind: "all", href: searchHref(trimmed)}],
        });
    }
    const options = groups.flatMap((g) => g.options);
    const optionId = (i) => `${baseId}-opt-${i}`;
    const activeIndex = active < options.length ? active : -1;

    // So'rov o'zgarsa faol band tushiriladi: Enter — to'liq qidiruv
    useEffect(() => setActive(-1), [trimmed]);

    // Suzuvchi fon: faol bandga translateY bilan siljiydi (birinchi joylashuv animatsiyasiz)
    useLayoutEffect(() => {
        const el = highlightRef.current;
        if (!el) return;
        const option = activeIndex >= 0 ? listRef.current?.querySelector(`#${CSS.escape(optionId(activeIndex))}`) : null;
        if (!option) {
            delete el.dataset.visible;
            delete el.dataset.ready;
            return;
        }
        el.style.setProperty("--y", `${option.offsetTop}px`);
        el.style.setProperty("--h", `${option.offsetHeight}px`);
        if (!el.dataset.visible) {
            el.dataset.visible = "";
            requestAnimationFrame(() => {
                if (el.dataset.visible !== undefined) el.dataset.ready = "";
            });
        }
        option.scrollIntoView({block: "nearest"});
    });

    const choose = (option) => {
        if (option.kind === "recent") {
            remember(option.keyword);
            navigate(option.href);
        } else {
            if (option.kind !== "section") remember(trimmed);
            navigate(option.href);
        }
        onClose();
    };

    const onInputKeyDown = (e) => {
        const n = options.length;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            if (!n) return;
            const step = e.key === "ArrowDown" ? 1 : -1;
            setActive((i) => (i < 0 ? (step > 0 ? 0 : n - 1) : (i + step + n) % n));
        } else if ((e.key === "Home" || e.key === "End") && activeIndex >= 0 && n) {
            e.preventDefault();
            setActive(e.key === "Home" ? 0 : n - 1);
        } else if (e.key === "Enter") {
            e.preventDefault();
            if (activeIndex >= 0) choose(options[activeIndex]);
            else runSearch(query);
        }
    };

    // Ekran o'quvchiga natijalar soni (yozish to'xtagach)
    const status = !trimmed ? "" : pending ? t("Search.loading")
        : t("Search.status", {count: sections.length + materials.length});

    if (!mounted) return null;

    let index = -1;
    const renderOption = (option) => {
        index += 1;
        const i = index;
        const common = {
            id: optionId(i),
            role: "option",
            "aria-selected": i === activeIndex,
            tabIndex: -1,
            className: styles.option,
            to: option.href,
            onMouseMove: () => i !== activeIndex && setActive(i),
            onClick: (e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                choose(option);
            },
        };

        if (option.kind === "recent") {
            return (
                <Link key={option.key} {...common}>
                    <span className={styles.icon}><IconHistory/></span>
                    <span className={styles.text}><span className={styles.title}>{option.keyword}</span></span>
                    <span className={styles.enter}><IconEnter/></span>
                </Link>
            );
        }
        if (option.kind === "section") {
            const {entry} = option;
            return (
                <Link key={option.key} {...common}>
                    <span className={styles.icon}><MenuIcon node={entry.node} size={18}/></span>
                    <span className={styles.text}>
                        <span className={styles.title}><Highlight text={entry.label} query={trimmed}/></span>
                        {entry.trail.length > 0 && <span className={styles.meta}>{entry.trail.join(" › ")}</span>}
                    </span>
                    <span className={styles.enter}><IconEnter/></span>
                </Link>
            );
        }
        if (option.kind === "material") {
            const {item} = option;
            const image = item?.mainImage?.hashId ? BASE_URL_PHOTO + item.mainImage.hashId : null;
            const date = formatDate(item?.publishDate, lang);
            const category = pick(item?.category, "name", lang);
            return (
                <Link key={option.key} {...common}>
                    <span className={styles.thumb}>
                        {image && <img src={image} alt="" width="48" height="48" loading="lazy" decoding="async"/>}
                    </span>
                    <span className={styles.text}>
                        <span className={`${styles.title} ${styles.clamp}`}>
                            <Highlight text={pick(item, "title", lang)} query={trimmed}/>
                        </span>
                        {(date || category) && (
                            <span className={styles.meta}>
                                {date && <time dateTime={isoDate(item.publishDate)}>{date}</time>}
                                {date && category && <span aria-hidden="true"> · </span>}
                                {category}
                            </span>
                        )}
                    </span>
                    <span className={styles.enter}><IconEnter/></span>
                </Link>
            );
        }
        // «Barcha natijalar» / «… bo'yicha qidirish»
        return (
            <Link key={option.key} {...common} className={`${styles.option} ${styles.allOption}`}>
                <span className={styles.icon}><IconSearch size={18}/></span>
                <span className={styles.text}>
                    <span className={styles.title}>
                        {total > 0 ? t("Search.allResults", {count: total}) : t("Search.searchFor", {keyword: trimmed, interpolation: {escapeValue: false}})}
                    </span>
                </span>
                <span className={styles.enter}><IconArrow/></span>
            </Link>
        );
    };

    return createPortal(
        <div className={`${styles.overlay} ${closing ? styles.closing : ""}`} aria-hidden={closing || undefined}
             onMouseDown={(e) => !closing && e.target === e.currentTarget && onClose()}>
            <div ref={panelRef} className={styles.panel} role="dialog" aria-modal="true" aria-label={t("Search.search")}>
                <div className={styles.field}>
                    <span className={styles.fieldIcon} data-loading={pending || undefined} aria-hidden="true">
                        <IconSearch size={20}/>
                    </span>
                    <input ref={inputRef} className={styles.input} type="text" value={query}
                           role="combobox" aria-expanded={options.length > 0} aria-controls={listId}
                           aria-autocomplete="list" aria-label={t("Search.search")}
                           aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
                           placeholder={t("Search.placeholder")} autoComplete="off" spellCheck={false}
                           enterKeyHint="search" onChange={(e) => setQuery(e.target.value)} onKeyDown={onInputKeyDown}/>
                    {query && (
                        <button type="button" className={styles.clear} aria-label={t("Search.clearQuery")}
                                onClick={() => {
                                    setQuery("");
                                    inputRef.current?.focus();
                                }}>
                            <IconClose size={16}/>
                        </button>
                    )}
                    <button type="button" className={styles.esc} onClick={onClose} aria-label={t("Header.closeSearch")}>
                        <kbd className={styles.kbdEsc}>Esc</kbd>
                        <span className={styles.closeIcon}><IconClose size={20}/></span>
                    </button>
                </div>

                <div className={styles.body}>
                    <div ref={listRef} id={listId} role="listbox" aria-label={t("Search.search")} className={styles.list}>
                        <span ref={highlightRef} className={styles.highlight} aria-hidden="true"/>
                        {groups.map((group) => (
                            <div key={group.key} role="group" aria-labelledby={group.label ? `${baseId}-${group.key}` : undefined}
                                 className={styles.group}>
                                {group.label && (
                                    <div className={styles.groupHead}>
                                        <span id={`${baseId}-${group.key}`} className={styles.groupLabel}>{group.label}</span>
                                        {group.action && (
                                            <button type="button" className={styles.groupAction} onClick={clearRecent}>
                                                {t("Search.clearRecent")}
                                            </button>
                                        )}
                                    </div>
                                )}
                                {group.content === "loading" && (
                                    <div className={styles.skeleton} aria-hidden="true">
                                        {[0, 1, 2].map((k) => (
                                            <span key={k} className={styles.skeletonRow}>
                                                <span className={styles.skeletonThumb}/>
                                                <span className={styles.skeletonLines}><span/><span/></span>
                                            </span>
                                        ))}
                                    </div>
                                )}
                                {group.content === "empty" && (
                                    <div className={styles.empty}>
                                        <span className={styles.emptyIcon} aria-hidden="true"><IconSearch size={22}/></span>
                                        <p className={styles.emptyTitle}>{t("Search.noResultsFound")}</p>
                                        <p className={styles.emptyText}>{t("Search.tryOther")}</p>
                                    </div>
                                )}
                                {group.content === "error" && <p className={styles.emptyText}>{t("Common.error")}</p>}
                                {group.options.map(renderOption)}
                            </div>
                        ))}
                    </div>

                </div>

                <div className={styles.footer} aria-hidden="true">
                    <span><kbd>↑</kbd><kbd>↓</kbd> {t("Search.hintNavigate")}</span>
                    <span><kbd>Enter</kbd> {t("Search.hintOpen")}</span>
                    <span><kbd>Esc</kbd> {t("Search.hintClose")}</span>
                    <span className={styles.footerEnd}><kbd>{shortcutLabel()}</kbd></span>
                </div>

                <div className={styles.srOnly} role="status" aria-live="polite">{status}</div>
            </div>
        </div>,
        document.body
    );
}
