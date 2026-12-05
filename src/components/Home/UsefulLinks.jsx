import React, {useEffect, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {Section} from "../../ui";
import {IconArrowRight} from "../../ui/icons";
import {useCardTilt, useInViewOnce} from "../../ui/motion";
import {pickStatic, useLang} from "../../utills/lang";
import {UsefulResourcesData} from "../UsefulResourcesData";
import VisitorsPanel from "./Visitors";
import styles from "./UsefulLinks.module.css";

// Katta (featured) kartochkalar birinchi
const RESOURCES = [...UsefulResourcesData.filter((r) => r.featured), ...UsefulResourcesData.filter((r) => !r.featured)];

const hostOf = (url) => {
    try {
        return new URL(url).hostname.replace(/^www\./, "");
    } catch {
        return null;
    }
};

const tintCache = new Map();

/**
 * Logotipning asosiy rangi (canvas'da 32×32 ga kichraytirib, to'yingan piksellar o'rtachasi; oq/qora/shaffof
 * hisobga olinmaydi). Ranglar kodga yozilmaydi — kartochka foni, porlash va soya shu --tint'dan (oq-qora rejimda
 * CSS uni token bilan almashtiradi). Logotiplar sayt o'zida (same-origin), shuning uchun canvas «ifloslanmaydi».
 */
function useLogoTint(src) {
    const [tint, setTint] = useState(() => tintCache.get(src) ?? null);
    useEffect(() => {
        if (tintCache.has(src)) {
            setTint(tintCache.get(src));
            return undefined;
        }
        let alive = true;
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
            let color = null;
            try {
                const size = 32;
                const canvas = document.createElement("canvas");
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext("2d", {willReadFrequently: true});
                ctx.drawImage(img, 0, 0, size, size);
                const d = ctx.getImageData(0, 0, size, size).data;
                let r = 0;
                let g = 0;
                let b = 0;
                let weight = 0;
                for (let i = 0; i < d.length; i += 4) {
                    if (d[i + 3] < 128) continue;
                    const max = Math.max(d[i], d[i + 1], d[i + 2]);
                    const min = Math.min(d[i], d[i + 1], d[i + 2]);
                    const light = (max + min) / 510;
                    if (light > 0.93 || light < 0.07) continue;
                    const w = ((max - min) / 255) ** 2 + 0.01; // to'yingan piksellar ustun
                    r += d[i] * w;
                    g += d[i + 1] * w;
                    b += d[i + 2] * w;
                    weight += w;
                }
                if (weight > 0) color = `rgb(${Math.round(r / weight)} ${Math.round(g / weight)} ${Math.round(b / weight)})`;
            } catch {
                color = null;
            }
            tintCache.set(src, color);
            if (alive) setTint(color);
        };
        img.src = src;
        return () => {
            alive = false;
        };
    }, [src]);
    return tint;
}

/** Manba kartochkasi: logotip rangida, 3D egiladi, logotip plastinkasi chuqurlikda, hover'da chegara bo'ylab nur aylanadi. */
function ResourceCard({item, lang, index}) {
    const tilt = useCardTilt();
    const tint = useLogoTint(item.logo);
    const href = pickStatic(item, "link", lang);
    const host = hostOf(href);
    const name = pickStatic(item, "name", lang);
    const desc = item.featured ? pickStatic(item, "desc", lang) : null;
    return (
        <li className={styles.item} data-featured={item.featured || undefined} style={{"--i": index}}>
            <a href={href} className={styles.card} target="_blank" rel="noopener noreferrer" title={name}
               style={tint ? {"--tint": tint} : undefined} {...tilt}>
                <span className={styles.beam} aria-hidden="true"/>
                <span className={styles.glare} aria-hidden="true"/>
                <span className={styles.plate}>
                    <span className={styles.plateGlow} aria-hidden="true"/>
                    <img src={item.logo} alt="" loading="lazy" decoding="async"/>
                </span>
                <span className={styles.text}>
                    <span className={styles.name}>{name}</span>
                    {desc && <span className={styles.desc}>{desc}</span>}
                </span>
                <span className={styles.meta}>
                    {host && <span className={styles.host}>{host}</span>}
                    <span className={styles.go} aria-hidden="true"><IconArrowRight size={14}/></span>
                </span>
            </a>
        </li>
    );
}

/**
 * Yakuniy ekran: chapda «Foydali manbalar» (UsefulResourcesData.js; bento — 2 ta katta featured + 4 ta kichik,
 * har biri o'z logotipi rangida), o'ngda to'q «Tashriflar» paneli (Visitors.jsx). Bir ekran balandligida.
 */
export default function UsefulLinks() {
    const {t} = useTranslation();
    const lang = useLang();
    const wrapRef = useRef(null);
    const inView = useInViewOnce(wrapRef);
    return (
        <Section id="resources" className={styles.section} aria-labelledby="home-resources-title">
            <span className={styles.mesh} aria-hidden="true"/>
            <div ref={wrapRef} className={styles.layout} data-inview={inView || undefined}>
                <div className={styles.links}>
                    <header>
                        <h2 id="home-resources-title" className={styles.title}>{t("UsefulResources.title")}</h2>
                        <p className={styles.lead}>{t("UsefulResources.lead")}</p>
                    </header>
                    <ul className={styles.grid}>
                        {RESOURCES.map((item, i) => (
                            <ResourceCard key={item.id} item={item} lang={lang} index={i}/>
                        ))}
                    </ul>
                </div>
                <div className={styles.visitors}>
                    <VisitorsPanel run={inView}/>
                </div>
            </div>
        </Section>
    );
}
