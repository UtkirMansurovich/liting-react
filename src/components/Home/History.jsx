import React, {useId, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {Reveal, Section, SectionHeading} from "../../ui";
import styles from "./History.module.css";

// Davrlar: har bir yil uchun matnlar tarjima faylida StartHistory.<yil> (sarlavha) va
// StartHistory.<yil>-1, -2, … (bandlar) kalitlarida. Bandlar soni tarjimadan aniqlanadi.
const PERIODS = [
    {label: "2008 – 2012", years: [2008, 2009, 2010, 2011, 2012], image: "/assets/images/about-us/history3.jpg"},
    {label: "2013 – 2017", years: [2013, 2014, 2015, 2016, 2017], image: "/assets/images/about-us/history2.jpg"},
    {label: "2018 – 2021", years: [2018, 2019, 2020, 2021], image: "/assets/images/about-us/history4.jpg"},
];

const MAX_ITEMS = 300;

function yearItems(i18n, t, year) {
    const items = [];
    for (let n = 1; n <= MAX_ITEMS; n += 1) {
        const key = `StartHistory.${year}-${n}`;
        if (!i18n.exists(key)) break;
        const text = t(key).trim();
        if (text) items.push(text);
    }
    return items;
}

/**
 * «Tarixiy davrlar»: YouTube video va davrlar bo'yicha tablar (WAI-ARIA tabs: ← → Home End).
 * Har bir yil — ochiladigan <details> (birinchisi ochiq), ichida bajarilgan ishlar ro'yxati.
 */
export default function History() {
    const {t, i18n} = useTranslation();
    const [active, setActive] = useState(0);
    const tabRefs = useRef([]);
    const baseId = useId();

    const onKeyDown = (e) => {
        const last = PERIODS.length - 1;
        let next = null;
        if (e.key === "ArrowRight") next = active === last ? 0 : active + 1;
        else if (e.key === "ArrowLeft") next = active === 0 ? last : active - 1;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = last;
        if (next === null) return;
        e.preventDefault();
        setActive(next);
        tabRefs.current[next]?.focus();
    };

    const period = PERIODS[active];

    return (
        <Section tone="inverse">
            <SectionHeading title={t("StartHistory.ourHistory")} lead={t("StartHistory.title")}/>

            <Reveal className={styles.video}>
                <iframe src="https://www.youtube-nocookie.com/embed/ZQN1USUggno" title={t("StartHistory.ourHistory")}
                        loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen/>
            </Reveal>

            <div className={styles.tabs} role="tablist" aria-label={t("StartHistory.ourHistory")} onKeyDown={onKeyDown}>
                {PERIODS.map((p, i) => (
                    <button key={p.label} ref={(el) => (tabRefs.current[i] = el)} type="button" role="tab"
                            id={`${baseId}-tab-${i}`} aria-controls={`${baseId}-panel`} aria-selected={i === active}
                            tabIndex={i === active ? 0 : -1} className={styles.tab} onClick={() => setActive(i)}>
                        {p.label}
                    </button>
                ))}
            </div>

            <div id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${active}`} className={styles.panel}>
                <div className={styles.media}>
                    <img key={period.image} src={period.image} alt="" width="500" height="460" loading="lazy" decoding="async"/>
                </div>
                <div className={styles.years}>
                    {period.years.map((year, i) => {
                        const items = yearItems(i18n, t, year);
                        return (
                            <details key={`${active}-${year}`} className={styles.year} open={i === 0}>
                                <summary className={styles.summary}>
                                    <span className={styles.yearTitle}>{t(`StartHistory.${year}`)}</span>
                                    <span className={styles.count}>{items.length}</span>
                                </summary>
                                <ul className={styles.list}>
                                    {items.map((text, n) => <li key={n}>{text}</li>)}
                                </ul>
                            </details>
                        );
                    })}
                </div>
            </div>
        </Section>
    );
}
