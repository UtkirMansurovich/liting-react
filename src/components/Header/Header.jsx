import React, {useCallback, useContext, useEffect, useMemo, useRef, useState} from "react";
import {Link, useLocation} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {AppContext} from "../../context";
import {Container} from "../../ui";
import {DesktopNav} from "./DesktopNav";
import {MobileDrawer} from "./MobileDrawer";
import {A11yControls, LANGUAGES, SearchForm} from "./Controls";
import {ContactLinks, LOGO_SRC, SocialLinks} from "./siteInfo";
import {prepareMenu} from "./menu";
import {IconClose, IconEye, IconGlobe, IconMenu, IconSearch} from "./icons";
import styles from "./Header.module.css";

const DESKTOP_QUERY = "(min-width: 1200px)";
const DRAWER_ID = "site-menu-drawer";

/**
 * Sayt header'i (dizayn tizimi asosida, template jQuery menyusiga bog'liq emas).
 *   ≥1200px: yuqori qator (aloqa, til, maxsus imkoniyatlar, qidiruv, ijtimoiy tarmoqlar)
 *            + sticky asosiy qator (logo + DesktopNav dropdown'lari) + ochiladigan qidiruv qatori.
 *   <1200px: sticky qator (logo + «Menyu» tugmasi) → MobileDrawer (to'liq ekran, accordion,
 *            ichida qidiruv, til, maxsus imkoniyatlar, aloqa).
 * Sahifa (pathname) o'zgarganda hamma panel yopiladi va sahifa tepaga qaytadi.
 */
export default function Header() {
    const {t, i18n} = useTranslation();
    const {navParent, handlerSelect, getCookie} = useContext(AppContext);
    const lang = getCookie?.i18next || i18n.resolvedLanguage || "ru";
    const items = useMemo(() => prepareMenu(navParent), [navParent]);
    const {pathname} = useLocation();

    const [drawerOpen, setDrawerOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [a11yOpen, setA11yOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);

    const menuButtonRef = useRef(null);
    const searchButtonRef = useRef(null);
    const a11yButtonRef = useRef(null);
    const a11yRef = useRef(null);
    const searchRowRef = useRef(null);

    const closeAll = useCallback(() => {
        setDrawerOpen(false);
        setSearchOpen(false);
        setA11yOpen(false);
    }, []);

    // Yangi sahifa: panellar yopiladi, sahifa boshidan ko'rsatiladi
    useEffect(() => {
        closeAll();
        window.scrollTo(0, 0);
    }, [pathname, closeAll]);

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

    // Sahifa pastga aylantirilganda header soyasi
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 8);
        onScroll();
        window.addEventListener("scroll", onScroll, {passive: true});
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    // Maxsus imkoniyatlar paneli: tashqariga bosish va Escape yopadi
    useEffect(() => {
        if (!a11yOpen) return undefined;
        const onPointerDown = (e) => {
            if (!a11yRef.current?.contains(e.target)) setA11yOpen(false);
        };
        const onKeyDown = (e) => {
            if (e.key !== "Escape") return;
            setA11yOpen(false);
            a11yButtonRef.current?.focus();
        };
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [a11yOpen]);

    // Qidiruv qatori ochilganda fokus maydonga o'tadi
    useEffect(() => {
        if (searchOpen) searchRowRef.current?.querySelector("input")?.focus();
    }, [searchOpen]);

    const closeSearch = () => {
        setSearchOpen(false);
        searchButtonRef.current?.focus();
    };

    const skipToContent = (e) => {
        e.preventDefault();
        document.getElementById("main-content")?.focus();
    };

    return (
        <>
            <a href="#main-content" className={styles.skip} onClick={skipToContent}>{t("Header.skipToContent")}</a>

            <div className={styles.topbar}>
                <Container className={styles.topbarInner}>
                    <ContactLinks className={styles.topList} linkClassName={styles.topLink}/>
                    <div className={styles.tools}>
                        <label className={styles.lang}>
                            <IconGlobe/>
                            <span className={styles.srOnly}>{t("Header.language")}</span>
                            <select value={lang} onChange={handlerSelect} className={styles.langSelect}>
                                {LANGUAGES.map(({code, label}) => (
                                    <option key={code} value={code}>{label}</option>
                                ))}
                            </select>
                        </label>

                        <div ref={a11yRef} className={styles.popoverWrap}>
                            <button ref={a11yButtonRef} type="button" className={styles.toolButton}
                                    aria-expanded={a11yOpen} aria-controls="header-a11y-panel"
                                    onClick={() => setA11yOpen((v) => !v)}>
                                <IconEye size={18}/>
                                <span>{t("Header.accessibility")}</span>
                            </button>
                            <div id="header-a11y-panel" className={styles.popover} hidden={!a11yOpen}>
                                <A11yControls/>
                            </div>
                        </div>

                        <button ref={searchButtonRef} type="button" className={styles.toolButton}
                                aria-expanded={searchOpen} aria-controls="header-search"
                                onClick={() => setSearchOpen((v) => !v)}>
                            <IconSearch size={18}/>
                            <span>{t("Search.search")}</span>
                        </button>

                        <SocialLinks className={styles.socials} linkClassName={styles.socialLink}/>
                    </div>
                </Container>
            </div>

            <header className={styles.header} data-scrolled={scrolled || undefined}>
                <Container className={styles.bar}>
                    <Link to="/" className={styles.logo} onClick={onNavigate}>
                        <img src={LOGO_SRC} alt="" width="56" height="48"/>
                        <span className={styles.logoText}>{t("Title")}</span>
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

                <div id="header-search" ref={searchRowRef} className={styles.searchRow} hidden={!searchOpen}
                     onKeyDown={(e) => e.key === "Escape" && closeSearch()}>
                    <Container className={styles.searchInner}>
                        <SearchForm onDone={() => setSearchOpen(false)}/>
                        <button type="button" className={styles.iconButton} onClick={closeSearch}
                                aria-label={t("Header.closeSearch")}>
                            <IconClose/>
                        </button>
                    </Container>
                </div>
            </header>

            {/* «Asosiy mazmunga ötiş» havolasi fokusni shu yerga olib keladi */}
            <div id="main-content" tabIndex={-1} className={styles.mainAnchor}/>

            <MobileDrawer id={DRAWER_ID} open={drawerOpen} onClose={closeDrawer} onNavigate={onNavigate}
                          items={items} lang={lang} returnFocusRef={menuButtonRef}/>
        </>
    );
}
