import React, {useEffect, useRef} from "react";
import {useSearchParams} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {Button, Container, EmptyState, Grid, PageHeader, Pagination, Reveal, SkeletonGrid} from "../../ui";
import {BASE_URL} from "../../utills/constant";
import {useLang} from "../../utills/lang";
import {useFetch} from "../../utills/useFetch";
import {useDocumentMeta} from "../../utills/useDocumentMeta";
import {BlogCard} from "../Blog/BlogCard";
import {PAGE_SIZE, readPage} from "../Blog/BlogList";
import {SearchForm} from "../Header/Controls";
import styles from "./SearchResults.module.css";

/**
 * Qidiruv natijalari: /search?page=N&keyword=… → /api/blog/search. Sahifa raqami va so'rov URL'da,
 * shuning uchun natijani havola qilib yuborish va orqaga qaytish ishlaydi.
 */
export default function SearchResults() {
    const {t} = useTranslation();
    const lang = useLang();
    const [params] = useSearchParams();
    const keyword = (params.get("keyword") || "").trim();
    const page = readPage(params);
    const topRef = useRef(null);
    // Qidiruv natijalari indekslanmaydi (robots.txt ham /search ni yopadi)
    useDocumentMeta({title: keyword ? `${t("Search.search")}: ${keyword}` : t("Search.search"), noindex: true});

    const url = keyword
        ? `${BASE_URL}/api/blog/search?page=${page}&pageSize=${PAGE_SIZE}&keyword=${encodeURIComponent(keyword)}`
        : null;
    const {data, loading, error, retry} = useFetch(url);
    const items = Array.isArray(data?.object) ? data.object.filter(Boolean) : [];
    const total = data?.totalElements || 0;
    const pageCount = Math.ceil(total / PAGE_SIZE);

    const firstRender = useRef(true);
    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        topRef.current?.scrollIntoView({behavior: reduce ? "auto" : "smooth", block: "start"});
    }, [page]);

    const hrefFor = (n) => `/search?page=${n}&keyword=${encodeURIComponent(keyword)}`;
    const noInterp = {interpolation: {escapeValue: false}};

    return (
        <>
            <PageHeader
                crumbs={[{label: t("BlogPageCom.home"), to: "/"}, {label: t("Search.search")}]}
                breadcrumbLabel={t("Common.breadcrumb")}
                title={keyword ? t("Search.results", {keyword, ...noInterp}) : t("Search.search")}
                meta={keyword && !loading && !error && <span>{t("Search.found", {count: total})}</span>}
            />
            <Container className={styles.body}>
                <div className={styles.form}>
                    <SearchForm defaultValue={keyword}/>
                </div>
                <div ref={topRef} className={styles.anchor}/>

                {!keyword && <EmptyState variant="search" title={t("Search.search")} text={t("Search.prompt")}/>}

                {keyword && loading && items.length === 0 && <SkeletonGrid count={6}/>}

                {keyword && !loading && error && (
                    <EmptyState variant="error" title={t("Common.error")}
                                action={<Button onClick={retry}>{t("Common.retry")}</Button>}/>
                )}

                {keyword && !loading && !error && items.length === 0 && (
                    <EmptyState variant="search" title={t("Search.noResultsFound")} text={t("Search.notFound3")}
                                action={<Button to="/" variant="secondary">{t("Common.toHome")}</Button>}/>
                )}

                {items.length > 0 && (
                    <div className={styles.results} aria-busy={loading || undefined} data-loading={loading || undefined}>
                        <Grid as="ul" min="300px">
                            {items.map((item, i) => (
                                <Reveal as="li" key={item.id} className={styles.item}>
                                    <BlogCard item={item} lang={lang} showCategory headingAs="h2"
                                              priority={i === 0 ? "high" : i < 3 ? "eager" : undefined}/>
                                </Reveal>
                            ))}
                        </Grid>
                    </div>
                )}

                {keyword && <Pagination page={page} pageCount={pageCount} hrefFor={hrefFor}/>}
            </Container>
        </>
    );
}
