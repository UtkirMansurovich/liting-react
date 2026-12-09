import React, {useCallback, useContext, useId, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {Link} from "react-router-dom";
import {AppContext} from "../../context";
import {formatDate, isoDate} from "../../utills/dateParts";
import {useLang} from "../../utills/lang";
import {Container, Modal} from "../../ui";
import {IconArrowRight} from "../../ui/icons";
import {motionDisabled, useInViewOnce} from "../../ui/motion";
import {findMenuPath, menuHref} from "../Header/menu";
import styles from "./ScienceCouncil.module.css";
import {Picture} from "../../ui/Picture";

const COUNCIL_CODE = "DSc.23/25.08.2021.T.136.01";
const COUNCIL_MENU_ID = 7; // menyudagi «Научный Совет» (PAGE)
const richMotion = () => !motionDisabled() && window.matchMedia?.("(min-width: 992px) and (hover: hover)").matches;

// ---------- Fon: «molekula» tarmog'i (deterministik, modul yuklanganda bir marta) ----------
function seeded(seed) {
    let s = seed;
    return () => {
        s = (s * 16807) % 2147483647;
        return s / 2147483647;
    };
}

const NETWORK = (() => {
    const rnd = seeded(20210825);
    const nodes = Array.from({length: 34}, () => ({x: -200 + rnd() * 1840, y: -150 + rnd() * 1100, r: 1.6 + rnd() * 2.4}));
    const lines = [];
    nodes.forEach((a, i) => {
        nodes.slice(i + 1).forEach((b) => {
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < 260) lines.push({x1: a.x, y1: a.y, x2: b.x, y2: b.y, o: (1 - d / 260).toFixed(2)});
        });
    });
    return {nodes, lines};
})();

const FACTS = [
    {key: "degrees", value: "PhD · DSc"},
    {key: "specialty", value: "04.00.13"},
];

const TIMELINE = [
    {key: "step1", date: "2020-10-29"},
    {key: "step2", date: "2021-08-25"},
    {key: "step3", year: "2021"},
];

/** Rasm kartochkasining 3D egilishi (--rx/--ry), bir kadrda bir marta. */
function useTilt() {
    const frame = useRef(0);
    const onPointerMove = useCallback((e) => {
        if (e.pointerType !== "mouse" || !richMotion()) return;
        const el = e.currentTarget;
        const rect = el.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
            el.style.setProperty("--rx", x.toFixed(3));
            el.style.setProperty("--ry", y.toFixed(3));
            el.dataset.tilting = "";
        });
    }, []);
    const onPointerLeave = useCallback((e) => {
        cancelAnimationFrame(frame.current);
        const el = e.currentTarget;
        el.style.setProperty("--rx", "0");
        el.style.setProperty("--ry", "0");
        delete el.dataset.tilting;
    }, []);
    return {onPointerMove, onPointerLeave};
}

// Modal bosh qismidagi ikonka: magistr qalpoqchasi (ilmiy daraja)
const IconDegree = () => (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M12 4 2 9l10 5 10-5-10-5Z"/>
        <path d="M6 11.2v4.3c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-4.3M22 9v5"/>
    </svg>
);

/** Aylanuvchi muhr: doira bo'ylab yozuv (textPath), o'rtada «PhD · DSc»; hover'da 3D tanga kabi aylanadi. */
function Seal() {
    const id = useId().replace(/:/g, "");
    return (
        <div className={styles.seal} aria-hidden="true">
            <div className={styles.sealCoin}>
                <svg viewBox="0 0 160 160" width="160" height="160" focusable="false">
                    <defs>
                        <path id={`${id}-ring`} d="M80 80m-60 0a60 60 0 1 1 120 0a60 60 0 1 1-120 0"/>
                    </defs>
                    <circle cx="80" cy="80" r="76" className={styles.sealDisc}/>
                    <circle cx="80" cy="80" r="46" className={styles.sealInner}/>
                    <g className={styles.sealRing}>
                        <text>
                            <textPath href={`#${id}-ring`} textLength="375" lengthAdjust="spacing">
                                SCIENTIFIC COUNCIL • ÖZLITINEFTGAZ •
                            </textPath>
                        </text>
                    </g>
                    <text x="80" y="76" textAnchor="middle" className={styles.sealTop}>PhD</text>
                    <text x="80" y="98" textAnchor="middle" className={styles.sealBottom}>DSc</text>
                </svg>
            </div>
        </div>
    );
}

/**
 * Ilmiy daraja beruvchi ilmiy kengash (avvalgi StartFullWidth). To'q fon: nur dog'lari va sekin aylanuvchi
 * «molekula» tarmog'i; chapda 3D egiluvchi foto kartochka va aylanuvchi muhr; o'ngda eyebrow, qisqa sarlavha,
 * kengash kodi, ikkita fakt kartochkasi (darajalar, mutaxassislik), tashkil etilish timeline'i, to'liq matn modalda
 * («Batafsil») va menyudagi «Научный Совет» sahifasiga havola (menyuda bo'lsa).
 * Ekranga kirganda (data-inview) kartochka yonboshdan 3D burilib keladi, faktlar va timeline ketma-ket chiqadi.
 */
export default function ScienceCouncil() {
    const {t} = useTranslation();
    const lang = useLang();
    const {navParent} = useContext(AppContext);
    const [open, setOpen] = useState(false);
    const closeModal = useCallback(() => setOpen(false), []);
    const stageRef = useRef(null);
    const inView = useInViewOnce(stageRef);
    const tilt = useTilt();

    const councilNode = findMenuPath(navParent, COUNCIL_MENU_ID).at(-1);
    const councilHref = menuHref(councilNode);

    return (
        <section id="science-council" className={styles.section} aria-labelledby="science-council-title">
            <span className={`${styles.glow} ${styles.glowCool}`} aria-hidden="true"/>
            <span className={`${styles.glow} ${styles.glowWarm}`} aria-hidden="true"/>
            <svg className={styles.network} viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice"
                 aria-hidden="true" focusable="false">
                <g className={styles.networkSpin}>
                    {NETWORK.lines.map((l, i) => (
                        <line key={`l${i}`} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} style={{opacity: l.o}}/>
                    ))}
                    {NETWORK.nodes.map((n, i) => (
                        <circle key={`n${i}`} cx={n.x} cy={n.y} r={n.r} style={{"--d": `${(i % 9) * -0.7}s`}}/>
                    ))}
                </g>
            </svg>

            <Container>
                <div ref={stageRef} className={styles.layout} data-inview={inView || undefined}>
                    <figure className={styles.visual} {...tilt}>
                        <div className={styles.photo}>
                            <Picture src="/assets/images/scientific.jpg" alt="" width="1200" height="800"
                                 loading="lazy" decoding="async"/>
                        </div>
                        <Seal/>
                    </figure>

                    <div className={styles.content}>
                        <p className={`${styles.eyebrow} ${styles.enter}`} style={{"--i": 0}}>{t("StartFullWidth.eyebrow")}</p>
                        <h2 id="science-council-title" className={`${styles.title} ${styles.enter}`} style={{"--i": 1}}>
                            {t("StartFullWidth.shortTitle")}
                        </h2>
                        <p className={`${styles.code} ${styles.enter}`} style={{"--i": 2}}>
                            <span className={styles.codeDot} aria-hidden="true"/>{COUNCIL_CODE}
                        </p>

                        <ul className={styles.facts}>
                            {FACTS.map((f, i) => (
                                <li key={f.key} className={`${styles.fact} ${styles.enter}`} style={{"--i": 3 + i}}>
                                    <span className={styles.factLabel}>{t(`StartFullWidth.${f.key}Label`)}</span>
                                    <strong className={styles.factValue}>{f.value}</strong>
                                    <span className={styles.factNote}>{t(`StartFullWidth.${f.key}Note`)}</span>
                                </li>
                            ))}
                        </ul>

                        <ol className={styles.timeline} aria-label={t("StartFullWidth.timeline")}>
                            {TIMELINE.map((s, i) => (
                                <li key={s.key} className={`${styles.step} ${styles.enter}`} style={{"--i": 5 + i}}>
                                    <span className={styles.stepDot} aria-hidden="true"/>
                                    {s.year
                                        ? <time className={styles.stepDate} dateTime={s.year}>{s.year}</time>
                                        : <time className={styles.stepDate} dateTime={isoDate(s.date)}>{formatDate(s.date, lang)}</time>}
                                    <span className={styles.stepText}>{t(`StartFullWidth.${s.key}`)}</span>
                                </li>
                            ))}
                        </ol>

                        <div className={`${styles.actions} ${styles.enter}`} style={{"--i": 8}}>
                            <button type="button" className={styles.toggle} aria-haspopup="dialog" onClick={() => setOpen(true)}>
                                {t("StartFullWidth.more")}
                                <span className={styles.toggleIcon} aria-hidden="true"><IconArrowRight size={16}/></span>
                            </button>
                            {councilHref && (
                                <Link to={councilHref} className={styles.cta}>
                                    <span>{t("StartFullWidth.page")}</span>
                                    <span className={styles.ctaIcon} aria-hidden="true"><IconArrowRight size={16}/></span>
                                </Link>
                            )}
                        </div>
                    </div>
                </div>
            </Container>

            {/* To'liq matn — modalda: bo'lim balandligi doim bir xil */}
            <Modal open={open} onClose={closeModal} size="md" title={t("StartFullWidth.shortTitle")}
                   icon={<IconDegree/>} eyebrow={t("StartFullWidth.eyebrow")} meta={COUNCIL_CODE}
                   footer={councilHref && (
                       <div className={styles.modalFoot}>
                           <Link to={councilHref} className={styles.modalLink} onClick={closeModal}>
                               {t("StartFullWidth.page")} <IconArrowRight size={16}/>
                           </Link>
                       </div>
                   )}>
                <p className={styles.modalText}>{t("StartFullWidth.text")}</p>
            </Modal>
        </section>
    );
}
