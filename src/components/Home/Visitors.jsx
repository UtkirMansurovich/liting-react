import React from "react";
import {useTranslation} from "react-i18next";
import {useCardTilt} from "../../ui/motion";
import {useFetch} from "../../utills/useFetch";
import {useLang} from "../../utills/lang";
import {formatDate} from "../../utills/dateParts";
import styles from "./Visitors.module.css";

/*
 * Haqiqiy raqamlar: public/visitors.php (build bilan public_html'ga tushadi) Google Analytics 4 dan
 * {total, year, month, day, updated} ni oladi va soatiga bir yangilaydi. Javob kelmasa (fayl sozlanmagan,
 * Google xatosi, dev server — u PHP'ni bajarmaydi) eski saytdagi statik raqamlar ko'rsatiladi, «yangilangan» qatori yo'q.
 */
const VISITORS_URL = "/visitors.php";
const STATIC = {total: 15930, year: 11764, month: 2655, day: 89};
const KEYS = ["total", "year", "month", "day"];
const isStats = (d) => Boolean(d) && KEYS.every((k) => Number.isFinite(d[k]) && d[k] >= 0);
const pad = (n) => String(n).padStart(2, "0");
function updatedLabel(value, lang) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return `${formatDate(date, lang)}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
const ROWS = ["year", "month", "day"];

const Svg = ({children}) => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>
);
const ICONS = {
    year: <Svg><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M7 14h2M11 14h2M15 14h2M7 17h2M11 17h2"/></Svg>,
    month: <Svg><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 15h8"/></Svg>,
    day: <Svg><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></Svg>,
};

/** Odometr: har raqam 0–9 tasmasi, run bo'lganda o'z qiymatiga aylanadi; minglik ajratgich statik. */
function Odometer({value, run}) {
    const text = value.toLocaleString("ru-RU").replace(/\s/g, " ");
    const digits = text.replace(/\D/g, "").length;
    let index = 0;
    return (
        <span className={styles.odometer}>
            {text.split("").map((ch, i) => {
                if (!/\d/.test(ch)) return <span key={i} className={styles.sep} aria-hidden="true">{ch}</span>;
                index += 1;
                return (
                    <span key={i} className={styles.digit} data-last={index === digits || undefined} aria-hidden="true">
                        <span className={styles.strip} style={{"--d": run ? Number(ch) : 0, "--k": digits - index + 1}}>
                            {"0123456789".split("").map((n) => <span key={n}>{n}</span>)}
                        </span>
                    </span>
                );
            })}
            <span className={styles.srOnly}>{text}</span>
        </span>
    );
}

/**
 * «Tashriflar» paneli (to'q, «golografik»): 3D egiladi, chegara bo'ylab gradient nur aylanadi, grain teksturasi;
 * jami — orbitalar markazidagi katta odometr (orbitalar faqat bezak, grafik emas), ostida yil / oy / kun plitkalari
 * (har biri o'z rangida). updatedAt berilsa — pastda «yangilangan» qatori. UsefulLinks ichida.
 */
export default function VisitorsPanel({run, stats: statsProp, updatedAt: updatedProp}) {
    const {t} = useTranslation();
    const lang = useLang();
    const tilt = useCardTilt();
    const {data, loading} = useFetch(statsProp ? null : VISITORS_URL);
    const live = isStats(data) ? data : null;
    const stats = statsProp || live || STATIC;
    const updatedAt = updatedProp || (live?.updated ? updatedLabel(live.updated, lang) : "");
    // Javob kelguncha odometrlar 0 da turadi, keyin birdaniga haqiqiy songa aylanadi (avval eski son ko'rinib, so'ng
    // boshqasiga «sakramasin»)
    const spin = run && !loading;
    return (
        <section className={styles.panel} aria-labelledby="home-visitors-title" {...tilt}>
            <span className={styles.border} aria-hidden="true"/>
            <span className={styles.glow} aria-hidden="true"/>
            <span className={styles.grain} aria-hidden="true"/>
            <span className={styles.glare} aria-hidden="true"/>

            <header className={styles.top}>
                <span className={styles.live} aria-hidden="true"/>
                <h3 id="home-visitors-title" className={styles.title}>{t("Visitors.visit")}</h3>
            </header>

            <dl className={styles.stats}>
                <div className={styles.total}>
                    <dt>{t("Visitors.total")}</dt>
                    <dd>
                        <span className={styles.orbits} aria-hidden="true"><span/><span/><span/></span>
                        <Odometer value={stats.total} run={spin}/>
                    </dd>
                </div>
                {ROWS.map((key, i) => (
                    <div key={key} className={styles.tile} data-kind={key} style={{"--i": i}}>
                        <dt>
                            <span className={styles.icon}>{ICONS[key]}</span>
                            {t(`Visitors.${key}`)}
                        </dt>
                        <dd><Odometer value={stats[key]} run={spin}/></dd>
                    </div>
                ))}
            </dl>

            {updatedAt && (
                <p className={styles.updated}>
                    Google Analytics · {t("Visitors.updated")} {updatedAt}
                </p>
            )}
        </section>
    );
}
