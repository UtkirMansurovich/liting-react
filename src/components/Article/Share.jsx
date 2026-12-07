import React, {useEffect, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {IconFacebook, IconTelegram} from "../Header/icons";
import styles from "./Share.module.css";

export const IconLink = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/>
        <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>
    </svg>
);
export const IconCheck = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>
);
export const IconShare = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/>
        <path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/>
    </svg>
);

/** Joriy sahifa manzili (til prefiksi va o'qiladigan nom bilan); sahifa ichidagi #hash tashlanadi. */
export const pageUrl = () => window.location.href.split("#")[0];

async function copyText(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        // Eski brauzer yoki http: vaqtinchalik textarea
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        let ok = false;
        try {
            ok = document.execCommand("copy");
        } catch { /* ignore */ }
        area.remove();
        return ok;
    }
}

/** Havolani nusxalash: «nusxalandi» holati 2 s, aria-live orqali e'lon qilinadi. */
export function useCopyLink() {
    const [copied, setCopied] = useState(false);
    const timer = useRef(0);
    useEffect(() => () => clearTimeout(timer.current), []);
    const copy = async () => {
        if (!(await copyText(pageUrl()))) return;
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 2000);
    };
    return [copied, copy];
}

/**
 * Ulashish tugmalari: Telegram, Facebook, havolani nusxalash (+ telefonda tizimning «Ulashish» oynasi).
 *   layout — "column" (yon panel, faqat ikonkalar) | "row" (maqola oxiri, yozuvli)
 */
export function ShareButtons({title, layout = "row", className = ""}) {
    const {t} = useTranslation();
    const [copied, copy] = useCopyLink();
    const [native, setNative] = useState(false);
    useEffect(() => setNative(typeof navigator.share === "function"), []);

    // Manzil har renderda o'qiladi: useCanonicalPath almashtirgandan keyin ham to'g'ri havola
    const url = encodeURIComponent(pageUrl());
    const text = encodeURIComponent(title || document.title);
    const withText = layout === "row";

    return (
        <div className={`${styles.share} ${className}`} data-layout={layout}>
            <a className={styles.button} data-net="telegram" href={`https://t.me/share/url?url=${url}&text=${text}`}
               target="_blank" rel="noopener noreferrer"
               aria-label={t("Article.shareTelegram")} title={withText ? undefined : t("Article.shareTelegram")}>
                <IconTelegram/>
                {withText && <span>Telegram</span>}
            </a>
            <a className={styles.button} data-net="facebook" href={`https://www.facebook.com/sharer/sharer.php?u=${url}`}
               target="_blank" rel="noopener noreferrer"
               aria-label={t("Article.shareFacebook")} title={withText ? undefined : t("Article.shareFacebook")}>
                <IconFacebook/>
                {withText && <span>Facebook</span>}
            </a>
            <button type="button" className={styles.button} data-copied={copied || undefined} onClick={copy}
                    aria-label={t("Article.copyLink")} title={withText ? undefined : t("Article.copyLink")}>
                {copied ? <IconCheck/> : <IconLink/>}
                {withText && <span>{copied ? t("Article.copied") : t("Article.copyLink")}</span>}
            </button>
            {withText && native && (
                <button type="button" className={styles.button} data-net="native"
                        onClick={() => navigator.share({title: title || document.title, url: pageUrl()}).catch(() => {})}>
                    <IconShare/>
                    <span>{t("Article.share")}</span>
                </button>
            )}
            <span className={styles.srOnly} aria-live="polite">{copied ? t("Article.copied") : ""}</span>
        </div>
    );
}
