import React, {useContext, useEffect, useRef} from "react";
import {useSearchParams} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {AppContext} from "../../context";
import {Button, Container, EmptyState, Grid, PageHeader, Pagination, Reveal, SkeletonGrid} from "../../ui";
import {BASE_URL} from "../../utills/constant";
import {pick, useLang} from "../../utills/lang";
import {useFetch} from "../../utills/useFetch";
import {useDocumentMeta} from "../../utills/useDocumentMeta";
import {useCanonicalPath} from "../../utills/useCanonicalPath";
import {blogsPath} from "../../utills/slug";
import {findMenuPath} from "../Header/menu";
import {categoryCrumbs, categoryName} from "../Article/breadcrumbs";
import {BlogCard} from "./BlogCard";
import styles from "./BlogList.module.css";

export const PAGE_SIZE = 9;

/** URL'dagi ?page= (0 dan) → butun son; noto'g'ri qiymat → 0. */
export const readPage = (params) => Math.max(0, Number.parseInt(params.get("page"), 10) || 0);

/**
 * Kategoriya yozuvlari ro'yxati (/blogs/:catId): 9 tadan, sahifa raqami URL'da (?page=N, 0 dan —
 * avvalgi havolalar ishlayveradi). Sahifa almashganda ro'yxat boshiga aylantiriladi.
 */
export default function BlogList({catId}) {
    const {t} = useTranslation();
    const lang = useLang();
    const {navParent} = useContext(AppContext);
    const [params] = useSearchParams();
    const page = readPage(params);
    const topRef = useRef(null);

    const url = `${BASE_URL}/api/blog/all/${encodeURIComponent(catId)}?page=${page}&pageSize=${PAGE_SIZE}`;
    const {data, loading, error} = useFetch(url);
    const items = Array.isArray(data?.object) ? data.object.filter(Boolean) : [];
    const pageCount = Math.ceil((data?.totalElements || 0) / PAGE_SIZE);

    const title = categoryName({navParent, categoryId: catId, lang, fromApi: pick(items[0]?.category, "name", lang)});
    // /blogs/9-novosti (eski yoki faqat id'li havola shu ko'rinishga to'g'rilanadi); ?page= saqlanadi
    const category = findMenuPath(navParent, catId).at(-1) ?? items[0]?.category;
    const basePath = category ? blogsPath(category, lang) : `/blogs/${catId}`;
    useCanonicalPath(category ? basePath : null);
    const crumbs = categoryCrumbs({navParent, categoryId: catId, lang, homeLabel: t("BlogPageCom.home"), fallbackName: title});
    useDocumentMeta({
        title: title && page > 0 ? `${title} — ${t("Pagination.page", {n: page + 1})}` : title,
        noindex: Boolean(error) || (!loading && items.length === 0),
    });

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

    return (
        <>
            <PageHeader crumbs={crumbs} title={title || (error ? t("Common.notFound") : "")}
                        breadcrumbLabel={t("Common.breadcrumb")}/>
            <Container className={styles.body}>
                <div ref={topRef} className={styles.anchor}/>
                {loading && items.length === 0 && <SkeletonGrid count={6}/>}

                {!loading && error && (
                    <EmptyState variant="error" title={t("Common.error")}
                                action={<Button to="/" variant="secondary">{t("Common.toHome")}</Button>}/>
                )}

                {!loading && !error && items.length === 0 && (
                    <EmptyState title={t("Common.empty")}
                                action={page > 0
                                    ? <Button to={basePath} variant="secondary">{t("Pagination.page", {n: 1})}</Button>
                                    : <Button to="/" variant="secondary">{t("Common.toHome")}</Button>}/>
                )}

                {items.length > 0 && (
                    <div className={styles.results} aria-busy={loading || undefined} data-loading={loading || undefined}>
                        <Grid as="ul" min="300px">
                            {items.map((item, i) => (
                                <Reveal as="li" key={item.id} className={styles.item}>
                                    <BlogCard item={item} lang={lang} headingAs="h2"
                                              priority={i === 0 ? "high" : i < 3 ? "eager" : undefined}/>
                                </Reveal>
                            ))}
                        </Grid>
                    </div>
                )}

                <Pagination page={page} pageCount={pageCount} hrefFor={(n) => `${basePath}?page=${n}`}/>
            </Container>
        </>
    );
}
