import React, {useEffect, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {IconArrowLeft} from "../../ui/icons";
import {IconCheck, IconShare, ShareButtons, pageUrl, useCopyLink} from "./Share";
import styles from "./ReadingRail.module.css";

// Ixcham sticky header balandligi: o'qish chizig'i shu chiziq ostida turadi va hisob shundan boshlanadi
const HEADER = 60;

/**
 * Maqolani o'qish jarayoni: header ostida ingichka chiziq (scaleX), ≥1200px chapda yopishqoq panel
 * (orqaga havola, o'qilgan foiz halqasi, ulashish), <1200px pastki chapda «Ulashish» tugmasi
 * (tizim oynasi, bo'lmasa havolani nusxalaydi). Foiz targetRef (maqola matni ustuni) bo'yicha hisoblanadi;
 * qiymat React state'siz, to'g'ridan-to'g'ri CSS o'zgaruvchisiga (--p) yoziladi — scroll'da qayta render yo'q.
 * Fixed elementlar document.body'ga portal qilinadi (.all-contrast filter'i ichida qolmasin).
 */
export function ReadingRail({targetRef, title, backTo, backLabel}) {
    const {t} = useTranslation();
    const barRef = useRef(null);
    const railRef = useRef(null);
    const fabRef = useRef(null);
    const percentRef = useRef(null);
    const [native, setNative] = useState(false);
    const [copied, copy] = useCopyLink();

    useEffect(() => setNative(typeof navigator.share === "function"), []);

    useEffect(() => {
        let frame = 0;
        const update = () => {
            frame = 0;
            const el = targetRef.current;
            if (!el) return;
            const rect = el.getBoundingClientRect();
            const visible = window.innerHeight - HEADER;
            const span = rect.height - visible;
            const p = span > 0
                ? Math.min(1, Math.max(0, (HEADER - rect.top) / span))
                : (rect.bottom <= window.innerHeight ? 1 : 0);
            const value = p.toFixed(4);
            [barRef, railRef, fabRef].forEach((ref) => ref.current?.style.setProperty("--p", value));
            if (percentRef.current) percentRef.current.textContent = `${Math.round(p * 100)}%`;
            if (fabRef.current) {
                // Sarlavha ko'rinib turganda va maqola tugagach (oxiridagi kartochkada tugmalar bor) yashirin
                if (rect.top < HEADER && p < 0.98) fabRef.current.dataset.visible = "";
                else delete fabRef.current.dataset.visible;
            }
        };
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
        update();
        window.addEventListener("scroll", onScroll, {passive: true});
        window.addEventListener("resize", onScroll);
        // Matn, rasmlar yuklanib balandlik o'zgarsa ham qayta hisoblanadi
        const observer = typeof ResizeObserver === "function" ? new ResizeObserver(onScroll) : null;
        if (targetRef.current) observer?.observe(targetRef.current);
        return () => {
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
            observer?.disconnect();
            cancelAnimationFrame(frame);
        };
    }, [targetRef]);

    const shareNative = () => {
        if (native) navigator.share({title: title || document.title, url: pageUrl()}).catch(() => {});
        else copy();
    };

    return (
        <>
            {createPortal(<div ref={barRef} className={styles.bar} aria-hidden="true"/>, document.body)}

            <div ref={railRef} className={styles.rail}>
                {backTo && (
                    <Link to={backTo} className={styles.back} aria-label={backLabel} title={backLabel}>
                        <IconArrowLeft size={18}/>
                    </Link>
                )}
                <div className={styles.ring} title={t("Article.progress")} aria-hidden="true">
                    <svg viewBox="0 0 48 48" width="52" height="52">
                        <circle className={styles.ringTrack} cx="24" cy="24" r="21" pathLength="100"/>
                        <circle className={styles.ringFill} cx="24" cy="24" r="21" pathLength="100"/>
                    </svg>
                    <span ref={percentRef} className={styles.percent}>0%</span>
                </div>
                <span className={styles.divider} aria-hidden="true"/>
                <ShareButtons title={title} layout="column"/>
            </div>

            {createPortal(
                <button ref={fabRef} type="button" className={styles.fab} onClick={shareNative}
                        data-copied={copied || undefined}>
                    <span className={styles.fabRing} aria-hidden="true"/>
                    {copied ? <IconCheck/> : <IconShare/>}
                    <span aria-live="polite">{copied ? t("Article.copied") : t("Article.share")}</span>
                </button>,
                document.body,
            )}
        </>
    );
}
