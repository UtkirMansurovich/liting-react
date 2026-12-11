import React, {useContext, useEffect, useMemo, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {AppContext} from "../../context";
import {Button, Container, EmptyState, RichText, SkeletonArticle} from "../../ui";
import {motionDisabled, observeOnce, richMotion, smoothScrollTo, useCardTilt} from "../../ui/motion";
import {BASE_URL} from "../../utills/constant";
import {fullDate} from "../../utills/dateParts";
import {isoDate, pick, useLang} from "../../utills/lang";
import {useFetch} from "../../utills/useFetch";
import {useDocumentMeta} from "../../utills/useDocumentMeta";
import {useCanonicalPath} from "../../utills/useCanonicalPath";
import {blogsPath, postPath, slugId, textOf} from "../../utills/slug";
import {findMenuPath} from "../Header/menu";
import {LOGO_MARK_SRC} from "../Header/siteInfo";
import {Photo} from "../../ui/Photo";
import {photoAt, photoUrl} from "../../utills/photo";
import CertificateSearch from "../CertificateSearch/CertificateSearch";
import {categoryCrumbs, categoryName} from "./breadcrumbs";
import {Lightbox} from "./Lightbox";
import {PostHero} from "./PostHero";
import {ReadingRail} from "./ReadingRail";
import {RelatedNews} from "./RelatedNews";
import {PageNeighbors, SectionPills, useSectionPages} from "./SectionPages";
import {IconShare, ShareButtons} from "./Share";
import {
    TEXT_SIZES, markBrand, markDocuments, markHeadings, markLeaders, markLinks, readingBlocks, useReaderLine, useTextSize,
} from "./useReader";
import styles from "./Article.module.css";

// Shu kategoriya sahifasida matn o'rniga sertifikat qidirish formasi ko'rsatiladi
const CERTIFICATE_CATEGORY = "74";
// O'qish tezligi (so'z/daqiqa) — «N daqiqalik o'qish»
const WORDS_PER_MINUTE = 180;
// Bundan kichik rasmlar (ikonka, belgi) galereyaga kirmaydi
const MIN_ZOOM_WIDTH = 160;
// Sahifada o'qish vaqti shundan uzun matnda ko'rsatiladi (qisqa sahifada «1 daqiqa» foydasiz)
const MIN_READ_WORDS = 150;
// Matni shundan kam so'zli, jadval/rasm/havola/video'siz sahifa — «bo'lim yangilanmoqda»
const EMPTY_WORDS = 4;

// Kirill harfi: oz/en sahifasida admin sarlavhani tarjima qilmagan bo'lsa (masalan «О НАС») — ko'rsatilmaydi
const CYRILLIC = /[А-Яа-яЁёЎўҚқҒғҲҳ]/;

const normalize = (s) => (s || "").replace(/\s+/g, " ").trim().toLowerCase();

/** HTML'ning oddiy matni (entity'lar ochilgan). */
function plainText(html) {
    if (!html) return "";
    try {
        return new DOMParser().parseFromString(html, "text/html").body.textContent || "";
    } catch {
        return html.replace(/<[^>]*>/g, " ");
    }
}

/**
 * Muqova rasm: 3D kartochka — kursorga egiladi, ustidan nur aksi o'tadi, aylantirilganda rasm sekinroq siljiydi
 * (parallaks, --scroll −1…1, faqat richMotion()). Bosilganda galereya ochiladi.
 */
function PostCover({photo, label, onOpen}) {
    const ref = useRef(null);
    const tilt = useCardTilt();

    useEffect(() => {
        const el = ref.current;
        if (!el || !richMotion()) return undefined;
        let frame = 0;
        const update = () => {
            frame = 0;
            const rect = el.getBoundingClientRect();
            if (rect.bottom < 0 || rect.top > window.innerHeight) return;
            const center = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight;
            el.style.setProperty("--scroll", Math.max(-1, Math.min(1, center)).toFixed(3));
        };
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
        update();
        window.addEventListener("scroll", onScroll, {passive: true});
        return () => {
            window.removeEventListener("scroll", onScroll);
            cancelAnimationFrame(frame);
        };
    }, []);

    return (
        <figure ref={ref} className={styles.cover} {...tilt}>
            <button type="button" className={styles.coverButton} onClick={onOpen} aria-label={label}>
                <Photo image={photo} preset="cover" width="1200" height="675" decoding="async" fetchpriority="high"/>
                <span className={styles.zoomHint} aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"
                         strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
                </span>
            </button>
            <span className={styles.glare} aria-hidden="true"/>
        </figure>
    );
}

/** Maqola matni o'lchami: 3 ta «A» tugmasi (aria-pressed), ostida suriladigan tabletka (--index). */
function TextSizeControl({value, onChange}) {
    const {t} = useTranslation();
    return (
        <div className={styles.sizes} role="group" aria-label={t("Article.textSize")} style={{"--index": value}}>
            {/* Tanlangan tugma ostidagi oq «tabletka» — faqat transform bilan suriladi */}
            <span className={styles.sizeThumb} aria-hidden="true"/>
            {TEXT_SIZES.map((scale, i) => (
                <button key={scale} type="button" className={styles.sizeButton} aria-pressed={value === i}
                        aria-label={`${t("Article.textSize")}: ${Math.round(scale * 100)}%`}
                        title={`${Math.round(scale * 100)}%`} onClick={() => onChange(i)}>
                    <span aria-hidden="true" style={{fontSize: `${0.75 + i * 0.2}rem`}}>A</span>
                </button>
            ))}
        </div>
    );
}

/**
 * Bitta matnli sahifa yoki yangilik.
 *   /page/:catId           → /api/blog/all/<catId>?isText=true dagi birinchi yozuv; h1 — kategoriya nomi
 *   /blogs/:catId/:blogId  → /api/blog/one/<blogId>; h1 — yozuv sarlavhasi, sana va ko'rishlar soni
 * Ikkalasida: to'q kinematik sarlavha (PostHero), 3D muqova, o'qish chizig'i va fokus, matndagi rasmlar galereyasi
 * (Lightbox), hujjat havolalari kartochka, qalin abzats-sarlavhalar sarlavha bo'lib bezaladi; o'qish jarayoni
 * (ReadingRail) sertifikat sahifasidan tashqari.
 * Yangilikda: qisqa mazmun «lead» abzats, birinchi harf katta, ulashish kartochkasi va «Boshqa yangiliklar».
 * Sahifada (bitta dizayn barcha sahifalarga, admin qo'shgan bo'limlarga ham — menyu daraxtidan): ota bo'lim chipi,
 * bo'lim sahifalari qatori, o'qish vaqti va hujjatlar soni, oxirida oldingi/keyingi sahifa; bo'sh sahifada
 * «bo'lim yangilanmoqda».
 */
export default function Article({catId, blogId}) {
    const {t} = useTranslation();
    const lang = useLang();
    const {navParent} = useContext(AppContext);
    const isPost = Boolean(blogId);
    const isCertificate = String(catId) === CERTIFICATE_CATEGORY;
    const mainRef = useRef(null);
    const contentRef = useRef(null);
    const readerRef = useRef(null);
    const [textSize, setTextSize] = useTextSize();
    const [gallery, setGallery] = useState({images: [], index: null});
    // Sahifa matni chizilgandan keyin: so'zlar, hujjat kartochkalari soni, bo'shmi (html bo'yicha)
    const [stats, setStats] = useState({html: null, words: 0, docs: 0, empty: false});
    const section = useSectionPages(isPost ? null : navParent, catId, lang);

    const url = isPost
        ? `${BASE_URL}/api/blog/one/${encodeURIComponent(blogId)}`
        : `${BASE_URL}/api/blog/all/${encodeURIComponent(catId)}?isText=true`;
    const {data, loading, error, retry} = useFetch(url);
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
    const listTo = isPost ? blogsPath(menuNode ?? blog?.category ?? catId, lang) : null;

    const notFound = !loading && !error && !full;
    // Asl rasm — galereya va og:image; muqova o'lchamiga mos nusxa (Photo), xira fon — kichik nusxa
    const image = photoUrl(blog?.mainImage);
    const backdrop = photoAt(blog?.mainImage, 480);
    const showSubtitle = !isPost && blogTitle && normalize(blogTitle) !== normalize(category)
        && !((lang === "oz" || lang === "en") && CYRILLIC.test(blogTitle));
    // newLatin.js katta matnda (base64 rasmli sahifalar) sekin — bir marta hisoblanadi
    const html = pick(full, "text", lang);
    const anons = isPost ? pick(blog, "anons", lang) : "";

    // Faqat yangilikda (matn kichik): o'qish vaqti va «lead» abzats matn boshini takrorlamasligi uchun
    const plain = useMemo(() => (isPost ? plainText(html) : ""), [isPost, html]);
    const pageStats = stats.html === html ? stats : {words: 0, docs: 0, empty: false};
    const words = isPost
        ? (plain ? plain.split(/\s+/).filter(Boolean).length : 0)
        : (pageStats.words >= MIN_READ_WORDS ? pageStats.words : 0);
    const minutes = words ? Math.max(1, Math.round(words / WORDS_PER_MINUTE)) : 0;
    const lead = isPost && full && anons
        && normalize(anons) !== normalize(blogTitle)
        && !normalize(plain).startsWith(normalize(anons).slice(0, 80))
        ? anons : "";
    const hasLead = Boolean(lead);
    const dateline = isPost ? fullDate(blog?.publishDate, lang) : (section.parent?.label || "");

    useDocumentMeta({
        title: title || (notFound ? t("Common.notFound") : ""),
        description: (isPost && anons) || html,
        image,
        noindex: notFound || Boolean(error),
    });

    // Matndagi rasmlar: bosilsa galereya (havola ichidagilari havolaligicha qoladi), pastdagilari ekranga kirganda
    // yumshoq paydo bo'ladi; yangilikda birinchi abzatsning bosh harfi katta (drop cap).
    useEffect(() => {
        const root = contentRef.current;
        if (!root || !html) return undefined;
        const images = [...root.querySelectorAll("img")].filter((img) => !img.closest("a"));
        images.forEach((img) => {
            img.dataset.zoom = "";
            img.tabIndex = 0;
            img.setAttribute("role", "button");
            img.setAttribute("aria-label", img.alt ? `${t("Article.openImage")}: ${img.alt}` : t("Article.openImage"));
        });
        markLeaders(root);
        markBrand(root);
        const docs = markDocuments(root);
        markLinks(root, {missingLabel: t("Article.fileMissing")});
        markHeadings(root);
        if (!isPost) {
            // Sahifa matni katta bo'lishi mumkin (base64 rasmlar) — DOMParser emas, tayyor DOM'dan
            const count = (root.textContent.match(/[\p{L}\p{N}]+/gu) || []).length;
            const empty = count <= EMPTY_WORDS && !root.querySelector("img, iframe, table, a[href], video");
            setStats({html, words: count, docs, empty});
        }
        if (isPost) {
            // Birinchi abzats — «kirish» (qisqa mazmun alohida chiqmagan bo'lsa kattaroq); bosh harfi katta.
            // ::first-letter oldidagi « yoki " ni ham o'z ichiga oladi.
            const first = [...root.querySelectorAll("p")].find((p) => p.textContent.trim());
            const text = first?.textContent.trim() || "";
            if (first && !hasLead) first.dataset.intro = "";
            if (first && text.length > 140 && /^[«"„“'(]*\p{L}/u.test(text)) first.dataset.dropcap = "";
        }
        const stops = [];
        if (!motionDisabled()) {
            // Ekrandan pastdagi abzatslar, rasmlar va iqtiboslar birinchi kirganda yumshoq paydo bo'ladi
            // Rahbariyat kartochkalari to'plami emas, har kartochka alohida paydo bo'ladi
            const targets = new Set([...readingBlocks(root), ...root.querySelectorAll("img, blockquote")]
                .filter((el) => !el.closest(".leaders")));
            root.querySelectorAll(".leader").forEach((el) => targets.add(el));
            targets.forEach((el) => {
                if (el.getBoundingClientRect().top < window.innerHeight) return;
                el.dataset.appear = "";
                stops.push(observeOnce(el, () => { el.dataset.appear = "in"; }));
            });
        }
        return () => stops.forEach((stop) => stop());
    }, [html, isPost, hasLead, t]);

    useReaderLine(readerRef, contentRef, Boolean(html) && !pageStats.empty, html);

    const collectImages = () => {
        const list = image ? [{src: image, alt: "", el: null}] : [];
        contentRef.current?.querySelectorAll("img[data-zoom]").forEach((img) => {
            if (img.complete && img.naturalWidth && img.naturalWidth < MIN_ZOOM_WIDTH) return;
            list.push({src: img.currentSrc || img.src, alt: img.alt || "", el: img});
        });
        return list;
    };
    const openGallery = (el) => {
        const images = collectImages();
        const index = Math.max(0, images.findIndex((item) => item.el === el));
        if (images.length) setGallery({images, index});
    };
    const onContentClick = (e) => {
        // Sahifa ichidagi #bo'lim: sakramasdan silliq o'tiladi (60px — ixcham header), bo'lim bir lahza yoritiladi
        const anchor = e.target.closest?.('a[data-link="anchor"]');
        if (anchor && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
            let id = anchor.getAttribute("href").slice(1);
            try {
                id = decodeURIComponent(id);
            } catch { /* xom id */ }
            const target = document.getElementById(id) || document.getElementsByName(id)[0];
            if (!target) return;
            e.preventDefault();
            smoothScrollTo(() => target.getBoundingClientRect().top + window.scrollY - 60 - 16);
            window.history.replaceState(window.history.state, "", `#${encodeURIComponent(id)}`);
            delete target.dataset.flash;
            void target.offsetWidth; // animatsiya qayta boshlansin
            target.dataset.flash = "";
            setTimeout(() => delete target.dataset.flash, 1800);
            return;
        }
        const img = e.target.closest?.("img[data-zoom]");
        if (!img) return;
        e.preventDefault();
        openGallery(img);
    };
    const onContentKeyDown = (e) => {
        if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("img[data-zoom]")) {
            e.preventDefault();
            openGallery(e.target);
        }
    };

    const ready = Boolean(full) && !isCertificate;

    return (
        <article className={styles.article} data-post={isPost || undefined} data-certificate={isCertificate || undefined}>
            <PostHero
                crumbs={crumbs}
                breadcrumbLabel={t("Common.breadcrumb")}
                title={title || (notFound || error ? t("Common.notFound") : "")}
                category={isPost
                    ? (blog && category ? {label: category, to: listTo} : null)
                    : section.parent}
                date={isPost ? blog?.publishDate : null}
                views={isPost ? blog?.view_count : null}
                minutes={minutes}
                documents={isPost ? 0 : pageStats.docs}
                image={backdrop}
                lang={lang}
                hasCover={isCertificate || (blog ? Boolean(image) : !notFound && !error)}
            >
                {!isPost && <SectionPills items={section.items}/>}
            </PostHero>

            <Container className={styles.body}>
                <div className={styles.layout}>
                    {ready && (
                        <aside className={styles.railCol} aria-label={t("Article.share")}>
                            <ReadingRail targetRef={mainRef} title={title} backTo={listTo}
                                         backLabel={t("Article.backToList")}/>
                        </aside>
                    )}

                    <div ref={mainRef} className={styles.main}>
                        {/* Sertifikat sahifasi matnni kutmaydi: tekshirish sahnasi darhol chiqadi (muqova o'rnida 3D sertifikat) */}
                        {isCertificate && <CertificateSearch/>}

                        {loading && !blog && !isCertificate && <SkeletonArticle cover coverClassName={styles.coverSkeleton}/>}

                        {!loading && error && !isCertificate && (
                            <EmptyState variant="error" title={t("Common.error")}
                                        action={<>
                                            <Button onClick={retry}>{t("Common.retry")}</Button>
                                            <Button to="/" variant="secondary">{t("Common.toHome")}</Button>
                                        </>}/>
                        )}

                        {notFound && !isCertificate && (
                            <EmptyState variant="empty" title={t("Common.notFound")} text={t("Common.notFoundText")}
                                        action={<Button to="/" variant="secondary">{t("Common.toHome")}</Button>}/>
                        )}

                        {blog && !isCertificate && (
                            <>
                                {image && (
                                    <PostCover photo={blog.mainImage} label={t("Article.openImage")}
                                               onOpen={() => openGallery(null)}/>
                                )}
                                {showSubtitle && <h2 className={styles.subtitle}>{blogTitle}</h2>}
                                {!full
                                    ? <SkeletonArticle cover={false}/>
                                    : (
                                            <div ref={readerRef} className={styles.reader} data-line={!pageStats.empty || undefined}
                                                 style={{"--reader-scale": TEXT_SIZES[textSize]}}>
                                                {!pageStats.empty && (
                                                    <span className={styles.track} aria-hidden="true">
                                                        <span className={styles.trackFill}/>
                                                        <span className={styles.trackDot}/>
                                                    </span>
                                                )}
                                                <div className={styles.readerBar} hidden={pageStats.empty}>
                                                    {dateline && (
                                                        <p className={styles.dateline}>
                                                            <span className={styles.datelineBrand}>ÖZLITINEFTGAZ</span>
                                                            <span className={styles.datelineSep} aria-hidden="true"/>
                                                            {isPost
                                                                ? <time dateTime={isoDate(blog.publishDate)}>{dateline}</time>
                                                                : <span>{dateline}</span>}
                                                        </p>
                                                    )}
                                                    <TextSizeControl value={textSize} onChange={setTextSize}/>
                                                </div>
                                                {lead && <p className={styles.lead}>{lead}</p>}
                                                {pageStats.empty && (
                                                    <div className={styles.updating}>
                                                        <span className={styles.updatingIcon} aria-hidden="true">
                                                            <svg viewBox="0 0 24 24" width="28" height="28" fill="none"
                                                                 stroke="currentColor" strokeWidth="1.7"
                                                                 strokeLinecap="round" strokeLinejoin="round">
                                                                <path d="M21 12a9 9 0 1 1-2.6-6.4M21 4v5h-5"/>
                                                                <path d="M12 8v4l2.5 1.5"/>
                                                            </svg>
                                                        </span>
                                                        <h2 className={styles.updatingTitle}>{t("Article.updatingTitle")}</h2>
                                                        <p className={styles.updatingText}>{t("Article.updatingText")}</p>
                                                    </div>
                                                )}
                                                <div ref={contentRef} onClick={onContentClick} onKeyDown={onContentKeyDown}
                                                     hidden={pageStats.empty}>
                                                    <RichText html={html} className={styles.content}/>
                                                </div>
                                                {!pageStats.empty && (
                                                    <div className={styles.endMark} aria-hidden="true"
                                                         style={{"--mark-url": `url(${LOGO_MARK_SRC})`}}>
                                                        <span className={styles.endBrand}>
                                                            <span className={styles.endBrandIcon}/>
                                                            <span className={styles.endBrandName}>ÖZLITINEFTGAZ</span>
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                {!isPost && full && !isCertificate && (
                                    <PageNeighbors items={section.items} index={section.index}/>
                                )}

                                {isPost && full && (
                                    <aside className={styles.endCard} aria-labelledby="article-end-title">
                                        <span className={styles.endIcon} aria-hidden="true"><IconShare/></span>
                                        <div className={styles.endText}>
                                            <h2 id="article-end-title" className={styles.endTitle}>{t("Article.endTitle")}</h2>
                                            <p>{t("Article.endText")}</p>
                                        </div>
                                        <ShareButtons title={title} layout="row" className={styles.endShare}/>
                                    </aside>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </Container>

            {isPost && full && <RelatedNews catId={catId} currentId={blogId} lang={lang} allTo={listTo}/>}

            <Lightbox images={gallery.images} index={gallery.index}
                      onIndex={(index) => setGallery((g) => ({...g, index}))}
                      onClose={() => setGallery((g) => ({...g, index: null}))}/>
        </article>
    );
}
