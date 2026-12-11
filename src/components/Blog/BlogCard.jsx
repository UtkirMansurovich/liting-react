import React from "react";
import i18next from "i18next";
import {useTranslation} from "react-i18next";
import {Badge, Card} from "../../ui";
import {IconEye} from "../../ui/icons";
import {formatDate, isoDate, pick, pickAnons} from "../../utills/lang";
import {postPath} from "../../utills/slug";
import styles from "./BlogCard.module.css";

/** Yozuv manzili: /blogs/9-novosti/1234-sarlavha (utills/slug.js); lang berilmasa — i18next'ning joriy tili. */
export const blogHref = (item, lang = i18next.resolvedLanguage) => postPath(item, lang);
// Asl rasm manzili endi utills/photo.js da (kichraytirilgan nusxalar ham o'sha yerda); eski importlar uchun
export {photoUrl} from "../../utills/photo";

/**
 * API'dagi blog yozuvi (yangilik, laboratoriya, qidiruv natijasi) kartochkasi.
 * Sarlavha va anons pick() orqali — newLatin.js'dan o'tadi.
 *   showCategory — kategoriya nomini meta qatorda ko'rsatish (aralash ro'yxatlar: qidiruv)
 */
export function BlogCard({item, lang, showCategory = false, headingAs = "h3", priority}) {
    const {t} = useTranslation();
    const date = formatDate(item?.publishDate, lang);
    const category = showCategory ? pick(item?.category, "name", lang) : "";

    return (
        <Card
            to={blogHref(item, lang)}
            photo={item?.mainImage}
            headingAs={headingAs}
            priority={priority}
            title={pick(item, "title", lang)}
            excerpt={pickAnons(item, lang)}
            meta={(date || category || item?.view_count != null) && (
                <>
                    {date && <Badge as="time" dateTime={isoDate(item.publishDate)}>{date}</Badge>}
                    {category && <span className={styles.category}>{category}</span>}
                    {item?.view_count != null && (
                        <span className={styles.views} title={t("Common.views")}>
                            <IconEye/>
                            <span className={styles.srOnly}>{t("Common.views")}:</span>
                            {item.view_count}
                        </span>
                    )}
                </>
            )}
        />
    );
}
