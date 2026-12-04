import React from "react";
import {useTranslation} from "react-i18next";
import {Reveal} from "../../ui";
import styles from "./ScienceCouncil.module.css";

/** Ilmiy daraja beruvchi ilmiy kengash (avvalgi StartFullWidth): yarmi rasm, yarmi to'q fonda matn. */
export default function ScienceCouncil() {
    const {t} = useTranslation();
    return (
        <section className={styles.section} aria-labelledby="science-council-title">
            <div className={styles.media}>
                <img src="/assets/images/scientific.jpg" alt="" width="1200" height="800" loading="lazy" decoding="async"/>
            </div>
            <div className={styles.body}>
                <Reveal className={styles.text}>
                    <h2 id="science-council-title" className={styles.title}>{t("StartFullWidth.title")}</h2>
                    <p className={styles.lead}>{t("StartFullWidth.text")}</p>
                </Reveal>
            </div>
        </section>
    );
}
