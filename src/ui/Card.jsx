import React from "react";
import {Link} from "react-router-dom";
import {Photo} from "./Photo";
import styles from "./Card.module.css";

/**
 * Yangilik / bo'lim kartochkasi. Butun kartochka bosiladi (havola sarlavhada, ::after bilan kengaytirilgan).
 *   image, imageAlt — rasm (16:10, lazy); photo — API mainImage (o'lchamiga mos nusxa, Photo preset="card")
 *   meta            — sarlavha ustidagi qator (sana, Badge)
 *   title, excerpt  — matnlar (API matnlari newLatin.js dan o'tgan bo'lishi kerak)
 *   to / href       — sayt ichidagi yoki tashqi havola
 *   priority        — ro'yxatning birinchi qatoridagi kartochka: rasm lazy emas (LCP), birinchisi fetchpriority="high"
 */
export function Card({image, photo, imageAlt = "", meta, title, excerpt, to, href, headingAs: Heading = "h3", className = "", priority}) {
    const titleContent = to
        ? <Link to={to} className={styles.link}>{title}</Link>
        : href
            ? <a href={href} className={styles.link} target="_blank" rel="noopener noreferrer">{title}</a>
            : title;

    return (
        <article className={`${styles.card} ${to || href ? styles.interactive : ""} ${className}`}>
            {(photo?.hashId || image) && (
                <div className={styles.media}>
                    {photo?.hashId
                        ? <Photo image={photo} preset="card" alt={imageAlt} fade={!priority}
                                 loading={priority ? undefined : "lazy"} decoding="async"
                                 fetchpriority={priority === "high" ? "high" : undefined} width="640" height="400"/>
                        : <img src={image} alt={imageAlt} loading={priority ? undefined : "lazy"} decoding="async"
                               fetchpriority={priority === "high" ? "high" : undefined} width="640" height="400"/>}
                </div>
            )}
            <div className={styles.body}>
                {meta && <div className={styles.meta}>{meta}</div>}
                <Heading className={styles.title}>{titleContent}</Heading>
                {excerpt && <p className={styles.excerpt}>{excerpt}</p>}
            </div>
        </article>
    );
}
