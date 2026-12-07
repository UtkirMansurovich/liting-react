import React, {useRef} from "react";
import {Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {Container} from "../../ui";
import {IconEye} from "../../ui/icons";
import {useInViewOnce} from "../../ui/motion";
import {dateParts, fullDate} from "../../utills/dateParts";
import {isoDate} from "../../utills/lang";
import styles from "./PostHero.module.css";

const IconDocs = () => (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>
    </svg>
);

const IconClock = () => (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>
    </svg>
);

/** Sarlavha so'zlari: har biri o'z «niqobi» ichidan ketma-ket ko'tariladi (--w); kompaniya nomi apelsin gradientda. */
function TitleWords({text}) {
    return text.split(/\s+/).filter(Boolean).map((word, i, all) => (
        <React.Fragment key={`${word}-${i}`}>
            <span className={styles.word}>
                <span className={styles.wordInner} style={{"--w": i}}
                      data-brand={/ÖZLITINEFTGAZ/i.test(word) || undefined}>{word}</span>
            </span>
            {i < all.length - 1 && " "}
        </React.Fragment>
    ));
}

/**
 * Yangilik sarlavhasi (to'q «kinematik» qism): fonda shu yangilikning rasmi (xira, sekin Ken Burns),
 * perspektivadagi chizma to'ri va yorug'lik; breadcrumbs, bo'lim chipi, so'zma-so'z ko'tariladigan h1,
 * kalendar varag'i, ko'rishlar va o'qish vaqti chiplari. hasCover — pastda muqova rasm chiqib turishi uchun joy.
 * Sahifalarda ham shu (/page/…): category — ota bo'lim, documents — matndagi hujjatlar soni, children — meta
 * ostida (bo'lim sahifalari qatori).
 */
export function PostHero({crumbs, breadcrumbLabel, title, category, date, views, minutes, documents, image, lang, hasCover,
                             children}) {
    const {t} = useTranslation();
    const ref = useRef(null);
    const inView = useInViewOnce(ref);
    const parts = dateParts(date, lang);

    return (
        <header ref={ref} className={styles.hero} data-inview={inView || undefined} data-cover={hasCover || undefined}>
            {image && <span className={styles.backdrop} aria-hidden="true" style={{"--bg": `url("${image}")`}}/>}
            <span className={styles.shade} aria-hidden="true"/>
            <span className={styles.grid} aria-hidden="true"/>
            <span className={styles.glow} aria-hidden="true"/>

            <Container size="narrow" className={styles.inner}>
                {crumbs.length > 0 && (
                    <nav aria-label={breadcrumbLabel} className={styles.crumbsNav}>
                        <ol className={styles.crumbs}>
                            {crumbs.map((crumb, index) => {
                                const last = index === crumbs.length - 1;
                                return (
                                    <li key={`${crumb.label}-${index}`}>
                                        {crumb.to && !last
                                            ? <Link to={crumb.to} className={styles.crumbLink}>{crumb.label}</Link>
                                            : <span aria-current={last ? "page" : undefined}>{crumb.label}</span>}
                                    </li>
                                );
                            })}
                        </ol>
                    </nav>
                )}

                {category?.label && (
                    <p className={styles.eyebrow}>
                        <span className={styles.pulse} aria-hidden="true"/>
                        {category.to
                            ? <Link to={category.to} className={styles.eyebrowLink}>{category.label}</Link>
                            : category.label}
                    </p>
                )}

                {title
                    ? <h1 className={styles.title}><TitleWords text={title}/></h1>
                    : <div className={styles.titleSkeleton} aria-hidden="true"/>}

                {(parts || views != null || minutes > 0 || documents > 0) && (
                    <div className={styles.meta}>
                        {parts && (
                            <time className={styles.dateTile} dateTime={isoDate(date)}>
                                <span className={styles.srOnly}>{fullDate(date, lang)}</span>
                                <span className={styles.day} aria-hidden="true">{parts.day}</span>
                                <span className={styles.monthYear} aria-hidden="true">
                                    <span>{parts.month}</span>
                                    <span>{parts.year}</span>
                                </span>
                            </time>
                        )}
                        {views != null && (
                            <span className={styles.chip} title={t("Common.views")}>
                                <IconEye size={16}/>
                                <span className={styles.srOnly}>{t("Common.views")}:</span>
                                {views}
                            </span>
                        )}
                        {minutes > 0 && (
                            <span className={styles.chip}>
                                <IconClock/>
                                {t("Article.readTime", {count: minutes})}
                            </span>
                        )}
                        {documents > 0 && (
                            <span className={styles.chip}>
                                <IconDocs/>
                                {t("Article.documents", {count: documents})}
                            </span>
                        )}
                    </div>
                )}
                {children}
            </Container>
        </header>
    );
}
