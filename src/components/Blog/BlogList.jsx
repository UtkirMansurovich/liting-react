import React, {useContext, useEffect, useMemo, useRef, useState} from "react";
import {useSearchParams} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {AppContext} from "../../context";
import {Button, Container, EmptyState, Pagination, SkeletonNewsGrid} from "../../ui";
import {IconArrowLeft} from "../../ui/icons";
import {smoothScrollTo} from "../../ui/motion";
import {monthKey, monthLabel} from "../../utills/dateParts";
import {pick, useLang} from "../../utills/lang";
import {fetchJson, useFetch} from "../../utills/useFetch";
import {useDocumentMeta} from "../../utills/useDocumentMeta";
import {useCanonicalPath} from "../../utills/useCanonicalPath";
import {blogsPath} from "../../utills/slug";
import {findMenuPath} from "../Header/menu";
import {categoryCrumbs, categoryName} from "../Article/breadcrumbs";
import {photoAt} from "../../utills/photo";
import {BlogHero} from "./BlogHero";
import {NewsCard} from "./NewsCard";
import {DealCell as Cell} from "./DealCell";
import {PAGE_SIZE, listUrl} from "./listUrl";
import styles from "./BlogList.module.css";

export {PAGE_SIZE};

/** URL'dagi ?page= (0 dan) → butun son; noto'g'ri qiymat → 0. */
export const readPage = (params) => Math.max(0, Number.parseInt(params.get("page"), 10) || 0);

const VIEW_KEY = "blogView";
// Ixcham sticky header (60px) + bir oz bo'shliq: panel va «joriy oy» shu chiziqdan hisoblanadi
const STICKY_TOP = 60;

const IconGrid = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75"
         aria-hidden="true" focusable="false"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>
);
const IconRows = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75"
         strokeLinecap="round" aria-hidden="true" focusable="false"><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><path d="M13 6h7M13 9h4M13 16h7M13 19h4"/></svg>
);
const IconUp = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M12 19V5M6 11l6-6 6 6"/></svg>
);

/** Yozuvlar oylar bo'yicha (tartib saqlanadi); sanasi yo'q yozuvlar — kalitsiz guruh. */
function groupByMonth(items) {
    const groups = [];
    items.forEach((item) => {
        const key = monthKey(item?.publishDate);
        const last = groups[groups.length - 1];
        if (last && last.key === key) last.items.push(item);
        else groups.push({key, items: [item]});
    });
    return groups;
}

/** Ko'rinish: to'r yoki ro'yxat (localStorage'da saqlanadi). */
function useViewMode() {
    const [view, setView] = useState(() => {
        try {
            return localStorage.getItem(VIEW_KEY) === "list" ? "list" : "grid";
        } catch {
            return "grid";
        }
    });
    const change = (next) => {
        setView(next);
        try {
            localStorage.setItem(VIEW_KEY, next);
        } catch { /* private rejim */ }
    };
    return [view, change];
}

/** Hozir o'qilayotgan oy: panel ostidagi chiziqdan yuqoriga o'tgan oxirgi [data-month] bo'lim. */
function useCurrentMonth(rootRef, deps) {
    const [current, setCurrent] = useState(null);
    useEffect(() => {
        const root = rootRef.current;
        if (!root) return undefined;
        let frame = 0;
        const update = () => {
            frame = 0;
            const line = STICKY_TOP + 120;
            let key = null;
            root.querySelectorAll("[data-month]").forEach((el) => {
                if (el.getBoundingClientRect().top <= line) key = el.dataset.month;
            });
            setCurrent(key);
        };
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
        update();
        window.addEventListener("scroll", onScroll, {passive: true});
        return () => {
            window.removeEventListener("scroll", onScroll);
            cancelAnimationFrame(frame);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);
    return current;
}

/**
 * Kategoriya yozuvlari ro'yxati (/blogs/:catId): 9 tadan, sahifa raqami URL'da (?page=N, 0 dan —
 * avvalgi havolalar ishlayveradi). To'q «muqova» sarlavha (BlogHero), sticky asboblar paneli (sahifa, joriy oy,
 * to'r/ro'yxat), birinchi sahifada «asosiy yangilik» (1 katta + 2 o'rtacha), qolganlari oylar bo'yicha
 * guruhlangan 3D kartochkalar; sahifa almashganda kartochkalar qayta «tarqatiladi».
 */
export default function BlogList({catId}) {
    const {t} = useTranslation();
    const lang = useLang();
    const {navParent} = useContext(AppContext);
    const [params] = useSearchParams();
    const page = readPage(params);
    const topRef = useRef(null);
    const resultsRef = useRef(null);
    const [view, setView] = useViewMode();

    const {data, loading, error, retry} = useFetch(listUrl(catId, page));
    const items = Array.isArray(data?.object) ? data.object.filter(Boolean) : [];
    const total = data?.totalElements || 0;
    const pageCount = Math.ceil(total / PAGE_SIZE);
    // Sarlavhadagi «so'nggi nashr» va rasm to'plami har doim 1-sahifadan (keshda bo'ladi)
    const first = useFetch(page > 0 ? listUrl(catId, 0) : null);
    const latestItems = page > 0
        ? (Array.isArray(first.data?.object) ? first.data.object.filter(Boolean) : [])
        : items;

    const title = categoryName({navParent, categoryId: catId, lang, fromApi: pick(items[0]?.category, "name", lang)});
    const crumbs = categoryCrumbs({navParent, categoryId: catId, lang, homeLabel: t("BlogPageCom.home"), fallbackName: title});
    // /blogs/9-novosti (eski yoki faqat id'li havola shu ko'rinishga to'g'rilanadi); ?page= saqlanadi
    const category = findMenuPath(navParent, catId).at(-1) ?? items[0]?.category;
    const basePath = category ? blogsPath(category, lang) : `/blogs/${catId}`;
    useCanonicalPath(category ? basePath : null);
    useDocumentMeta({
        title: title && page > 0 ? `${title} — ${t("Pagination.page", {n: page + 1})}` : title,
        noindex: Boolean(error) || (!loading && items.length === 0),
    });

    const hasDates = items.some((item) => monthKey(item?.publishDate));
    const featured = view === "grid" && page === 0 && items.length >= 4;
    const lead = featured ? items.slice(0, 3) : [];
    const groups = useMemo(() => {
        const rest = featured ? items.slice(3) : items;
        return hasDates ? groupByMonth(rest) : [{key: null, items: rest}];
    }, [items, featured, hasDates]);
    // Yangi ma'lumot kelganda (sahifa almashdi) kartochkalar qayta o'rnatiladi va animatsiya qayta o'ynaydi
    const dataKey = `${items[0]?.id ?? "none"}-${view}`;
    const currentMonth = useCurrentMonth(resultsRef, [dataKey]);
    // To'plam varag'i ~360px (2x — 720), xira fon uchun 480 yetadi
    const heroImages = latestItems.slice(0, 3)
        .map((item) => ({src: photoAt(item?.mainImage, 720), backdrop: photoAt(item?.mainImage, 480)}))
        .filter((x) => x.src);

    // Faqat sahifa raqami o'zgarganda (birinchi ochilishda emas) ro'yxat boshiga qaytish
    const firstRender = useRef(true);
    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        topRef.current?.scrollIntoView({behavior: reduce ? "auto" : "smooth", block: "start"});
    }, [page]);

    const prefetch = (n) => fetchJson(listUrl(catId, n)).catch(() => {});
    const toTop = () => smoothScrollTo(() => 0);

    return (
        <>
            <BlogHero crumbs={crumbs} title={title || (error ? t("Common.notFound") : "")}
                      breadcrumbLabel={t("Common.breadcrumb")} total={total} pageCount={pageCount}
                      latest={latestItems[0]?.publishDate} images={heroImages} lang={lang}/>

            <Container className={styles.body}>
                <div ref={topRef} className={styles.anchor}/>

                {items.length > 0 && (
                    <div className={styles.toolbar}>
                        <p className={styles.pageInfo}>
                            {t("BlogList.pageOf", {n: page + 1, count: Math.max(pageCount, 1)})}
                        </p>
                        {hasDates && (
                            <p className={styles.month} aria-hidden="true">
                                <span key={currentMonth ?? "lead"} className={styles.monthText}>
                                    {currentMonth ? monthLabel(currentMonth, lang) : t("BlogList.latestNews")}
                                </span>
                            </p>
                        )}
                        <div className={styles.tools}>
                            <div className={styles.toggle} role="group" aria-label={t("BlogList.view")}>
                                <span className={styles.toggleThumb} data-view={view} aria-hidden="true"/>
                                <button type="button" aria-pressed={view === "grid"} onClick={() => setView("grid")}
                                        title={t("BlogList.grid")}>
                                    <IconGrid/><span className={styles.srOnly}>{t("BlogList.grid")}</span>
                                </button>
                                <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}
                                        title={t("BlogList.list")}>
                                    <IconRows/><span className={styles.srOnly}>{t("BlogList.list")}</span>
                                </button>
                            </div>
                            <button type="button" className={styles.up} onClick={toTop} title={t("Footer.toTop")}>
                                <IconUp/><span className={styles.srOnly}>{t("Footer.toTop")}</span>
                            </button>
                        </div>
                    </div>
                )}

                {loading && items.length === 0 && <SkeletonNewsGrid count={6}/>}

                {!loading && error && (
                    <EmptyState variant="error" title={t("Common.error")}
                                action={<>
                                    <Button onClick={retry}>{t("Common.retry")}</Button>
                                    <Button to="/" variant="secondary">{t("Common.toHome")}</Button>
                                </>}/>
                )}

                {!loading && !error && items.length === 0 && (
                    <EmptyState title={t("Common.empty")}
                                action={page > 0
                                    ? <Button to={basePath} variant="secondary"><IconArrowLeft size={16}/> {t("Pagination.page", {n: 1})}</Button>
                                    : <Button to="/" variant="secondary">{t("Common.toHome")}</Button>}/>
                )}

                {items.length > 0 && (
                    <div ref={resultsRef} key={dataKey} className={styles.results} data-view={view}
                         aria-busy={loading || undefined} data-loading={loading || undefined}>
                        {lead.length > 0 && (
                            <ul className={styles.lead}>
                                {lead.map((item, i) => (
                                    <Cell key={item.id} className={i === 0 ? styles.leadMain : styles.leadSide}>
                                        <NewsCard item={item} lang={lang} variant={i === 0 ? "lead" : "medium"}
                                                  priority={i === 0 ? "high" : "eager"}/>
                                    </Cell>
                                ))}
                            </ul>
                        )}

                        {groups.map((group, gi) => group.items.length > 0 && (
                            <section key={group.key ?? `g${gi}`} className={styles.group}
                                     data-month={group.key || undefined}
                                     aria-labelledby={group.key ? `month-${group.key}` : undefined}>
                                {group.key && (
                                    <h2 id={`month-${group.key}`} className={styles.groupHead}>
                                        <span className={styles.groupLabel}>{monthLabel(group.key, lang)}</span>
                                        <span className={styles.groupCount}>{group.items.length}</span>
                                        <span className={styles.groupLine} aria-hidden="true"/>
                                    </h2>
                                )}
                                <ul className={view === "list" ? styles.rows : styles.grid}>
                                    {group.items.map((item, i) => (
                                        <Cell key={item.id}>
                                            <NewsCard item={item} lang={lang} variant={view === "list" ? "row" : "grid"}
                                                      headingAs={group.key ? "h3" : "h2"}
                                                      priority={!featured && gi === 0 && i < 3 ? (i === 0 ? "high" : "eager") : undefined}/>
                                        </Cell>
                                    ))}
                                </ul>
                            </section>
                        ))}
                    </div>
                )}

                <Pagination page={page} pageCount={pageCount} hrefFor={(n) => `${basePath}?page=${n}`}
                            onPrefetch={prefetch}/>
            </Container>
        </>
    );
}
