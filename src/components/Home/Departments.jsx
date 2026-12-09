import React, {useRef} from "react";
import {useTranslation} from "react-i18next";
import {Section, SectionHeading} from "../../ui";
import {useCardTilt, useInViewOnce} from "../../ui/motion";
import {pickStatic, useLang} from "../../utills/lang";
import {SliderOurCategory} from "./departmentsData";
import {assetUrl, Stats} from "./Stats";
import styles from "./Departments.module.css";
import {Picture} from "../../ui/Picture";

// Bento to'rdagi o'lcham (departmentsData.js tartibida, 7 ta). 2 ustunli planshet uchun; ≥1200px da faqat
// birinchisi katta (2×2), qolgan oltitasi 1×1 — 5 ustun × 2 qator (CSS)
const SIZES = ["big", "tall", "tall", "wide", "small", "small", "wide"];
const DEPARTMENT_COUNT = 4;
const pad2 = (n) => String(n).padStart(2, "0");

/**
 * Topografik kontur chiziqlari (geologik xarita uslubi): ikki markaz atrofida notekis yopiq halqalar.
 * Nuqtalar sinus bilan buziladi, Catmull-Rom → cubic Bézier bilan silliqlanadi. Modul yuklanganda bir marta.
 */
function contour(cx, cy, r, seed) {
    const n = 18;
    const pts = Array.from({length: n}, (_, k) => {
        const a = (k / n) * Math.PI * 2;
        const rr = r * (1 + 0.13 * Math.sin(3 * a + seed) + 0.07 * Math.sin(5 * a + seed * 2.3));
        return [cx + Math.cos(a) * rr * 1.35, cy + Math.sin(a) * rr];
    });
    const p = (k) => pts[(k + n) % n];
    let d = `M${p(0)[0].toFixed(1)} ${p(0)[1].toFixed(1)}`;
    for (let k = 0; k < n; k++) {
        const [p0, p1, p2, p3] = [p(k - 1), p(k), p(k + 1), p(k + 2)];
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
        const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return `${d}Z`;
}

const CONTOURS = [
    ...Array.from({length: 7}, (_, i) => contour(260, 260, 40 + i * 42, 0.6 + i * 0.35)),
    ...Array.from({length: 6}, (_, i) => contour(1180, 640, 50 + i * 46, 2.1 + i * 0.4)),
];

/**
 * «Bizning bo'linmalarimiz»: bento to'r (katta / baland / keng / kichik kartochkalar), 3D egiluvchi kartochkalar
 * (rasm, raqam va sarlavha turli chuqurlikda, kursor ortidan glare, hover'da duotone'dan to'liq rangga),
 * ekranga kirganda kartochkalar «tarqatiladi» (3D kirish), fonda sekin suzuvchi topografik konturlar,
 * pastda shisha «asboblar paneli» ko'rinishidagi raqamlar (Stats variant="panel").
 * Telefonda kartochkalar gorizontal karusel (scroll-snap).
 */
export default function Departments() {
    const {t} = useTranslation();
    const lang = useLang();
    const gridRef = useRef(null);
    const inView = useInViewOnce(gridRef);
    const tilt = useCardTilt();

    const stats = [
        {icon: "/assets/images/svg/1.png", value: 414, label: t("StartOurCategory.service")},
        {icon: "/assets/images/svg/4.png", value: 57, label: t("StartOurCategory.control")},
        {icon: "/assets/images/svg/5.svg", value: 357, label: t("StartOurCategory.construction")},
        {icon: "/assets/images/svg/3.png", value: 2000, suffix: "+", label: t("StartOurCategory.restructured")},
    ];

    return (
        <Section id="departments" tone="muted" className={styles.section}>
            <svg className={styles.contours} viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice"
                 aria-hidden="true" focusable="false">
                {CONTOURS.map((d, i) => <path key={i} d={d}/>)}
            </svg>

            <SectionHeading title={t("StartOurCategory.ourCategory")} className={styles.heading}
                            action={<p className={styles.headLead}>{t("StartOurCategory.text")}</p>}/>

            <ul ref={gridRef} className={styles.bento} data-inview={inView || undefined}>
                {SliderOurCategory.map((item, i) => (
                    <li key={item.image} className={styles.cell} data-size={SIZES[i] ?? "small"} style={{"--i": i}}>
                        <article className={styles.card} title={pickStatic(item, "title", lang)} {...tilt}>
                            <div className={styles.media}>
                                <Picture src={assetUrl(item.image)} alt="" width="600" height="750" loading="lazy" decoding="async"/>
                                <span className={styles.glare} aria-hidden="true"/>
                            </div>
                            <span className={styles.num} aria-hidden="true">{pad2(i + 1)}</span>
                            <div className={styles.body}>
                                <span className={styles.chip}>
                                    {t(i < DEPARTMENT_COUNT ? "StartOurCategory.department" : "StartOurCategory.unit")}
                                </span>
                                <h3 className={styles.title}>{pickStatic(item, "title", lang)}</h3>
                            </div>
                        </article>
                    </li>
                ))}
            </ul>

            <Stats items={stats} variant="panel" className={styles.stats}/>
        </Section>
    );
}
