import React, {useId} from "react";
import {Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {IconArrowRight, IconEye} from "../../ui/icons";
import {useCardTilt} from "../../ui/motion";
import {dateParts, fullDate} from "../../utills/dateParts";
import {formatDate, isoDate, pick} from "../../utills/lang";
import {LOGO_SRC} from "../Header/siteInfo";
import {Photo} from "../../ui/Photo";
import {blogHref} from "./BlogCard";
import styles from "./NewsCard.module.css";

/** Kalendar varag'i (shisha): katta kun, ostida oy va yil; ekran o'quvchiga to'liq sana. */
function DateTile({value, lang}) {
    const parts = dateParts(value, lang);
    if (!parts) return null;
    return (
        <time className={styles.dateTile} dateTime={isoDate(value)}>
            <span className={styles.srOnly}>{fullDate(value, lang)}</span>
            <span className={styles.day} aria-hidden="true">{parts.day}</span>
            <span className={styles.monthYear} aria-hidden="true">{parts.month} {parts.year}</span>
        </time>
    );
}

/**
 * Yangiliklar ro'yxati kartochkasi (3D): kursorga egiladi, ustida nur aksi (glare) va gradient chegara;
 * rasm, sana varag'i va matn turli chuqurlikda (translateZ). Rasm bo'lmasa — logo belgisi tushirilgan gradient.
 *   variant — "lead" (birinchi sahifadagi asosiy, gorizontal), "medium", "grid", "row" (ro'yxat ko'rinishi)
 *   priority — birinchi qatordagi rasmlar uchun ("high" | "eager"), qolganlari lazy
 */
export function NewsCard({item, lang, variant = "grid", headingAs: Heading = "h2", priority}) {
    const {t} = useTranslation();
    const titleId = useId();
    const tilt = useCardTilt();
    const image = item?.mainImage?.hashId ? item.mainImage : null;
    const title = pick(item, "title", lang);
    const anons = pick(item, "anons", lang);
    const showExcerpt = variant !== "grid" || anons !== title;
    const lazy = !priority;

    return (
        <Link to={blogHref(item, lang)} className={styles.card} data-variant={variant} aria-labelledby={titleId}
              {...tilt}>
            <span className={styles.media}>
                {image
                    ? <Photo image={image} preset={variant === "lead" ? "wide" : "card"} fade={lazy}
                             width="720" height="450" loading={lazy ? "lazy" : undefined}
                             decoding="async" fetchpriority={priority === "high" ? "high" : undefined}/>
                    : <span className={styles.placeholder} style={{"--mark-url": `url(${LOGO_SRC})`}}/>}
                <span className={styles.mediaShade} aria-hidden="true"/>
                {variant !== "row" && <DateTile value={item?.publishDate} lang={lang}/>}
            </span>

            <span className={styles.body}>
                {variant === "row" && item?.publishDate && (
                    <time className={styles.rowDate} dateTime={isoDate(item.publishDate)}>{formatDate(item.publishDate, lang)}</time>
                )}
                <Heading id={titleId} className={styles.title}>{title}</Heading>
                {showExcerpt && anons && <span className={styles.excerpt}>{anons}</span>}
                <span className={styles.foot}>
                    {item?.view_count != null && (
                        <span className={styles.views} title={t("Common.views")}>
                            <IconEye size={15}/>
                            <span className={styles.srOnly}>{t("Common.views")}:</span>
                            {item.view_count}
                        </span>
                    )}
                    <span className={styles.more} aria-hidden="true">
                        {variant === "lead" && <span className={styles.moreText}>{t("Common.more")}</span>}
                        <span className={styles.moreIcon}><IconArrowRight size={16}/></span>
                    </span>
                </span>
            </span>
            <span className={styles.glare} aria-hidden="true"/>
        </Link>
    );
}
