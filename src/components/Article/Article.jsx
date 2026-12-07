import React, {useContext} from "react";
import {useTranslation} from "react-i18next";
import {AppContext} from "../../context";
import {Button, Container, EmptyState, PageHeader, RichText, SkeletonArticle} from "../../ui";
import {IconCalendar, IconEye} from "../../ui/icons";
import {BASE_URL} from "../../utills/constant";
import {formatDate, isoDate, pick, useLang} from "../../utills/lang";
import {useFetch} from "../../utills/useFetch";
import {useDocumentMeta} from "../../utills/useDocumentMeta";
import {useCanonicalPath} from "../../utills/useCanonicalPath";
import {postPath, slugId, textOf} from "../../utills/slug";
import {findMenuPath} from "../Header/menu";
import {photoUrl} from "../Blog/BlogCard";
import CertificateSearch from "../CertificateSearch/CertificateSearch";
import {categoryCrumbs, categoryName} from "./breadcrumbs";
import styles from "./Article.module.css";

// Shu kategoriya sahifasida matn o'rniga sertifikat qidirish formasi ko'rsatiladi
const CERTIFICATE_CATEGORY = "74";

const normalize = (s) => (s || "").replace(/\s+/g, " ").trim().toLowerCase();

/**
 * Bitta matnli sahifa yoki yangilik.
 *   /page/:catId           → /api/blog/all/<catId>?isText=true dagi birinchi yozuv; h1 — kategoriya nomi
 *   /blogs/:catId/:blogId  → /api/blog/one/<blogId>; h1 — yozuv sarlavhasi, sana va ko'rishlar soni
 */
export default function Article({catId, blogId}) {
    const {t} = useTranslation();
    const lang = useLang();
    const {navParent} = useContext(AppContext);
    const isPost = Boolean(blogId);

    const url = isPost
        ? `${BASE_URL}/api/blog/one/${encodeURIComponent(blogId)}`
        : `${BASE_URL}/api/blog/all/${encodeURIComponent(catId)}?isText=true`;
    const {data, loading, error} = useFetch(url);
    // ?isText=false — o'sha yozuv matnsiz (~1 KB): sarlavha va muqova rasmi katta matn (base64 rasmli sahifalarda
    // 10+ MB) kelishini kutmasdan chiqadi; matn o'rnida skeleton turadi. LCP (muqova) shu bilan tezlashadi.
    // (useFetch url o'zgargan render'da oldingi sahifa ma'lumotini loading=true bilan qaytaradi — u ishlatilmaydi)
    const lite = useFetch(isPost ? null : `${BASE_URL}/api/blog/all/${encodeURIComponent(catId)}?isText=false`);
    const full = loading ? undefined : isPost ? data?.object : data?.object?.[0];
    const blog = full || (loading && !lite.loading ? lite.data?.object?.[0] : undefined);

    const category = categoryName({navParent, categoryId: catId, lang, fromApi: pick(blog?.category, "name", lang)});
    const blogTitle = pick(blog, "title", lang);
    const title = isPost ? blogTitle : category;
    const crumbs = categoryCrumbs({
        navParent, categoryId: catId, lang, homeLabel: t("BlogPageCom.home"), fallbackName: category, linkLast: isPost,
    });
    if (isPost && blogTitle) crumbs.push({label: blogTitle});

    // Manzil: /page/28-<kategoriya nomi> yoki /blogs/9-<kategoriya>/1234-<sarlavha> (eski yoki faqat id'li
    // havola shu ko'rinishga to'g'rilanadi). Nom menyudagi yoki API'dagi kategoriya obyektidan — havolalar bilan bir xil.
    const menuNode = findMenuPath(navParent, catId).at(-1);
    const canonical = isPost
        ? (blog && postPath({...blog, category: blog.category ?? menuNode ?? {id: catId}}, lang))
        : (menuNode ?? blog?.category) ? `/page/${slugId(catId, textOf(menuNode ?? blog.category, "name", lang), lang)}` : null;
    useCanonicalPath(canonical);

    const notFound = !loading && !error && !full;
    const image = photoUrl(blog?.mainImage);
    const date = formatDate(blog?.publishDate);
    const showSubtitle = !isPost && blogTitle && normalize(blogTitle) !== normalize(category);
    // newLatin.js katta matnda (base64 rasmli sahifalar) sekin — bir marta hisoblanadi
    const html = pick(full, "text", lang);

    useDocumentMeta({
        title: title || (notFound ? t("Common.notFound") : ""),
        description: (isPost && pick(blog, "anons", lang)) || html,
        image,
        noindex: notFound || Boolean(error),
    });

    return (
        <article className={styles.article}>
            <PageHeader
                size="narrow"
                crumbs={crumbs}
                title={title || (notFound || error ? t("Common.notFound") : "")}
                breadcrumbLabel={t("Common.breadcrumb")}
                meta={isPost && blog && (
                    <>
                        {date && (
                            <span className={styles.metaItem}>
                                <IconCalendar/>
                                <time dateTime={isoDate(blog.publishDate)}>{date}</time>
                            </span>
                        )}
                        {blog.view_count != null && (
                            <span className={styles.metaItem} title={t("Common.views")}>
                                <IconEye/>
                                <span className={styles.srOnly}>{t("Common.views")}:</span>
                                {blog.view_count}
                            </span>
                        )}
                    </>
                )}
            />

            <Container size="narrow" className={styles.body}>
                {loading && !blog && <SkeletonArticle cover={isPost} coverClassName={styles.coverSkeleton}/>}

                {!loading && error && (
                    <EmptyState variant="error" title={t("Common.error")}
                                action={<Button to="/" variant="secondary">{t("Common.toHome")}</Button>}/>
                )}

                {notFound && (
                    <EmptyState variant="empty" title={t("Common.notFound")} text={t("Common.notFoundText")}
                                action={<Button to="/" variant="secondary">{t("Common.toHome")}</Button>}/>
                )}

                {blog && (
                    <>
                        {image && (
                            <figure className={styles.cover}>
                                <img src={image} alt="" width="1200" height="675" decoding="async" fetchpriority="high"/>
                            </figure>
                        )}
                        {showSubtitle && <h2 className={styles.subtitle}>{blogTitle}</h2>}
                        {!full
                            ? <SkeletonArticle cover={false}/>
                            : String(catId) === CERTIFICATE_CATEGORY
                                ? <CertificateSearch/>
                                : <RichText html={html} className={styles.content}/>}
                    </>
                )}
            </Container>
        </article>
    );
}
