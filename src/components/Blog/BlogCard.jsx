import React from "react";
import {useTranslation} from "react-i18next";
import {Badge, Card} from "../../ui";
import {IconEye} from "../../ui/icons";
import {BASE_URL_PHOTO} from "../../utills/constant";
import {formatDate, isoDate, pick} from "../../utills/lang";
import styles from "./BlogCard.module.css";

export const blogHref = (item) => `/blogs/${item?.category?.id}/${item?.id}`;
export const photoUrl = (image) => (image?.hashId ? BASE_URL_PHOTO + image.hashId : undefined);

/**
 * API'dagi blog yozuvi (yangilik, laboratoriya, qidiruv natijasi) kartochkasi.
 * Sarlavha va anons pick() orqali — newLatin.js'dan o'tadi.
 *   showCategory — kategoriya nomini meta qatorda ko'rsatish (aralash ro'yxatlar: qidiruv)
 */
export function BlogCard({item, lang, showCategory = false, headingAs = "h3", priority}) {
    const {t} = useTranslation();
    const date = formatDate(item?.publishDate);
    const category = showCategory ? pick(item?.category, "name", lang) : "";

    return (
        <Card
            to={blogHref(item)}
            image={photoUrl(item?.mainImage)}
            headingAs={headingAs}
            priority={priority}
            title={pick(item, "title", lang)}
            excerpt={pick(item, "anons", lang)}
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
