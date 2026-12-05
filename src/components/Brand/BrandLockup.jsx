import React from "react";
import {useTranslation} from "react-i18next";
import {useLang} from "../../utills/lang";
import styles from "./BrandLockup.module.css";

// Kompaniya shakli tilga qarab (nomning o'zi tarjima qilinmaydi)
const FORM = {ru: "АО", en: "JSC", uz: "АЖ", oz: "AJ"};

/**
 * Logo yonidagi nom bloki (header, mobil menyu, footer): chapda so'nuvchi gradient ajratgich, «ÖZLITINEFTGAZ»
 * bitta qatorda gradientda + kompaniya shakli belgisi (AJ/АО/JSC), ostida to'q sariq nuqta va «Ilmiy-muhandislik
 * kompaniyasi». Havolaning ichida (hover/fokusda nom ustidan yorug'lik o'tadi). Bezak: aria-hidden — havola nomi
 * alohida ekran o'quvchi matnidan.
 *   tone: "light" (oq fon) | "dark" (to'q fon, footer)
 *   compact: tor ustun uchun (footer) — shakl belgisisiz, nom kichikroq, izoh bir necha qatorga o'tishi mumkin
 */
export default function BrandLockup({tone = "light", compact = false, className = ""}) {
    const {t} = useTranslation();
    const lang = useLang();
    return (
        <span className={`${styles.lockup} ${className}`} data-tone={tone}
              data-compact={compact || undefined} aria-hidden="true">
            <span className={styles.row}>
                <span className={styles.name}>ÖZLITINEFTGAZ</span>
                {!compact && <span className={styles.form}>{FORM[lang] ?? FORM.ru}</span>}
            </span>
            <span className={styles.tag}>{t("LoadingText.text")}</span>
        </span>
    );
}
