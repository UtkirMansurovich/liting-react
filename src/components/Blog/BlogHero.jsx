import React, {useRef} from "react";
import {Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {Container} from "../../ui";
import {useCardTilt, useInViewOnce, useProgress} from "../../ui/motion";
import {formatDate, isoDate} from "../../utills/lang";
import {LOGO_SRC} from "../Header/siteInfo";
import styles from "./BlogHero.module.css";

/** Sanoq: yakuniy qiymat joyni oldindan egallaydi (ko'rinmas), ekran o'quvchiga faqat yakuniy son. */
function CountUp({value, run}) {
    const progress = useProgress(run);
    return (
        <span className={styles.count}>
            <span className={styles.countGhost} aria-hidden="true">{value}</span>
            <span className={styles.countLive} aria-hidden="true">{Math.round(value * progress)}</span>
            <span className={styles.srOnly}>{value}</span>
        </span>
    );
}

/**
 * Yangiliklar ro'yxati sarlavhasi (to'q «muqova»): breadcrumbs, h1, sanoqlar (jami material, sahifalar,
 * oxirgi nashr), fonda eng so'nggi yozuv rasmi (xira, duoton, sekin Ken Burns) va chizma to'ri;
 * ≥992px o'ngda oxirgi 3 yozuv rasmlaridan 3D «to'plam» (kursorga egiladi, hover'da yoyiladi).
 *   images — [{src, backdrop}] (0–3 ta; backdrop — xira fon uchun kichik nusxa); total, pageCount — API'dan; latest — eng so'nggi sana.
 */
export function BlogHero({crumbs, title, total, pageCount, latest, images = [], breadcrumbLabel, lang}) {
    const {t} = useTranslation();
    const ref = useRef(null);
    const inView = useInViewOnce(ref);
    const tilt = useCardTilt();
    const backdrop = images[0]?.backdrop || images[0]?.src;

    return (
        <header ref={ref} className={styles.hero} data-inview={inView || undefined}>
            {backdrop && <span className={styles.backdrop} aria-hidden="true" style={{"--bg": `url("${backdrop}")`}}/>}
            <span className={styles.shade} aria-hidden="true"/>
            <span className={styles.grid} aria-hidden="true"/>
            <span className={styles.glow} aria-hidden="true"/>

            <Container className={styles.inner}>
                <div className={styles.text}>
                    {crumbs.length > 0 && (
                        <nav aria-label={breadcrumbLabel}>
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

                    <p className={styles.eyebrow}>
                        <span className={styles.pulse} aria-hidden="true"/>
                        {t("BlogList.eyebrow")}
                    </p>
                    {title
                        ? <h1 className={styles.title}>{title}</h1>
                        : <div className={styles.titleSkeleton} aria-hidden="true"/>}

                    <dl className={styles.stats}>
                        <div className={styles.stat}>
                            <dt>{t("BlogList.total")}</dt>
                            <dd>{total > 0 ? <CountUp value={total} run={inView}/> : "—"}</dd>
                        </div>
                        {pageCount > 1 && (
                            <div className={styles.stat}>
                                <dt>{t("BlogList.pages")}</dt>
                                <dd><CountUp value={pageCount} run={inView}/></dd>
                            </div>
                        )}
                        {latest && (
                            <div className={styles.stat}>
                                <dt>{t("BlogList.latest")}</dt>
                                <dd><time dateTime={isoDate(latest)} className={styles.date}>{formatDate(latest, lang)}</time></dd>
                            </div>
                        )}
                    </dl>
                </div>

                <div className={styles.stackWrap} aria-hidden="true">
                    <div className={styles.stack} {...tilt}>
                        {[0, 1, 2].map((i) => (
                            <span key={i} className={styles.sheet} style={{"--i": i}}>
                                {images[i]?.src
                                    ? <img src={images[i].src} alt="" width="360" height="240" decoding="async"/>
                                    : <span className={styles.sheetEmpty} style={{"--mark-url": `url(${LOGO_SRC})`}}/>}
                            </span>
                        ))}
                        <span className={styles.stackGlare}/>
                    </div>
                </div>
            </Container>
        </header>
    );
}
