import React, {useCallback, useEffect, useId, useLayoutEffect, useRef} from "react";
import {createPortal} from "react-dom";
import {useTranslation} from "react-i18next";
import {IconClose} from "./icons";
import {usePresence} from "./motion";
import styles from "./Modal.module.css";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Dialog oyna. document.body'ga portal qilinadi: .all-contrast (oq-qora rejimdagi filter) ichida
 * position: fixed ekranga emas, o'ramga nisbatan joylashib qolardi (CLAUDE.md). Oq-qora rejimda
 * grayscale overlay'ning o'ziga beriladi.
 * Ochiq paytda: orqa fon aylanmaydi, Tab oyna ichida aylanadi, Escape va fonga bosish yopadi,
 * yopilganda fokus oynani ochgan elementga qaytadi.
 *   title — oyna sarlavhasi (aria-labelledby); size: "md" | "lg" | "xl"; tone="dark" — to'q navy bosh qism
 * Ixtiyoriy (berilmasa oyna oddiy ko'rinishda qoladi):
 *   icon, eyebrow, meta — «feature» bosh qism: rangli fon, ikonka plitkasi, sarlavha ustida eyebrow, ostida meta
 *   headerExtra — bosh qism ostidagi qator (masalan, tablar); footer — pastki qator (aylanmaydi)
 *   contentKey — o'zgarsa mazmun yuqoriga qaytariladi (tab almashganda)
 * Mazmun aylantirilganda bosh qism soya oladi va pastki chetida o'qilgan qism chizig'i to'ladi (--progress, scaleX).
 * Ochilish va yopilish animatsiyali (usePresence): yopilayotganda oyna yana EXIT_MS DOM'da qoladi,
 * oxirgi sarlavha va mazmun saqlanadi (chaqiruvchi ularni null qilsa ham bo'sh oyna ko'rinmaydi).
 */
export function Modal({open, onClose, title, size = "lg", tone, icon, eyebrow, meta, headerExtra, footer, contentKey, children}) {
    const {t} = useTranslation();
    const titleId = useId();
    const panelRef = useRef(null);
    const bodyRef = useRef(null);
    const frame = useRef(0);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    const {mounted, closing} = usePresence(open);
    const props = {title, icon, eyebrow, meta, headerExtra, footer, children};
    const last = useRef(props);
    if (open) last.current = props;
    const shown = open ? props : last.current;
    const feature = Boolean(shown.icon || shown.eyebrow);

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

    // O'qish progressi va «aylantirilgan» holat — bir kadrda bir marta yoziladi
    const measure = useCallback(() => {
        const body = bodyRef.current;
        const panel = panelRef.current;
        if (!body || !panel) return;
        const max = body.scrollHeight - body.clientHeight;
        panel.style.setProperty("--progress", max > 0 ? (body.scrollTop / max).toFixed(3) : "0");
        if (body.scrollTop > 4) panel.dataset.scrolled = "";
        else delete panel.dataset.scrolled;
        // Uzun matnda feature bosh qism ixchamlashadi; gisterezis (48 / 8px) va «matn yetarlicha uzun» sharti
        // bosh qism kichrayib-kattalashib tebranmasligi uchun
        if (body.scrollTop > 48 && max > 160) panel.dataset.compact = "";
        else if (body.scrollTop < 8) delete panel.dataset.compact;
    }, []);

    const onScroll = useCallback(() => {
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(measure);
    }, [measure]);

    useLayoutEffect(() => {
        if (!mounted || !open) return;
        if (bodyRef.current) bodyRef.current.scrollTop = 0;
        measure();
    }, [mounted, open, contentKey, measure]);

    useEffect(() => () => cancelAnimationFrame(frame.current), []);

    if (!mounted) return null;

    return createPortal(
        <div className={`${styles.overlay} ${closing ? styles.closing : ""}`} aria-hidden={closing || undefined}
             onMouseDown={(e) => !closing && e.target === e.currentTarget && onClose()}>
            <div ref={panelRef} className={`${styles.panel} ${size === "md" ? styles.md : size === "xl" ? styles.xl : ""}`} role="dialog"
                 aria-modal="true" aria-labelledby={shown.title ? titleId : undefined} tabIndex={-1}
                 data-feature={feature || undefined} data-tone={tone}>
                <div className={styles.top}>
                    <div className={styles.head}>
                        {shown.icon && <span className={styles.icon} aria-hidden="true">{shown.icon}</span>}
                        <div className={styles.headText}>
                            {shown.eyebrow && <p className={styles.eyebrow}>{shown.eyebrow}</p>}
                            {shown.title && <h2 id={titleId} className={styles.title}>{shown.title}</h2>}
                            {shown.meta && <p className={styles.meta}>{shown.meta}</p>}
                        </div>
                        <button type="button" className={styles.close} onClick={onClose} aria-label={t("Common.close")}>
                            <IconClose/>
                        </button>
                    </div>
                    {shown.headerExtra && <div className={styles.headExtra}>{shown.headerExtra}</div>}
                    <span className={styles.progress} aria-hidden="true"/>
                </div>
                <div ref={bodyRef} className={styles.body} onScroll={onScroll}>{shown.children}</div>
                {shown.footer && <div className={styles.foot}>{shown.footer}</div>}
            </div>
        </div>,
        document.body
    );
}
