import React, {useEffect, useId, useRef} from "react";
import {createPortal} from "react-dom";
import {useTranslation} from "react-i18next";
import {IconClose} from "./icons";
import styles from "./Modal.module.css";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Dialog oyna. document.body'ga portal qilinadi: .all-contrast (oq-qora rejimdagi filter) ichida
 * position: fixed ekranga emas, o'ramga nisbatan joylashib qolardi (CLAUDE.md). Oq-qora rejimda
 * grayscale overlay'ning o'ziga beriladi.
 * Ochiq paytda: orqa fon aylanmaydi, Tab oyna ichida aylanadi, Escape va fonga bosish yopadi,
 * yopilganda fokus oynani ochgan elementga qaytadi.
 *   title — oyna sarlavhasi (aria-labelledby); size: "md" | "lg"
 */
export function Modal({open, onClose, title, size = "lg", children}) {
    const {t} = useTranslation();
    const titleId = useId();
    const panelRef = useRef(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    useEffect(() => {
        if (!open) return undefined;
        const html = document.documentElement;
        const body = document.body;
        const previous = [html.style.overflow, body.style.overflow];
        html.style.overflow = "hidden";
        body.style.overflow = "hidden";
        const returnTo = document.activeElement;
        panelRef.current?.focus();

        const onKeyDown = (e) => {
            if (e.key === "Escape") {
                e.preventDefault();
                onCloseRef.current();
                return;
            }
            if (e.key !== "Tab" || !panelRef.current) return;
            const focusable = [...panelRef.current.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
            if (!focusable.length) {
                e.preventDefault();
                return;
            }
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (e.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        };
        document.addEventListener("keydown", onKeyDown);

        return () => {
            document.removeEventListener("keydown", onKeyDown);
            html.style.overflow = previous[0];
            body.style.overflow = previous[1];
            if (returnTo instanceof HTMLElement) returnTo.focus();
        };
    }, [open]);

    if (!open) return null;

    return createPortal(
        <div className={styles.overlay} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div ref={panelRef} className={`${styles.panel} ${size === "md" ? styles.md : ""}`} role="dialog"
                 aria-modal="true" aria-labelledby={title ? titleId : undefined} tabIndex={-1}>
                <div className={styles.head}>
                    {title && <h2 id={titleId} className={styles.title}>{title}</h2>}
                    <button type="button" className={styles.close} onClick={onClose} aria-label={t("Common.close")}>
                        <IconClose/>
                    </button>
                </div>
                <div className={styles.body}>{children}</div>
            </div>
        </div>,
        document.body
    );
}
