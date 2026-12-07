import React, {useId, useRef} from "react";
import {Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {ScrollRow, Section, SectionHeading, SkeletonRow} from "../../ui";
import {IconArrowRight, IconEye} from "../../ui/icons";
import {useCardTilt, useInViewOnce} from "../../ui/motion";
import {BASE_URL} from "../../utills/constant";
import {formatDate, isoDate, pick, useLang} from "../../utills/lang";
import {useFetch} from "../../utills/useFetch";
import {useNearViewport} from "../../utills/useNearViewport";
import {blogHref, photoUrl} from "../Blog/BlogCard";
import {blogsPath} from "../../utills/slug";
import styles from "./NewsSection.module.css";

// Keng ekranda: 1 asosiy + shuncha ixcham yozuv (qolganlari «Barchasi» sahifasida)
const COMPACT_COUNT = 4;
const MONTH_LOCALE = {ru: "ru-RU", en: "en-GB", uz: "uz-Cyrl", oz: "uz-Latn"};

/** Sana qismlari «kalendar varag'i» uchun: kun (25), qisqa oy (нояб) va yil. Noto'g'ri sana → null. */
function dateParts(value, lang) {
    const date = value ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) return null;
    let month = "";
    try {
        month = date.toLocaleDateString(MONTH_LOCALE[lang] ?? "ru-RU", {month: "short"}).replace(/\.$/, "");
    } catch {
        month = String(date.getMonth() + 1).padStart(2, "0");
    }
    return {day: String(date.getDate()).padStart(2, "0"), month, year: date.getFullYear()};
}

/** Kalendar varag'i: katta kun, ostida oy va yil; ekran o'quvchiga to'liq sana (<time>). */
function DateTile({value, lang, className = ""}) {
    const parts = dateParts(value, lang);
    if (!parts) return null;
    return (
        <time className={`${styles.dateTile} ${className}`} dateTime={isoDate(value)}>
            <span className={styles.srOnly}>{formatDate(value)}</span>
            <span className={styles.day} aria-hidden="true">{parts.day}</span>
            <span className={styles.monthYear} aria-hidden="true">{parts.month} {parts.year}</span>
        </time>
    );
}

function Views({count}) {
    const {t} = useTranslation();
    if (count == null) return null;
    return (
        <span className={styles.views} title={t("Common.views")}>
            <IconEye size={16}/>
            <span className={styles.srOnly}>{t("Common.views")}:</span>
            {count}
        </span>
    );
}

/**
 * Rasmli 3D kartochka: rasm, pastdan qorong'ilik, kursor ortidan glare; sana, sarlavha va tugma turli chuqurlikda.
 *   feature — keng ekrandagi asosiy yangilik (anons va «Batafsil» bilan); aks holda karusel kartochkasi.
 */
function FeatureCard({item, lang, feature = false}) {
    const {t} = useTranslation();
    const tilt = useCardTilt();
    const titleId = useId();
    const image = photoUrl(item?.mainImage);
    const anons = feature ? pick(item, "anons", lang) : "";

    // Butun kartochka — bitta havola (nomi faqat sarlavha); ichki qatlamlar translateZ bilan «suzadi»
    return (
        <Link to={blogHref(item, lang)} className={styles.feature} data-variant={feature ? "feature" : "tile"}
              aria-labelledby={titleId} {...tilt}>
            <div className={styles.media}>
                {image && <img src={image} alt="" width="1200" height="800" loading="lazy" decoding="async"/>}
                <span className={styles.glare} aria-hidden="true"/>
            </div>
            <div className={styles.featureTop}>
                <DateTile value={item?.publishDate} lang={lang}/>
                <Views count={item?.view_count}/>
            </div>
            <div className={styles.featureBody}>
                <h3 id={titleId} className={styles.featureTitle}>{pick(item, "title", lang)}</h3>
                {anons && <p className={styles.featureText}>{anons}</p>}
                {feature && (
                    <span className={styles.readMore} aria-hidden="true">
                        {t("Common.more")}
                        <span className={styles.readIcon}><IconArrowRight size={16}/></span>
                    </span>
                )}
            </div>
        </Link>
    );
}

/** Ixcham qator: kichik rasm, sana, sarlavha (3 qatorgacha), ko'rishlar. */
function CompactItem({item, lang}) {
    const image = photoUrl(item?.mainImage);
    const date = formatDate(item?.publishDate);
    const titleId = useId();
    return (
        <Link to={blogHref(item, lang)} className={styles.compact} aria-labelledby={titleId}>
            <div className={styles.thumb}>
                {image && <img src={image} alt="" width="224" height="168" loading="lazy" decoding="async"/>}
            </div>
            <div className={styles.compactBody}>
                <div className={styles.compactMeta}>
                    {date && <time dateTime={isoDate(item.publishDate)}>{date}</time>}
                    <Views count={item?.view_count}/>
                </div>
                <h3 id={titleId} className={styles.compactTitle}>{pick(item, "title", lang)}</h3>
            </div>
            <span className={styles.compactArrow} aria-hidden="true"><IconArrowRight size={16}/></span>
        </Link>
    );
}

/**
 * «Barcha materiallar»: kapsula, gradient ramka, o'ngda strelka doirasi; hover/fokusda apelsin fon chapdan to'ladi,
 * strelka ↗ ga buriladi. Matn oldida oxirgi yozuvlarning kichik rasmlari ustma-ust (stek, hover'da yoyiladi).
 */
function AllLink({to, label, items}) {
    const thumbs = items.map((item) => photoUrl(item?.mainImage)).filter(Boolean).slice(0, 3);
    return (
        <Link to={to} className={styles.allLink}>
            <span className={styles.allFill} aria-hidden="true"/>
            {thumbs.length > 0 && (
                <span className={styles.stack} aria-hidden="true">
                    {thumbs.map((src, i) => (
                        <img key={src} src={src} alt="" width="32" height="32" loading="lazy" decoding="async"
                             style={{"--i": i}}/>
                    ))}
                </span>
            )}
            <span className={styles.allLabel}>{label}</span>
            <span className={styles.allIcon} aria-hidden="true"><IconArrowRight size={16}/></span>
        </Link>
    );
}

/**
 * Bosh sahifadagi yozuvlar bo'limi (yangiliklar, sinov bazasi): sarlavha + «Eng so'nggi» belgisi, lead matnlar,
 * keng ekranda (≥992px) «jurnal» kompozitsiyasi — bitta katta 3D kartochka va 4 ta ixcham qator
 * (reverse — katta kartochka o'ngda), torroq ekranda rasmli kartochkalar karuseli; «Barchasi» → /blogs/<categoryId>.
 * Yozuvlar (/api/blog/all/<categoryId>) bo'lim ekranga yaqinlashganda yuklanadi; xato bo'lsa qator ko'rsatilmaydi.
 *   anchor — bo'lim id'si (SectionNav), id — sarlavha id'si (aria-labelledby)
 */
export default function NewsSection({id, anchor, title, lead, categoryId, tone = "default", reverse = false}) {
    const {t} = useTranslation();
    const lang = useLang();
    const rowRef = useRef(null);
    const near = useNearViewport(rowRef);
    // Doim mavjud o'ramani kuzatadi: to'r ma'lumot kelgach paydo bo'ladi, uning ref'i birinchi effektda hali null edi
    const inView = useInViewOnce(rowRef);
    const {data, error} = useFetch(near ? `${BASE_URL}/api/blog/all/${categoryId}` : null);
    const list = Array.isArray(data?.object) ? data.object.filter(Boolean) : [];
    const leads = (Array.isArray(lead) ? lead : [lead]).filter(Boolean);
    const [first, ...rest] = list;
    const compact = rest.slice(0, COMPACT_COUNT);
    const latest = first && formatDate(first.publishDate);

    return (
        <Section id={anchor} tone={tone} className={styles.section} aria-labelledby={id}>
            <span className={styles.glowA} aria-hidden="true"/>
            <span className={styles.glowB} aria-hidden="true"/>
            <SectionHeading
                eyebrow={latest && (
                    <span className={styles.latest}>
                        <span className={styles.pulse} aria-hidden="true"/>
                        {t("Common.latest")} · <time dateTime={isoDate(first.publishDate)}>{latest}</time>
                    </span>
                )}
                title={<span id={id}>{title}</span>}
                lead={leads[0]}
                action={categoryId && <AllLink to={blogsPath(list[0]?.category ?? categoryId, lang)} label={t("Common.all")} items={list}/>}
            />
            {leads.slice(1).map((text) => <p key={text} className={styles.extra}>{text}</p>)}
            <div ref={rowRef}>
                {list.length > 0 && (
                    <>
                        <div className={styles.editorial} data-inview={inView || undefined}
                             data-reverse={reverse || undefined} data-single={compact.length === 0 || undefined}>
                            <div className={styles.featureCell}>
                                <FeatureCard item={first} lang={lang} feature/>
                            </div>
                            {compact.length > 0 && (
                                <ol className={styles.compactList} style={{"--rows": compact.length}}>
                                    {compact.map((item, i) => (
                                        <li key={item.id} style={{"--i": i}}><CompactItem item={item} lang={lang}/></li>
                                    ))}
                                </ol>
                            )}
                        </div>
                        <div className={styles.carousel}>
                            <ScrollRow label={title}>
                                {list.map((item) => <FeatureCard key={item.id} item={item} lang={lang}/>)}
                            </ScrollRow>
                        </div>
                    </>
                )}
                {list.length === 0 && !error && <SkeletonRow label={title}/>}
            </div>
        </Section>
    );
}
