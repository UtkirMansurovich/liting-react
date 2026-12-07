import React, {useCallback, useContext, useEffect, useMemo, useRef, useState} from "react";
import {Link, useLocation} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {AppContext} from "../../context";
import {Container} from "../../ui";
import {DesktopNav} from "./DesktopNav";
import {MobileDrawer} from "./MobileDrawer";
import {SearchPalette} from "./SearchPalette";
import {Topbar} from "./Topbar";
import {LOGO_SRC} from "./siteInfo";
import BrandLockup from "../Brand/BrandLockup";
import {prepareMenu} from "./menu";
import {pageKey} from "../../utills/slug";
import {IconMenu} from "./icons";
import styles from "./Header.module.css";

const DESKTOP_QUERY = "(min-width: 1200px)";
const DRAWER_ID = "site-menu-drawer";
// Yaltirash qatlami logo rasmining shakli bo'yicha kesiladi (mask), fon to'rtburchagi ustida ko'rinmaydi
const LOGO_MASK = {"--logo-url": `url("${LOGO_SRC}")`};

/**
 * Sayt header'i (dizayn tizimi asosida, template jQuery menyusiga bog'liq emas).
 *   ≥1200px: yuqori qator (Topbar.jsx: aloqa + ijtimoiy tarmoqlar | til, maxsus imkoniyatlar, qidiruv)
 *            + sticky asosiy qator (logo + DesktopNav dropdown'lari).
 *   <1200px: sticky qator (logo + «Menyu» tugmasi) → MobileDrawer (to'liq ekran, accordion,
 *            ichida qidiruv tugmasi, til, maxsus imkoniyatlar, aloqa).
 *   Qidiruv — SearchPalette (markazdagi oyna, sahifani surmaydi): Topbar tugmasi, drawer, Ctrl/⌘+K va «/».
 * Sahifa (pathname) o'zgarganda hamma panel yopiladi va sahifa tepaga qaytadi.
 * Smart sticky: yuqori qator ham <header> ichida; header `top: -(yuqori qator + 12px)` bilan yopishadi, ya'ni
 * scroll'da yuqori qator yig'iladi va 60px'lik ixcham navigatsiya qoladi (hech qaysi balandlik o'zgarmaydi).
 * Chuqurlik: scroll'da sticky qator shisha (backdrop-filter) + ko'p qatlamli soya + pastki yorug'lik chizig'i,
 * logo hover'da 3D egiladi va yaltiraydi. Hammasi tokenlarga bog'liq (--tilt-angle, --glass-*, --shadow-depth) —
 * prefers-reduced-motion va oq-qora rejimda o'chadi. Balandlik o'zgarmaydi (CLS yo'q).
 */
export default function Header() {
    const {t, i18n} = useTranslation();
    const {navParent, getCookie} = useContext(AppContext);
    const lang = getCookie?.i18next || i18n.resolvedLanguage || "ru";
    const items = useMemo(() => prepareMenu(navParent), [navParent]);
    const {pathname} = useLocation();
    // Manzildagi nom to'g'rilansa (useCanonicalPath) — bu yangi sahifa emas
    const page = pageKey(pathname);

    const [drawerOpen, setDrawerOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);

    const menuButtonRef = useRef(null);
    const searchButtonRef = useRef(null);
    const headerRef = useRef(null);

    const closeAll = useCallback(() => {
        setDrawerOpen(false);
        setSearchOpen(false);
    }, []);

    // Yangi sahifa: panellar yopiladi, sahifa boshidan ko'rsatiladi
    useEffect(() => {
        closeAll();
        window.scrollTo(0, 0);
    }, [page, closeAll]);

    // Menyudagi havola bosilganda (shu sahifaning o'ziga bo'lsa ham)
    const onNavigate = useCallback(() => {
        closeAll();
        window.scrollTo({top: 0, behavior: "smooth"});
    }, [closeAll]);

    const closeDrawer = useCallback(() => setDrawerOpen(false), []);

    // Oyna desktop o'lchamiga kengaysa, drawer (va uning scroll qulfi) yopiladi
    useEffect(() => {
        const mql = window.matchMedia(DESKTOP_QUERY);
        const onChange = (e) => {
            if (e.matches) setDrawerOpen(false);
        };
        mql.addEventListener?.("change", onChange);
        return () => mql.removeEventListener?.("change", onChange);
    }, []);

    // Smart sticky: header manfiy `top` bilan yopishadi — scroll'da yuqori qator va qator ustidagi bo'sh joy
    // ekrandan chiqib ketadi, ixcham navigatsiya qoladi (balandlik o'zgarmaydi, CLS yo'q). Bu yerda faqat:
    //   --collapse (0…1) — yuqori qator mazmuni scroll bilan birga so'nadi;
    //   scrolled — header to'liq yopishganda shisha fon va soya yoqiladi.
    useEffect(() => {
        const el = headerRef.current;
        if (!el) return undefined;
        let frame = 0;
        const update = () => {
            frame = 0;
            const offset = -parseFloat(getComputedStyle(el).top) || 0;
            const y = window.scrollY;
            el.style.setProperty("--collapse", offset ? Math.min(y / offset, 1).toFixed(3) : "1");
            setScrolled(y > 0 && y >= offset - 1);
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        update();
        window.addEventListener("scroll", onScroll, {passive: true});
        window.addEventListener("resize", onScroll);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
        };
    }, []);

    // Qidiruv: Ctrl/⌘+K istalgan joyda, «/» — matn maydonida bo'lmaganda
    useEffect(() => {
        const onKeyDown = (e) => {
            const typing = e.target instanceof HTMLElement
                && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
            if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") {
                e.preventDefault();
                setDrawerOpen(false);
                setSearchOpen((v) => !v);
            } else if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
                e.preventDefault();
                setDrawerOpen(false);
                setSearchOpen(true);
            }
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, []);

    const closeSearch = useCallback(() => setSearchOpen(false), []);
    const openSearchFromDrawer = useCallback(() => {
        setDrawerOpen(false);
        setSearchOpen(true);
    }, []);

    const skipToContent = (e) => {
        e.preventDefault();
        document.getElementById("main-content")?.focus();
    };

    return (
        <>
            <a href="#main-content" className={styles.skip} onClick={skipToContent}>{t("Header.skipToContent")}</a>

            <header ref={headerRef} className={styles.header} data-scrolled={scrolled || undefined}>
                {/* Yuqori qator (faqat desktop): scroll bilan header tepasidan chiqib ketadi va so‘nadi (--collapse) */}
                <Topbar searchOpen={searchOpen} searchButtonRef={searchButtonRef}
                        onToggleSearch={() => setSearchOpen(true)}/>

                <Container className={styles.bar}>
                    <Link to="/" className={styles.logo} onClick={onNavigate}>
                        {/* logoMark: hover'da 3D egilish va logo shakli bo'yicha yorug'lik yaltirashi (CSS) */}
                        <span className={styles.logoMark} style={LOGO_MASK} aria-hidden="true">
                            <img src={LOGO_SRC} alt="" width="168" height="145"/>
                        </span>
                        <span className={styles.logoText}>{t("Title")}</span>
                        {/* Nom bloki: logo rasmidagi mayda (eski imlodagi) yozuv o'rniga o'qiladigan nom. Telefon/planshetda
                            va ≥1600px da; 1200–1599px da joy menyuga. Havola nomi — logoText (ekran o'quvchi uchun) */}
                        <BrandLockup className={styles.lockup}/>
                    </Link>

                    <div className={styles.desktopNav}>
                        <DesktopNav items={items} lang={lang} onNavigate={onNavigate}/>
                    </div>

                    <button ref={menuButtonRef} type="button" className={styles.menuButton}
                            aria-expanded={drawerOpen} aria-controls={DRAWER_ID} aria-haspopup="dialog"
                            onClick={() => setDrawerOpen(true)}>
                        <IconMenu size={24}/>
                        <span>{t("Header.menu")}</span>
                    </button>
                </Container>
            </header>

            {/* «Asosiy mazmunga ötiş» havolasi fokusni shu yerga olib keladi */}
            <div id="main-content" tabIndex={-1} className={styles.mainAnchor}/>

            <MobileDrawer id={DRAWER_ID} open={drawerOpen} onClose={closeDrawer} onNavigate={onNavigate}
                          items={items} lang={lang} returnFocusRef={menuButtonRef} onOpenSearch={openSearchFromDrawer}/>

            <SearchPalette open={searchOpen} onClose={closeSearch} items={items} lang={lang}/>
        </>
    );
}
