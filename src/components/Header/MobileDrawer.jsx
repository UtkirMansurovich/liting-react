import React, {useEffect, useRef} from "react";
import {createPortal} from "react-dom";
import {Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {MenuList} from "./MenuTree";
import {Skeleton} from "../../ui/Skeleton";
import {A11yControls, LanguageButtons} from "./Controls";
import {ContactLinks, LOGO_SRC, SocialLinks} from "./siteInfo";
import BrandLockup from "../Brand/BrandLockup";
import {IconClose, IconSearch} from "./icons";
import {usePresence} from "../../ui/motion";
import styles from "./MobileDrawer.module.css";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Mobil/planshet menyusi: to'liq ekranli dialog. document.body'ga portal qilinadi — oq-qora rejimdagi
 * .all-contrast (filter) ichida position: fixed ekranga emas, o'ramga nisbatan joylashib qolardi.
 * Ochiq paytda: orqa fon scroll bo'lmaydi, Tab dialog ichida aylanadi, Escape yopadi, fokus
 * hamburger tugmasiga qaytadi. O'ngdan kirib, o'ngga chiqib yopiladi (usePresence).
 */
export function MobileDrawer({id, open, onClose, onNavigate, items, lang, returnFocusRef, onOpenSearch}) {
    const {t} = useTranslation();
    const panelRef = useRef(null);
    const closeRef = useRef(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    const {mounted, closing} = usePresence(open);

    useEffect(() => {
        if (!open) return undefined;
        const html = document.documentElement;
        const body = document.body;
        const previous = [html.style.overflow, body.style.overflow];
        html.style.overflow = "hidden";
        body.style.overflow = "hidden";
        const returnTo = returnFocusRef?.current;
        closeRef.current?.focus();

        const onKeyDown = (e) => {
            if (e.key === "Escape") {
                e.preventDefault();
                onCloseRef.current();
                return;
            }
            if (e.key !== "Tab" || !panelRef.current) return;
            const focusable = [...panelRef.current.querySelectorAll(FOCUSABLE)]
                .filter((el) => el.offsetParent !== null);
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (e.shiftKey && (document.activeElement === first || !panelRef.current.contains(document.activeElement))) {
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
            if (returnTo && document.contains(returnTo)) returnTo.focus({preventScroll: true});
        };
    }, [open, returnFocusRef]);

    if (!mounted) return null;

    return createPortal(
        <div id={id} ref={panelRef} className={`${styles.drawer} ${closing ? styles.closing : ""}`} role="dialog"
             aria-modal="true" aria-label={t("Header.menu")} aria-hidden={closing || undefined}>
            <div className={styles.top}>
                <Link to="/" className={styles.logo} onClick={onNavigate}>
                    <img src={LOGO_SRC} alt="" width="168" height="145"/>
                    <span className={styles.srOnly}>{t("Title")}</span>
                    <BrandLockup/>
                </Link>
                <button ref={closeRef} type="button" className={styles.close} onClick={onClose} aria-label={t("Header.closeMenu")}>
                    <IconClose size={24}/>
                </button>
            </div>

            <div className={styles.body}>
                {/* Qidiruv maydoniga o'xshash tugma: drawer yopilib, qidiruv oynasi (SearchPalette) ochiladi */}
                <button type="button" className={styles.searchTrigger} aria-haspopup="dialog" onClick={onOpenSearch}>
                    <IconSearch size={20}/>
                    <span>{t("Search.placeholder")}</span>
                </button>

                <nav aria-label={t("Header.mainMenu")} className={styles.menu}>
                    {items.length > 0
                        ? <MenuList items={items} lang={lang} onNavigate={onNavigate} variant="drawer"/>
                        : (
                            <ul className={styles.skeletonList} role="status">
                                <li className={styles.srOnly}>{t("Common.loading")}</li>
                                {["62%", "48%", "70%", "55%", "66%", "44%"].map((w, i) => (
                                    <li key={i} className={styles.skeletonRow} aria-hidden="true">
                                        <Skeleton width="40px" height="40px" radius="var(--radius-md)"/>
                                        <Skeleton width={w} height="1rem" radius="var(--radius-full)"/>
                                    </li>
                                ))}
                            </ul>
                        )}
                </nav>

                <section className={styles.card}>
                    <LanguageButtons/>
                </section>

                <section className={styles.card} aria-labelledby={`${id}-a11y`}>
                    <h2 id={`${id}-a11y`} className={styles.cardTitle}>{t("Header.accessibility")}</h2>
                    <A11yControls/>
                </section>

                <div className={styles.contacts}>
                    <ContactLinks className={styles.contactList} linkClassName={styles.contactLink}/>
                    <SocialLinks className={styles.socialList} linkClassName={styles.socialLink}/>
                </div>
            </div>
        </div>,
        document.body
    );
}
