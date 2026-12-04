import React, {useContext, useEffect, useId, useRef, useState} from "react";
import {useNavigate} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {AppContext} from "../../context";
import {IconSearch} from "./icons";
import styles from "./Controls.module.css";

export const LANGUAGES = [
    {code: "ru", label: "Русский"},
    {code: "oz", label: "Özbek"},
    {code: "uz", label: "Ўзбек"},
    {code: "en", label: "English"},
];

/** Sayt bo'yicha qidiruv → /search?page=0&keyword=…  (defaultValue — /search sahifasida joriy so'rov) */
export function SearchForm({onDone, autoFocus = false, defaultValue = ""}) {
    const {t} = useTranslation();
    const navigate = useNavigate();
    const inputId = useId();
    const [keyword, setKeyword] = useState(defaultValue);

    useEffect(() => setKeyword(defaultValue), [defaultValue]);

    const submit = (e) => {
        e.preventDefault();
        const query = keyword.trim();
        if (!query) return;
        navigate(`/search?page=0&keyword=${encodeURIComponent(query)}`);
        onDone?.();
    };

    return (
        <form role="search" className={styles.search} onSubmit={submit}>
            <label htmlFor={inputId} className={styles.srOnly}>{t("Search.search")}</label>
            <input id={inputId} type="search" className={styles.input} value={keyword} required
                   placeholder={t("Search.placeholder")} autoFocus={autoFocus} autoComplete="off"
                   onChange={(e) => setKeyword(e.target.value)}/>
            <button type="submit" className={styles.submit}>
                <IconSearch size={18}/>
                <span className={styles.submitText}>{t("Search.search")}</span>
            </button>
        </form>
    );
}

/** Til tanlash: drawer uchun tugmalar (aria-pressed). Desktop'da Header'dagi <select>. */
export function LanguageButtons() {
    const {t} = useTranslation();
    const {handlerSelect, getCookie} = useContext(AppContext);
    const current = getCookie?.i18next;
    const labelId = useId();
    return (
        <div className={styles.group} role="group" aria-labelledby={labelId}>
            <span id={labelId} className={styles.groupLabel}>{t("Header.language")}</span>
            <div className={styles.segmented}>
                {LANGUAGES.map(({code, label}) => (
                    <button key={code} type="button" lang={code === "oz" ? "uz-Latn" : code === "uz" ? "uz-Cyrl" : code}
                            className={styles.segment} aria-pressed={current === code}
                            onClick={() => handlerSelect({target: {value: code}})}>
                        {label}
                    </button>
                ))}
            </div>
        </div>
    );
}

/**
 * Radio-guruh (WAI-ARIA): faqat tanlangan band Tab'da (roving tabindex), ←/→ ↑/↓ Home/End fokusni siljitib
 * shu bandni tanlaydi. options: [{key, checked, onSelect, label (aria-label), children}].
 */
function RadioGroup({labelledBy, options, className, optionClassName, style}) {
    const refs = useRef([]);
    const onKeyDown = (e) => {
        const i = options.findIndex((o) => o.checked);
        const last = options.length - 1;
        const next = {
            ArrowRight: i + 1 > last ? 0 : i + 1,
            ArrowDown: i + 1 > last ? 0 : i + 1,
            ArrowLeft: i - 1 < 0 ? last : i - 1,
            ArrowUp: i - 1 < 0 ? last : i - 1,
            Home: 0,
            End: last,
        }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        options[next].onSelect();
        refs.current[next]?.focus();
    };
    const anyChecked = options.some((o) => o.checked);
    return (
        <div role="radiogroup" aria-labelledby={labelledBy} className={className} style={style} onKeyDown={onKeyDown}>
            {options.map((o, index) => (
                <button key={o.key} ref={(el) => { refs.current[index] = el; }} type="button" role="radio"
                        className={optionClassName} aria-checked={o.checked} aria-label={o.label}
                        tabIndex={o.checked || (!anyChecked && index === 0) ? 0 : -1} onClick={o.onSelect}>
                    {o.children}
                </button>
            ))}
        </div>
    );
}

const IconContrast = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"
         focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>
);
const IconType = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M4 7V5h11v2M9.5 5v14M7.5 19h4M14 13v-1.5h7V13M17.5 11.5V19M16 19h3"/></svg>
);
const IconReset = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
);

/** Kontrast kartochkasidagi sayt namunasi (oq-qora variant shu namunaning o'zi + grayscale filtri) */
const ContrastPreview = ({bw}) => (
    <span className={`${styles.preview} ${bw ? styles.previewBw : ""}`} aria-hidden="true">
        <span className={styles.previewBar}/>
        <span className={styles.previewAccent}/>
        <span className={styles.previewLine}/>
        <span className={`${styles.previewLine} ${styles.previewLineShort}`}/>
    </span>
);

// Shrift bosqichlari: tokens.css dagi --font-scale (1 / 1.125 / 1.25)
const FONT_STEPS = [
    {key: "small", percent: "100%", labelKey: "Header.fontSmall", letter: styles.aSmall},
    {key: "medium", percent: "112%", labelKey: "Header.fontMedium", letter: styles.aMedium},
    {key: "large", percent: "125%", labelKey: "Header.fontLarge", letter: styles.aLarge},
];

/**
 * Maxsus imkoniyatlar (yuqori qator popover'i va mobil drawer): kontrast — sayt namunali ikki kartochka,
 * shrift — suzuvchi chipli segment (chip faqat translateX, CSS'da --index dan), ostida joriy o'lchamdagi
 * namuna matn. «Qayta tiklash» faqat standart bo'lmagan sozlamada ko'rinadi (joy saqlanadi — sakramaydi).
 * `title` berilsa, sarlavha bosh qatorda chiqadi (drawer'da sarlavha o'zining h2'si).
 */
export function A11yControls({title}) {
    const {t} = useTranslation();
    const {
        selectContrast, clickStandard, clickContrast,
        selectFontSmall, selectFontBig, clickFontSmall, clickFontMedium, clickFontBig,
    } = useContext(AppContext);
    const contrastId = useId();
    const fontId = useId();
    const fontIndex = selectFontBig ? 2 : selectFontSmall ? 0 : 1;
    const isDefault = !!selectContrast && fontIndex === 0;
    const fontActions = [clickFontSmall, clickFontMedium, clickFontBig];

    const rootRef = useRef(null);
    // Tugma bosilgandan keyin yashirinadi — klaviatura fokusi yo'qolmasin, tanlangan kartochkaga o'tadi
    const reset = () => {
        clickStandard();
        clickFontSmall();
        requestAnimationFrame(() => rootRef.current?.querySelector('[role="radio"][aria-checked="true"]')?.focus());
    };

    return (
        <div ref={rootRef} className={styles.a11y}>
            <div className={styles.a11yHead}>
                {title && <span className={styles.a11yTitle}>{title}</span>}
                <button type="button" className={styles.reset} onClick={reset} data-idle={isDefault || undefined}>
                    <IconReset/>
                    {t("Header.reset")}
                </button>
            </div>

            <div className={styles.a11ySection}>
                <span id={contrastId} className={styles.sectionLabel}>
                    <IconContrast/>
                    {t("Contrast.contrast")}
                </span>
                <RadioGroup labelledBy={contrastId} className={styles.contrastCards} optionClassName={styles.contrastCard}
                            options={[
                                {
                                    key: "standard", checked: !!selectContrast, onSelect: clickStandard,
                                    children: (<>
                                        <ContrastPreview/>
                                        <span className={styles.cardLabel}>{t("Contrast.standard")}</span>
                                        <span className={styles.cardCheck} aria-hidden="true"/>
                                    </>),
                                },
                                {
                                    key: "bw", checked: !selectContrast, onSelect: clickContrast,
                                    children: (<>
                                        <ContrastPreview bw/>
                                        <span className={styles.cardLabel}>{t("Contrast.blackWhite")}</span>
                                        <span className={styles.cardCheck} aria-hidden="true"/>
                                    </>),
                                },
                            ]}/>
            </div>

            <div className={styles.a11ySection}>
                <span id={fontId} className={styles.sectionLabel}>
                    <IconType/>
                    {t("Contrast.fontSize")}
                </span>
                <RadioGroup labelledBy={fontId} className={styles.fontScale} optionClassName={styles.fontStep}
                            style={{"--index": fontIndex}}
                            options={FONT_STEPS.map((step, index) => ({
                                key: step.key,
                                checked: fontIndex === index,
                                onSelect: fontActions[index],
                                label: `${t(step.labelKey)}, ${step.percent}`,
                                children: (<>
                                    <span className={`${styles.fontLetter} ${step.letter}`} aria-hidden="true">A</span>
                                    <span className={styles.fontPercent} aria-hidden="true">{step.percent}</span>
                                </>),
                            }))}/>
                <p className={styles.sample}>{t("Contrast.sample")}</p>
            </div>
        </div>
    );
}
