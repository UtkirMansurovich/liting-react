import React, {useEffect, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {useTranslation} from "react-i18next";
import {IconChevronLeft, IconChevronRight, IconClose} from "../../ui/icons";
import {usePresence} from "../../ui/motion";
import styles from "./Lightbox.module.css";

const SWIPE = 50;

/**
 * To'liq ekranli rasm galereyasi: ‹ › tugmalari, ←/→ Home/End, telefonda surish, «3 / 7» hisoblagich,
 * pastda kichik rasmlar qatori. Escape va fonga bosish yopadi, Tab oyna ichida aylanadi, yopilganda fokus
 * ochgan elementga qaytadi. document.body'ga portal (oq-qora rejimda grayscale o'zida).
 *   images — [{src, alt}], index — ochiq rasm (null — yopiq), onIndex(n), onClose()
 */
export function Lightbox({images, index, onIndex, onClose}) {
    const {t} = useTranslation();
    const open = index != null && images.length > 0;
    const {mounted, closing} = usePresence(open);
    const last = useRef({images, index: 0});
    if (open) last.current = {images, index};
    const shown = open ? {images, index} : last.current;
    const dialogRef = useRef(null);
    const closeRef = useRef(null);
    const thumbsRef = useRef(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    const [dir, setDir] = useState(1);
    const count = shown.images.length;

    const go = (n) => {
        const next = (n + count) % count;
        setDir(n < shown.index ? -1 : 1);
        onIndex(next);
    };
    const goRef = useRef(go);
    goRef.current = go;

    useEffect(() => {
        if (!open) return undefined;
        const html = document.documentElement;
        const previous = [html.style.overflow, document.body.style.overflow];
        html.style.overflow = "hidden";
        document.body.style.overflow = "hidden";
        const returnTo = document.activeElement;
        closeRef.current?.focus();

        const onKeyDown = (e) => {
            const i = last.current.index;
            if (e.key === "Escape") {
                e.preventDefault();
                onCloseRef.current();
            } else if (e.key === "ArrowRight") {
                e.preventDefault();
                goRef.current(i + 1);
            } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                goRef.current(i - 1);
            } else if (e.key === "Home") {
                e.preventDefault();
                goRef.current(0);
            } else if (e.key === "End") {
                e.preventDefault();
                goRef.current(last.current.images.length - 1);
            } else if (e.key === "Tab" && dialogRef.current) {
                const focusable = [...dialogRef.current.querySelectorAll("button")].filter((el) => el.offsetParent !== null);
                if (!focusable.length) return;
                const first = focusable[0];
                const end = focusable[focusable.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    end.focus();
                } else if (!e.shiftKey && document.activeElement === end) {
                    e.preventDefault();
                    first.focus();
                }
            }
        };
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            html.style.overflow = previous[0];
            document.body.style.overflow = previous[1];
            if (returnTo && typeof returnTo.focus === "function") returnTo.focus({preventScroll: true});
        };
    }, [open]);

    // Joriy kichik rasm ko'rinib tursin
    // Qo'shni (oldingi va keyingi) rasmlar oldindan yuklanadi — ‹ › bosilganda darhol chiqadi
    useEffect(() => {
        if (!open || images.length < 2) return;
        [index + 1, index - 1].forEach((n) => {
            const src = images[(n + images.length) % images.length]?.src;
            if (src) {
                const img = new Image();
                img.decoding = "async";
                img.src = src;
            }
        });
    }, [open, index, images]);

    useEffect(() => {
        if (!open) return;
        const thumb = thumbsRef.current?.children[index];
        thumb?.scrollIntoView({block: "nearest", inline: "center", behavior: "smooth"});
    }, [open, index]);

    // Surish (sensor va sichqoncha): gorizontal siljish SWIPE'dan katta bo'lsa — keyingi/oldingi
    const start = useRef(null);
    const onPointerDown = (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        start.current = {x: e.clientX, y: e.clientY};
    };
    const onPointerUp = (e) => {
        const from = start.current;
        start.current = null;
        if (!from || count < 2) return;
        const dx = e.clientX - from.x;
        if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(e.clientY - from.y)) go(shown.index + (dx < 0 ? 1 : -1));
    };

    if (!mounted) return null;
    const image = shown.images[shown.index] || shown.images[0];
    const many = count > 1;

    return createPortal(
        <div className={styles.overlay} data-closing={closing || undefined}
             onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div ref={dialogRef} className={styles.dialog} role="dialog" aria-modal="true"
                 aria-label={t("Article.gallery")}>
                <div className={styles.top}>
                    <span className={styles.counter} aria-live="polite">
                        <span className={styles.srOnly}>{t("Article.gallery")}: </span>
                        {shown.index + 1} / {count}
                    </span>
                    <button ref={closeRef} type="button" className={styles.close} onClick={onClose}
                            aria-label={t("Common.close")}>
                        <IconClose size={22}/>
                    </button>
                </div>

                <div className={styles.stage} onPointerDown={onPointerDown} onPointerUp={onPointerUp}
                     onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
                    <figure key={shown.index} className={styles.figure} style={{"--dir": dir}}>
                        <img src={image?.src} alt={image?.alt || ""} draggable="false" decoding="async"/>
                        {image?.alt && <figcaption>{image.alt}</figcaption>}
                    </figure>
                    {many && (
                        <>
                            <button type="button" className={styles.nav} data-side="prev"
                                    onClick={() => go(shown.index - 1)} aria-label={t("Common.prev")}>
                                <IconChevronLeft size={26}/>
                            </button>
                            <button type="button" className={styles.nav} data-side="next"
                                    onClick={() => go(shown.index + 1)} aria-label={t("Common.next")}>
                                <IconChevronRight size={26}/>
                            </button>
                        </>
                    )}
                </div>

                {many && (
                    <div ref={thumbsRef} className={styles.thumbs}>
                        {shown.images.map((item, i) => (
                            <button key={`${item.src}-${i}`} type="button" className={styles.thumb}
                                    aria-pressed={i === shown.index} aria-label={`${i + 1} / ${count}`}
                                    onClick={() => go(i)}>
                                <img src={item.src} alt="" loading="lazy" decoding="async" draggable="false"/>
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>,
        document.body,
    );
}
