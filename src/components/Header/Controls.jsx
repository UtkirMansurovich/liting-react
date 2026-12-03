import React, {useContext, useEffect, useId, useState} from "react";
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

/** Maxsus imkoniyatlar: oq-qora rejim va shrift kattaligi (holat context'da, tokenlarga useA11yAttributes orqali yetadi). */
export function A11yControls() {
    const {t} = useTranslation();
    const {
        selectContrast, clickStandard, clickContrast,
        selectFontSmall, selectFontBig, clickFontSmall, clickFontMedium, clickFontBig,
    } = useContext(AppContext);
    const contrastId = useId();
    const fontId = useId();
    const fontMedium = !selectFontSmall && !selectFontBig;

    return (
        <div className={styles.a11y}>
            <div className={styles.group} role="group" aria-labelledby={contrastId}>
                <span id={contrastId} className={styles.groupLabel}>{t("Contrast.contrast")}</span>
                <div className={styles.segmented}>
                    <button type="button" className={styles.segment} aria-pressed={!!selectContrast} onClick={clickStandard}>
                        {t("Contrast.standard")}
                    </button>
                    <button type="button" className={styles.segment} aria-pressed={!selectContrast} onClick={clickContrast}>
                        {t("Contrast.blackWhite")}
                    </button>
                </div>
            </div>
            <div className={styles.group} role="group" aria-labelledby={fontId}>
                <span id={fontId} className={styles.groupLabel}>{t("Contrast.fontSize")}</span>
                <div className={styles.segmented}>
                    <button type="button" className={`${styles.segment} ${styles.fontA}`} aria-pressed={!!selectFontSmall}
                            aria-label={t("Header.fontSmall")} onClick={clickFontSmall}>
                        <span aria-hidden="true" className={styles.aSmall}>A</span>
                    </button>
                    <button type="button" className={`${styles.segment} ${styles.fontA}`} aria-pressed={fontMedium}
                            aria-label={t("Header.fontMedium")} onClick={clickFontMedium}>
                        <span aria-hidden="true" className={styles.aMedium}>A</span>
                    </button>
                    <button type="button" className={`${styles.segment} ${styles.fontA}`} aria-pressed={!!selectFontBig}
                            aria-label={t("Header.fontLarge")} onClick={clickFontBig}>
                        <span aria-hidden="true" className={styles.aLarge}>A</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
