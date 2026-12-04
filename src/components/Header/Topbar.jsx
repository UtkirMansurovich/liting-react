import React, {useCallback, useContext, useEffect, useLayoutEffect, useRef, useState} from "react";
import {useLocation} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {AppContext} from "../../context";
import {Container} from "../../ui";
import {A11yControls, LANGUAGES} from "./Controls";
import {ContactLinks, SocialLinks} from "./siteInfo";
import {IconChevron, IconEye, IconGlobe, IconSearch} from "./icons";
import {shortcutLabel} from "./SearchPalette";
import styles from "./Topbar.module.css";

const HTML_LANG = {ru: "ru", en: "en", uz: "uz-Cyrl", oz: "uz-Latn"};

/**
 * Popover holati: tashqariga bosish, Escape (fokus tugmaga qaytadi) va fokus popover'dan chiqib ketganda
 * (Tab) yopiladi. `wrapRef` — tugma + panelni o'rab turgan element.
 */
function usePopover() {
    const [open, setOpen] = useState(false);
    const wrapRef = useRef(null);
    const buttonRef = useRef(null);

    useEffect(() => {
        if (!open) return undefined;
        const onPointerDown = (e) => {
            if (!wrapRef.current?.contains(e.target)) setOpen(false);
        };
        const onKeyDown = (e) => {
            if (e.key !== "Escape") return;
            setOpen(false);
            buttonRef.current?.focus();
        };
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);

    const onBlur = useCallback((e) => {
        if (e.relatedTarget && !wrapRef.current?.contains(e.relatedTarget)) setOpen(false);
    }, []);

    return {open, setOpen, wrapRef, buttonRef, onBlur};
}

// Har bir til o'z yozuvida: qisqa kod (badge) va yozuv turi — ikki o'zbek varianti aniq farqlansin.
// Matnlar tarjimaga bog'liq emas (foydalanuvchi qaysi tilda bo'lmasin, o'z tilini taniydi).
const LANGUAGE_META = {
    ru: {badge: "RU", hint: "Кириллица"},
    oz: {badge: "ÖZ", hint: "Lotin yozuvi"},
    uz: {badge: "ЎЗ", hint: "Кирилл ёзуви"},
    en: {badge: "EN", hint: "Latin script"},
};

/**
 * Til tanlash: tugma + shisha panel (sarlavha, tillar ro'yxati). Ro'yxatda suzuvchi fon (.highlight)
 * hover / fokusdagi tilga siljiydi, aks holda joriy tilda turadi (u yerda apelsin tusda).
 * Klaviatura: tugmada ↓ ochadi; ro'yxatda ↑/↓, Home/End; Escape yopadi. Ochilganda fokus joriy tilga o'tadi.
 */
function LanguageMenu() {
    const {t} = useTranslation();
    const {handlerSelect, getCookie} = useContext(AppContext);
    const current = getCookie?.i18next || "ru";
    const {open, setOpen, wrapRef, buttonRef, onBlur} = usePopover();
    const listRef = useRef(null);
    const highlightRef = useRef(null);
    const currentLabel = LANGUAGES.find((l) => l.code === current)?.label ?? LANGUAGES[0].label;

    // Suzuvchi fon: faqat transform (translateY) bilan siljiydi; balandligi band balandligidan olinadi
    const moveHighlight = useCallback((button) => {
        const el = highlightRef.current;
        if (!el || !button) return;
        el.style.setProperty("--y", `${button.offsetTop}px`);
        el.style.setProperty("--h", `${button.offsetHeight}px`);
        if (button.getAttribute("aria-pressed") === "true") el.dataset.current = "";
        else delete el.dataset.current;
        // Birinchi joylashuv animatsiyasiz, keyingilari silliq
        if (!el.dataset.placed) {
            el.dataset.placed = "";
            requestAnimationFrame(() => {
                el.dataset.ready = "";
            });
        }
    }, []);

    const restHighlight = useCallback(() => {
        const list = listRef.current;
        if (!list) return;
        const focused = list.contains(document.activeElement) ? document.activeElement : null;
        moveHighlight(focused ?? list.querySelector('[aria-pressed="true"]'));
    }, [moveHighlight]);

    useLayoutEffect(() => {
        const el = highlightRef.current;
        if (!open) {
            // Keyingi ochilishda fon yana animatsiyasiz joylashadi
            if (el) {
                delete el.dataset.placed;
                delete el.dataset.ready;
            }
            return;
        }
        const selected = listRef.current?.querySelector('[aria-pressed="true"]');
        moveHighlight(selected);
        selected?.focus();
    }, [open, moveHighlight]);

    const choose = (code) => {
        if (code !== current) handlerSelect({target: {value: code}});
        setOpen(false);
        buttonRef.current?.focus();
    };

    const onListKeyDown = (e) => {
        const buttons = [...listRef.current.querySelectorAll("button")];
        const i = buttons.indexOf(document.activeElement);
        const next = {
            ArrowDown: buttons[(i + 1) % buttons.length],
            ArrowUp: buttons[(i - 1 + buttons.length) % buttons.length],
            Home: buttons[0],
            End: buttons[buttons.length - 1],
        }[e.key];
        if (!next) return;
        e.preventDefault();
        next.focus();
    };

    const onButtonKeyDown = (e) => {
        if (e.key !== "ArrowDown" || open) return;
        e.preventDefault();
        setOpen(true);
    };

    return (
        <div ref={wrapRef} className={styles.popoverWrap} onBlur={onBlur}>
            <button ref={buttonRef} type="button" className={styles.tool} aria-expanded={open}
                    aria-controls="topbar-lang-panel" onClick={() => setOpen((v) => !v)} onKeyDown={onButtonKeyDown}>
                <IconGlobe/>
                <span className={styles.srOnly}>{t("Header.language")}: </span>
                <span lang={HTML_LANG[current]}>{currentLabel}</span>
                <IconChevron size={14} className={styles.chevron}/>
            </button>
            <div id="topbar-lang-panel" className={`${styles.popover} ${styles.langPanel}`} hidden={!open}>
                <div className={styles.langHead} aria-hidden="true">{t("Header.language")}</div>
                <div className={styles.langBody} onPointerLeave={restHighlight}>
                    <span ref={highlightRef} className={styles.highlight} aria-hidden="true"/>
                    <ul ref={listRef} className={styles.langList} aria-label={t("Header.language")}
                        onKeyDown={onListKeyDown}>
                        {LANGUAGES.map(({code, label}, index) => {
                            const {badge, hint} = LANGUAGE_META[code] ?? {badge: code.toUpperCase(), hint: ""};
                            return (
                                <li key={code} style={{"--i": index}}>
                                    <button type="button" className={styles.langOption} lang={HTML_LANG[code]}
                                            aria-pressed={code === current} onClick={() => choose(code)}
                                            onPointerEnter={(e) => moveHighlight(e.currentTarget)}
                                            onFocus={(e) => moveHighlight(e.currentTarget)}>
                                        <span className={styles.langBadge} aria-hidden="true">{badge}</span>
                                        <span className={styles.langText}>
                                            <span className={styles.langName}>{label}</span>
                                            {hint && <span className={styles.langHint}>{hint}</span>}
                                        </span>
                                        <span className={styles.langCheck} aria-hidden="true"/>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            </div>
        </div>
    );
}

/** Maxsus imkoniyatlar: oq-qora rejim va shrift kattaligi (Controls.A11yControls) popover'da. */
function A11yMenu() {
    const {t} = useTranslation();
    const {open, setOpen, wrapRef, buttonRef, onBlur} = usePopover();
    return (
        <div ref={wrapRef} className={styles.popoverWrap} onBlur={onBlur}>
            <button ref={buttonRef} type="button" className={styles.tool} aria-expanded={open}
                    aria-controls="topbar-a11y-panel" onClick={() => setOpen((v) => !v)}>
                <IconEye size={16}/>
                <span>{t("Header.accessibility")}</span>
            </button>
            <div id="topbar-a11y-panel" className={`${styles.popover} ${styles.a11yPanel}`} hidden={!open}>
                <A11yControls title={t("Header.accessibility")}/>
            </div>
        </div>
    );
}

/**
 * Desktop yuqori qatori (≥1200px, 40px — Header'dagi --topbar-h): chapda aloqa + ijtimoiy tarmoqlar,
 * o'ngda utilitalar (til, maxsus imkoniyatlar, qidiruv). Qidiruv oynasi (SearchPalette) Header'da,
 * shu sababli uning holati props orqali keladi. Sahifa o'zgarganda popover'lar yopiladi (komponent qayta
 * yuklanmaydi, shuning uchun `key={pathname}` bilan ichki holat tozalanadi).
 */
export function Topbar({searchOpen, onToggleSearch, searchButtonRef}) {
    const {t} = useTranslation();
    const {pathname} = useLocation();

    return (
        <div className={styles.topbar}>
            <Container className={styles.inner}>
                <div className={styles.start}>
                    <ContactLinks className={styles.contacts} linkClassName={styles.contact}/>
                    <span className={styles.divider} aria-hidden="true"/>
                    <SocialLinks className={styles.socials} linkClassName={styles.social}/>
                </div>

                <div className={styles.utilities} key={pathname}>
                    <LanguageMenu/>
                    <span className={styles.divider} aria-hidden="true"/>
                    <A11yMenu/>
                    <span className={styles.divider} aria-hidden="true"/>
                    <button ref={searchButtonRef} type="button" className={styles.tool} aria-haspopup="dialog"
                            aria-expanded={searchOpen} aria-keyshortcuts="Control+K Meta+K" onClick={onToggleSearch}>
                        <IconSearch size={16}/>
                        <span>{t("Search.search")}</span>
                        <kbd className={styles.kbd} aria-hidden="true">{shortcutLabel()}</kbd>
                    </button>
                </div>
            </Container>
        </div>
    );
}
