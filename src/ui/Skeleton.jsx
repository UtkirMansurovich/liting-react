import React from "react";
import {useTranslation} from "react-i18next";
import styles from "./Skeleton.module.css";

/**
 * Yuklanish skeletlari: ma'lumot kelguncha kontentning «xira nusxasi» (sahifa sakramasin). Har bo'limga o'z shakli:
 * oddiy kartochka, yangilik kartochkasi (NewsCard), bosh sahifadagi yangiliklar (katta kartochka + qatorlar),
 * laboratoriya (3D aylanuvchi halqa), hamkorlar (iqtibos + orbita), maqola. Ustidan qiya yorug'lik o'tadi,
 * kartochkalar yengil «nafas oladi»; 8 soniyadan keyin «internet sekin» yozuvi (CSS kechikishi).
 * Shimmer faqat transform bilan; reduced motion va oq-qora rejimda harakatsiz.
 * Ekran o'quvchi uchun: o'ram role="status" + «Yuklanmoqda» matni, shakllar aria-hidden.
 */
export function Skeleton({width, height = "1em", radius, className = "", style}) {
    return (
        <span className={`${styles.bone} ${className}`} aria-hidden="true"
              style={{width, height, borderRadius: radius, ...style}}/>
    );
}

/** role="status" o'rami: ekran o'quvchi matni va kechikib chiqadigan «internet sekin» yozuvi. */
function Status({label, className = "", children, style}) {
    const {t} = useTranslation();
    return (
        <div role="status" className={`${styles.status} ${className}`} style={style}>
            <span className={styles.srOnly}>{label || t("Common.loading")}</span>
            {children}
            <p className={styles.slow} aria-hidden="true">{t("Common.slow")}</p>
        </div>
    );
}

const Lines = ({widths, height = "0.8rem"}) => (
    <div className={styles.lines}>
        {widths.map((w, i) => <Skeleton key={i} width={w} height={height}/>)}
    </div>
);

/** Card shaklidagi skelet: rasm 16:10, meta, sarlavha (2 qator), anons (3 qator). */
export function SkeletonCard({image = true}) {
    return (
        <div className={styles.card} aria-hidden="true">
            {image && <span className={`${styles.bone} ${styles.media}`}/>}
            <div className={styles.body}>
                <Skeleton width="34%" height="1.25rem" radius="var(--radius-full)"/>
                <Lines widths={["92%", "68%"]} height="1.25rem"/>
                <Lines widths={["100%", "96%", "58%"]}/>
            </div>
        </div>
    );
}

/** NewsCard shakli: rasm ustida shisha sana varag'i, sarlavha, pastda ko'rishlar va strelka doirasi. */
export function SkeletonNewsCard() {
    return (
        <div className={`${styles.card} ${styles.news}`} aria-hidden="true">
            <span className={`${styles.bone} ${styles.media}`}>
                <span className={styles.dateTile}/>
            </span>
            <div className={styles.body}>
                <Lines widths={["94%", "72%"]} height="1.2rem"/>
                <Lines widths={["100%", "64%"]}/>
                <div className={styles.metaRow}>
                    <Skeleton width="5rem" height="0.8rem" radius="var(--radius-full)"/>
                    <Skeleton width="40px" height="40px" radius="50%"/>
                </div>
            </div>
        </div>
    );
}

/** Kartochkalar to'ri skeleti (Card shakli). */
export function SkeletonGrid({count = 6, min = "300px", label, className = ""}) {
    return (
        <Status label={label} className={className}>
            <ul className={styles.grid} style={{"--grid-min": min}} aria-hidden="true">
                {Array.from({length: count}, (_, i) => <li key={i} style={{"--i": i}}><SkeletonCard/></li>)}
            </ul>
        </Status>
    );
}

/** Yangiliklar to'ri skeleti (BlogList, qidiruv, «Boshqa yangiliklar»): NewsCard shaklida. */
export function SkeletonNewsGrid({count = 6, min = "300px", label, className = ""}) {
    return (
        <Status label={label} className={className}>
            <ul className={styles.grid} style={{"--grid-min": min}} aria-hidden="true">
                {Array.from({length: count}, (_, i) => <li key={i} style={{"--i": i}}><SkeletonNewsCard/></li>)}
            </ul>
        </Status>
    );
}

/** Bosh sahifadagi ScrollRow qatori skeleti: ScrollRow «md» bilan bir xil kenglikdagi kartochkalar. */
export function SkeletonRow({count = 3, label, news = false}) {
    return (
        <Status label={label}>
            <RowBones count={count} news={news}/>
        </Status>
    );
}

const RowBones = ({count = 3, news = false, className = ""}) => (
    <ul className={`${styles.row} ${className}`} aria-hidden="true">
        {Array.from({length: count}, (_, i) => (
            <li key={i} style={{"--i": i}}>{news ? <SkeletonNewsCard/> : <SkeletonCard/>}</li>
        ))}
    </ul>
);

/**
 * Bosh sahifadagi yangiliklar: ≥992px katta foto kartochka + 4 ixcham qator (NewsSection'ning editorial
 * tartibi), undan kichikda — kartochkalar qatori.
 */
export function SkeletonEditorial({label}) {
    return (
        <Status label={label}>
            <div className={styles.editorial} aria-hidden="true">
                <div className={`${styles.card} ${styles.lead}`}>
                    <span className={`${styles.bone} ${styles.leadMedia}`}>
                        <span className={styles.dateTile}/>
                    </span>
                    <div className={styles.body}>
                        <Lines widths={["88%", "60%"]} height="1.5rem"/>
                        <Lines widths={["100%", "92%"]}/>
                    </div>
                </div>
                <ul className={styles.compactList}>
                    {[0, 1, 2, 3].map((i) => (
                        <li key={i} className={styles.compact} style={{"--i": i + 1}}>
                            <span className={`${styles.bone} ${styles.thumb}`}/>
                            <Lines widths={["40%", "95%", "70%"]}/>
                            <Skeleton width="36px" height="36px" radius="50%"/>
                        </li>
                    ))}
                </ul>
            </div>
            <RowBones count={3} news className={styles.mobileOnly}/>
        </Status>
    );
}

/** Laboratoriya: ≥992px 3D halqada sekin aylanadigan bo'sh kartochkalar, undan kichikda — qator. */
export function SkeletonRing({count = 6, label}) {
    return (
        <Status label={label}>
            <div className={styles.ringStage} aria-hidden="true">
                <div className={styles.ring} style={{"--count": count}}>
                    {Array.from({length: count}, (_, i) => (
                        <span key={i} className={styles.ringCard} style={{"--i": i}}>
                            <span className={`${styles.bone} ${styles.ringMedia}`}/>
                            <Lines widths={["70%", "45%"]}/>
                        </span>
                    ))}
                </div>
                <span className={styles.ringFloor}/>
            </div>
            <RowBones count={3} className={styles.mobileOnly}/>
        </Status>
    );
}

/** Hamkorlar: iqtibos kartochkasi + ≥992px qiyshiq orbitada aylanadigan avatarlar (o'rtada logo o'rni). */
export function SkeletonOrbit({count = 7, label}) {
    return (
        <Status label={label}>
            <div className={styles.orbitLayout} aria-hidden="true">
                <div className={`${styles.card} ${styles.quote}`}>
                    <Skeleton width="3rem" height="2.4rem" radius="var(--radius-md)"/>
                    <Lines widths={["100%", "97%", "94%", "62%"]} height="1.05rem"/>
                    <div className={styles.author}>
                        <Skeleton width="52px" height="52px" radius="50%"/>
                        <Lines widths={["9rem", "6rem"]}/>
                    </div>
                </div>
                <div className={styles.orbit}>
                    <span className={styles.orbitCore}/>
                    <div className={styles.orbitRing}>
                        {Array.from({length: count}, (_, i) => (
                            <span key={i} className={styles.orbitDot} style={{"--a": `${(360 / count) * i}deg`}}>
                                <span className={styles.bone}/>
                            </span>
                        ))}
                    </div>
                </div>
                <div className={`${styles.avatars} ${styles.mobileOnly}`}>
                    {Array.from({length: 5}, (_, i) => <Skeleton key={i} width="48px" height="48px" radius="50%"/>)}
                </div>
            </div>
        </Status>
    );
}

/** Maqola skeleti: muqova rasmi va matn paragraflari. coverClassName — haqiqiy muqova joylashuvi (margin). */
export function SkeletonArticle({cover = true, coverClassName = ""}) {
    return (
        <Status className={styles.article}>
            {cover && <span className={`${styles.bone} ${styles.cover} ${coverClassName}`} aria-hidden="true"/>}
            <div className={styles.readerBar} aria-hidden="true">
                <Skeleton width="14rem" height="0.8rem" radius="var(--radius-full)"/>
                <Skeleton width="7rem" height="38px" radius="var(--radius-full)"/>
            </div>
            {[0, 1, 2].map((p) => (
                <div key={p} className={styles.lines} aria-hidden="true" style={{"--i": p}}>
                    <Skeleton width="100%"/>
                    <Skeleton width="97%"/>
                    <Skeleton width="99%"/>
                    <Skeleton width={p === 1 ? "45%" : "72%"}/>
                </div>
            ))}
        </Status>
    );
}
