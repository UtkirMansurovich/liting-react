import React, {useId, useMemo, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {Modal, Section, SectionHeading} from "../../ui";
import {IconPlay} from "../../ui/icons";
import {motionDisabled, useCardTilt, useInViewOnce} from "../../ui/motion";
import styles from "./History.module.css";
import {Picture} from "../../ui/Picture";

// Asl saytdagi tartib: uch davr, chapda davr rasmi, o'ngda davrning barcha yillari ro'yxati.
// Loyihalar tarjima faylida: StartHistory.<yil> (sarlavha, «2008 год») va StartHistory.<yil>-1, -2, … (bandlar);
// bandlar soni tarjimadan aniqlanadi.
const PERIODS = [
    {label: "2008 – 2012", years: [2008, 2009, 2010, 2011, 2012], image: "/assets/images/about-us/history3.jpg"},
    {label: "2013 – 2017", years: [2013, 2014, 2015, 2016, 2017], image: "/assets/images/about-us/history2.jpg"},
    {label: "2018 – 2021", years: [2018, 2019, 2020, 2021], image: "/assets/images/about-us/history4.jpg"},
];
const ALL_YEARS = PERIODS.flatMap((p) => p.years);
const VIDEO_URL = "https://www.youtube-nocookie.com/embed/ZQN1USUggno?autoplay=1";
const VIDEO_THUMB = "/assets/images/about-us/history-video.jpg"; // 240×150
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
 * «Odometr»: har bir raqam 0–9 lentasida, `run` bo'lganda o'z qiymatigacha aylanadi (translateY, chapdagi raqam
 * kechroq to'xtaydi). Raqamlar kengligi bir xil (tabular), layout siljimaydi; ekran o'quvchiga faqat qiymat.
 */
function Odometer({value, run}) {
    const digits = String(value).split("");
    return (
        <span className={styles.odometer}>
            {digits.map((d, i) => (
                <span key={i} className={styles.digit} data-last={i === digits.length - 1 || undefined} aria-hidden="true">
                    <span className={styles.strip} style={{"--d": run ? Number(d) : 0, "--k": digits.length - i}}>
                        {"0123456789".split("").map((n) => <span key={n}>{n}</span>)}
                    </span>
                </span>
            ))}
            <span className={styles.srOnly}>{value}</span>
        </span>
    );
}

/** Davrdagi yillar bo'yicha kichik o'sish chizig'i (viewBox 100×28). max — barcha yillar ichidagi eng kattasi. */
function Sparkline({counts, max}) {
    const pts = counts.map((c, i) => [
        counts.length > 1 ? (i / (counts.length - 1)) * 100 : 50,
        26 - (c / max) * 22,
    ]);
    const line = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
    const area = `M0,28 L${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L")} L100,28 Z`;
    return (
        <svg className={styles.spark} viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path className={styles.sparkArea} d={area}/>
            <polyline className={styles.sparkLine} points={line} vectorEffect="non-scaling-stroke"/>
            {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" className={styles.sparkDot}/>)}
        </svg>
    );
}

/**
 * «Tarix raqamlarda» — asl saytdagi tartib saqlangan (davrlar → rasm | davrning barcha yillari), ustiga:
 *  - sarlavha yonida odometr raqamlar (loyihalar, yillar) va davr;
 *  - davrlar «vaqt kapsulalari»: kartochka (oraliq, loyihalar soni, yillar bo'yicha mini grafik), ostidagi chiziq
 *    tanlangan davrgacha to'ladi va yorug' nuqta unga «uchadi» (WAI-ARIA tabs: ← → Home End);
 *  - video kartochkasi — YouTube faqat Modal ochilganda yuklanadi;
 *  - davr rasmi bitta 3D kartochka: sichqoncha bilan egiladi, glare, Ken Burns, davr almashganda varaqdek aylanadi;
 *  - ro'yxat: yopishqoq yil sarlavhalari (yilning davrdagi ulushi chizig'i bilan), yil chiplari, o'qish chizig'i,
 *    davr almashganda bandlar ketma-ket chiqadi;
 *  - fonda katta xira davr yozuvi (almashganda suriladi) va perspektivadagi chizma to'ri.
 */
export default function History() {
    const {t, i18n} = useTranslation();
    const baseId = useId();
    const stageRef = useRef(null);
    const headRef = useRef(null);
    const tabRefs = useRef([]);
    const listRef = useRef(null);
    const progressRef = useRef(null);
    const frame = useRef(0);
    // Chip bosilgan yil: silliq aylanish davomida (va oxirgi yillar ro'yxat tepasiga yeta olmasa ham) shu chip faol
    // turadi — oraliq yillarga sakramaydi. Foydalanuvchi ro'yxatni o'zi aylantirsa, qulf yechiladi.
    const lockedYear = useRef(null);
    const inView = useInViewOnce(stageRef);
    const headInView = useInViewOnce(headRef);
    const tilt = useCardTilt();
    const [active, setActive] = useState(0);
    const [currentYear, setCurrentYear] = useState(PERIODS[0].years[0]);
    const [video, setVideo] = useState(false);

    // Barcha yillar ro'yxati (til o'zgarganda qayta)
    const byYear = useMemo(() => {
        const map = {};
        ALL_YEARS.forEach((year) => {
            map[year] = yearItems(i18n, t, year);
        });
        return map;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [t, i18n.language]);
    const total = ALL_YEARS.reduce((sum, year) => sum + byYear[year].length, 0);
    const maxYear = Math.max(1, ...ALL_YEARS.map((year) => byYear[year].length));
    const periodTotals = PERIODS.map((p) => p.years.reduce((sum, year) => sum + byYear[year].length, 0));
    const period = PERIODS[active];
    const periodTotal = periodTotals[active];

    const selectPeriod = (index, focus = false) => {
        setActive(index);
        setCurrentYear(PERIODS[index].years[0]);
        lockedYear.current = null;
        progressRef.current?.style.setProperty("--p", "0");
        if (focus) tabRefs.current[index]?.focus();
    };

    const onTabKeyDown = (e) => {
        const last = PERIODS.length - 1;
        let next = null;
        if (e.key === "ArrowRight") next = active === last ? 0 : active + 1;
        else if (e.key === "ArrowLeft") next = active === 0 ? last : active - 1;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = last;
        if (next === null) return;
        e.preventDefault();
        selectPeriod(next, true);
    };

    // offsetTop yopishqoq sarlavhadan emas, oddiy <section data-year> blokdan (sticky element siljishini qaytaradi)
    const blockOf = (year) => listRef.current?.querySelector(`[data-year="${year}"]`);

    const goToYear = (year) => {
        const list = listRef.current;
        const block = blockOf(year);
        if (!list || !block) return;
        lockedYear.current = year;
        setCurrentYear(year);
        list.scrollTo({top: block.offsetTop, behavior: motionDisabled() ? "auto" : "smooth"});
    };

    const unlockYear = () => {
        lockedYear.current = null;
    };

    // Aylantirilganda: joriy yil (yuqori chetdan o'tgan oxirgi blok) va o'qish chizig'i (--p 0…1), kadrda bir marta
    const onListScroll = () => {
        if (frame.current) return;
        frame.current = requestAnimationFrame(() => {
            frame.current = 0;
            const list = listRef.current;
            if (!list) return;
            const max = list.scrollHeight - list.clientHeight;
            let year = period.years[0];
            period.years.forEach((y) => {
                const block = blockOf(y);
                if (block && block.offsetTop <= list.scrollTop + 8) year = y;
            });
            // Ro'yxat oxiriga yetganda oxirgi yil (uning bloki tepaga chiqa olmaydi)
            if (max > 0 && list.scrollTop >= max - 2) year = period.years[period.years.length - 1];
            setCurrentYear(lockedYear.current ?? year);
            progressRef.current?.style.setProperty("--p", max > 0 ? (list.scrollTop / max).toFixed(3) : "0");
        });
    };

    const stats = (
        <dl ref={headRef} className={styles.stats}>
            <div className={styles.stat}>
                <dt>{t("StartHistory.projectsLabel")}</dt>
                <dd><Odometer value={total} run={headInView}/></dd>
            </div>
            <div className={styles.stat}>
                <dt>{t("StartHistory.yearsLabel")}</dt>
                <dd><Odometer value={ALL_YEARS.length} run={headInView}/></dd>
            </div>
            <div className={styles.stat}>
                <dt>{t("StartHistory.periodLabel")}</dt>
                <dd className={styles.statRange}>{ALL_YEARS[0]}–{ALL_YEARS[ALL_YEARS.length - 1]}</dd>
            </div>
        </dl>
    );

    return (
        <Section id="history" tone="inverse" className={styles.section}>
            <div className={styles.blueprint} aria-hidden="true"><span className={styles.plane}/></div>
            <span className={styles.glowA} aria-hidden="true"/>
            <span className={styles.glowB} aria-hidden="true"/>
            {/* Fonda katta xira davr yozuvi: davr almashganda yangisi suriladi */}
            <span key={period.label} className={styles.ghost} aria-hidden="true">{period.label.replace(/\s/g, "")}</span>

            <SectionHeading title={t("StartHistory.ourHistory")} lead={t("StartHistory.title")}
                            className={styles.heading} action={stats}/>

            <div ref={stageRef} className={styles.stage} data-inview={inView || undefined}>
                <div className={styles.toolbar}>
                    {/* Davrlar: kartochkalar + ostida to'luvchi chiziq va uchuvchi nuqta */}
                    <div className={styles.timeline} style={{"--index": active, "--count": PERIODS.length}}>
                        <div className={styles.capsules} role="tablist" aria-label={t("StartHistory.ourHistory")}
                             onKeyDown={onTabKeyDown}>
                            {PERIODS.map((p, i) => (
                                <button key={p.label} ref={(el) => (tabRefs.current[i] = el)} type="button" role="tab"
                                        id={`${baseId}-tab-${i}`} aria-controls={`${baseId}-panel`}
                                        aria-selected={i === active} tabIndex={i === active ? 0 : -1}
                                        className={styles.capsule} data-done={i < active || undefined}
                                        style={{"--i": i}} onClick={() => selectPeriod(i)}>
                                    <span className={styles.capsuleRange}>{p.label}</span>
                                    <span className={styles.capsuleMeta}>
                                        <b>{periodTotals[i]}</b> {t("StartHistory.projectsShort")}
                                    </span>
                                    <Sparkline counts={p.years.map((year) => byYear[year].length)} max={maxYear}/>
                                </button>
                            ))}
                        </div>
                        <div className={styles.rail} aria-hidden="true">
                            <span className={styles.railFill}/>
                            {PERIODS.map((p, i) => (
                                <span key={p.label} className={styles.railNode} data-on={i <= active || undefined}
                                      style={{"--i": i}}/>
                            ))}
                            <span className={styles.railMover}><span className={styles.railDot}/></span>
                        </div>
                    </div>

                    <button type="button" className={styles.videoCard} onClick={() => setVideo(true)}>
                        <span className={styles.videoThumb} aria-hidden="true">
                            <Picture src={VIDEO_THUMB} alt="" width="240" height="150" loading="lazy" decoding="async"/>
                            <span className={styles.videoIcon}><IconPlay size={14}/></span>
                        </span>
                        <span className={styles.videoText}>
                            <span className={styles.videoTitle}>{t("Common.watchVideo")}</span>
                            <span className={styles.videoSub}>YouTube</span>
                        </span>
                    </button>
                </div>

                <div id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${active}`}
                     className={styles.panel}>
                    {/* Davr rasmi: bitta 3D kartochka (egilish tashqi elementda, varaq aylanishi ichkisida) */}
                    <figure className={styles.media} {...tilt}>
                        <div key={period.image} className={styles.flip}>
                            <div className={styles.mediaInner}>
                                <Picture src={period.image} alt="" width="500" height="460" loading="lazy" decoding="async"/>
                                <span className={styles.glare} aria-hidden="true"/>
                            </div>
                            <figcaption className={styles.mediaCaption}>
                                <span className={styles.mediaPeriod}>{period.label}</span>
                                <span className={styles.mediaFacts}>
                                    <span><b>{periodTotal}</b> {t("StartHistory.projectsShort")}</span>
                                    <span><b>{period.years.length}</b> {t("StartHistory.yearsShort")}</span>
                                </span>
                            </figcaption>
                        </div>
                    </figure>

                    <div className={styles.content}>
                        <div className={styles.yearChips}>
                            {period.years.map((year) => (
                                <button key={year} type="button" className={styles.yearChip}
                                        aria-pressed={year === currentYear} onClick={() => goToYear(year)}>
                                    {year}
                                    <span className={styles.chipCount}>{byYear[year].length}</span>
                                </button>
                            ))}
                        </div>
                        <div className={styles.listWrap}>
                            <div key={active} ref={listRef} className={styles.years} tabIndex={0}
                                 onScroll={onListScroll} onWheel={unlockYear} onTouchStart={unlockYear}
                                 onPointerDown={unlockYear} onKeyDown={unlockYear} aria-label={period.label}>
                                {period.years.map((year) => {
                                    const count = byYear[year].length;
                                    const share = periodTotal ? count / periodTotal : 0;
                                    return (
                                        <section key={year} data-year={year} className={styles.year}
                                                 aria-labelledby={`${baseId}-y${year}`}>
                                            <h3 id={`${baseId}-y${year}`} className={styles.yearTitle}>
                                                {t(`StartHistory.${year}`)}
                                                <span className={styles.yearCount}>{count}</span>
                                                <span className={styles.share} aria-hidden="true">
                                                    <span className={styles.shareBar}>
                                                        <span style={{"--share": share.toFixed(3)}}/>
                                                    </span>
                                                    {Math.round(share * 100)}%
                                                </span>
                                            </h3>
                                            <ol className={styles.list}>
                                                {byYear[year].map((text, n) => (
                                                    <li key={n} style={{"--n": Math.min(n, 10)}}>{text}</li>
                                                ))}
                                            </ol>
                                        </section>
                                    );
                                })}
                            </div>
                            <span ref={progressRef} className={styles.progress} aria-hidden="true"><span/></span>
                        </div>
                    </div>
                </div>
            </div>

            <Modal open={video} onClose={() => setVideo(false)} size="lg" title={t("StartHistory.ourHistory")}>
                <div className={styles.videoFrame}>
                    <iframe src={VIDEO_URL} title={t("StartHistory.ourHistory")}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen/>
                </div>
            </Modal>
        </Section>
    );
}
