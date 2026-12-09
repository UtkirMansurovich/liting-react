import React, {useEffect, useMemo, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {Button, EmptyState, Modal, Section, SkeletonArticle} from "../../ui";
import {IconArrowRight, IconChevronLeft, IconChevronRight, IconPlay} from "../../ui/icons";
import {motionDisabled, richMotion, useCardTilt, useInViewOnce} from "../../ui/motion";
import {prepareHtmlCached} from "../../ui/prepareHtml";
import {BASE_URL} from "../../utills/constant";
import {pick, useLang} from "../../utills/lang";
import {useFetch} from "../../utills/useFetch";
import bgImage from "../../images/training.jpg";
import bgWebp from "../../images/training.webp";
import TrainingProgram from "./TrainingProgram";
import {parseProgram, programCount} from "./trainingParse";
import styles from "./Training.module.css";
import {Picture} from "../../ui/Picture";

const CENTER = "NEFTGAZ MALAKA";
const VIDEO_URL = "https://www.youtube-nocookie.com/embed/OHCbiPtMgGg?autoplay=1";
const pad2 = (n) => String(n).padStart(2, "0");

// ---------- Dastur ikonkalari (yagona uslub: 24px, 1.75 chiziq) ----------
const Svg = ({children, size = 26}) => (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.75"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>
);
const IconTeacher = (p) => <Svg {...p}><rect x="9" y="3" width="12" height="9" rx="1.5"/><path d="M12 8l3-2 2 2 2-2"/><circle cx="6" cy="9" r="2.5"/><path d="M2 21v-3a4 4 0 0 1 4-4h2l3-2"/></Svg>;
const IconCompass = (p) => <Svg {...p}><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></Svg>;
const IconBook = (p) => <Svg {...p}><path d="M4 5a2 2 0 0 1 2-2h5v17H6a2 2 0 0 0-2 2zM20 5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 1 2 2z"/><path d="M7 7h2M15 7h2M7 11h2M15 11h2"/></Svg>;
const IconMentor = (p) => <Svg {...p}><circle cx="8" cy="7" r="3"/><circle cx="17" cy="9" r="2.3"/><path d="M2 20v-1a5 5 0 0 1 10 0v1M13.5 20v-.5a3.5 3.5 0 0 1 7 0v.5"/></Svg>;
const IconLayers = (p) => <Svg {...p}><path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/><path d="M3 17.5l9 5 9-5" opacity=".6"/></Svg>;
const IconBadge = (p) => <Svg {...p}><rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M8 17a4 4 0 0 1 8 0M10 3v2h4V3"/></Svg>;

// Har bir dastur — /api/blog/all/57 (NEFTGAZ MALAKA) dagi yozuv; id'lar avvalgi sahifadagidek.
const PROGRAMS = [
    {id: 120, Icon: IconTeacher, title: "Training.NewHire"},
    {id: 121, Icon: IconCompass, title: "Training.Discipline"},
    {id: 122, Icon: IconBook, title: "Training.ThemeBased"},
    {id: 123, Icon: IconMentor, title: "Training.Mentored"},
    {id: 125, Icon: IconLayers, title: "Training.ProjectBased"},
    {id: 126, Icon: IconBadge, title: "Training.Job"},
];

// Ko'tariluvchi «bilim» zarrachalari: x (%), kechikish (s), davomiylik (s), o'lcham (px) — qat'iy, har renderda bir xil
const PARTICLES = [
    [6, 0, 14, 3], [14, 5, 18, 2], [22, 2, 16, 4], [31, 9, 20, 2], [39, 4, 15, 3], [47, 11, 19, 2], [55, 1, 17, 3],
    [62, 7, 21, 2], [70, 3, 14, 4], [77, 10, 18, 2], [84, 6, 16, 3], [91, 2, 20, 2], [97, 8, 15, 3], [35, 13, 22, 2],
];

/** Fon parallaksi (ref — bo'lim ichidagi element, qiymat <section>'ga yoziladi): bo'lim markazining ekran markazidan siljishi (-1…1) → --scroll; faqat ekranga yaqin bo'lganda. */
function useParallax(ref) {
    useEffect(() => {
        const el = ref.current?.closest("section");
        if (!el || !richMotion() || !("IntersectionObserver" in window)) return undefined;
        let frame = 0;
        const update = () => {
            frame = 0;
            const rect = el.getBoundingClientRect();
            const p = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight;
            el.style.setProperty("--scroll", Math.max(-1, Math.min(1, p)).toFixed(3));
        };
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
        const io = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                update();
                window.addEventListener("scroll", onScroll, {passive: true});
            } else {
                window.removeEventListener("scroll", onScroll);
            }
        });
        io.observe(el);
        return () => {
            io.disconnect();
            window.removeEventListener("scroll", onScroll);
            cancelAnimationFrame(frame);
        };
    }, [ref]);
}

/** Dastur kartochkasi: 3D egiladi (sichqoncha), glare, ikonka va raqam chuqurlikda. */
function ProgramCard({program, index, onOpen}) {
    const {t} = useTranslation();
    const tilt = useCardTilt();
    const {Icon} = program;
    return (
        <button type="button" className={styles.card} aria-haspopup="dialog" onClick={() => onOpen(program.id)} {...tilt}>
            <span className={styles.cardGlare} aria-hidden="true"/>
            <span className={styles.cardNum} aria-hidden="true">{pad2(index + 1)}</span>
            <span className={styles.cardIcon}><Icon/></span>
            <span className={styles.cardTitle}>{t(program.title)}</span>
            <span className={styles.cardMeta}>
                <span>{t("Training.program")} {pad2(index + 1)}</span>
                <span className={styles.cardMore} aria-hidden="true">
                    {t("Common.more")} <IconArrowRight size={14}/>
                </span>
            </span>
        </button>
    );
}

/**
 * Modal ichidagi dasturlar tablari: ←/→ Home/End; qator gorizontal aylanadi (scroll paneli yashirin),
 * chetlarda xiralashish va ‹ › tugmalari faqat o'sha tomonda yana tab bo'lsa ko'rinadi. counts — tabdagi son.
 */
function ProgramTabs({current, onChange, panelId, counts}) {
    const {t} = useTranslation();
    const refs = useRef([]);
    const rowRef = useRef(null);
    const [edges, setEdges] = useState({start: false, end: false});
    const index = Math.max(0, PROGRAMS.findIndex((p) => p.id === current));

    useEffect(() => {
        const row = rowRef.current;
        if (!row) return undefined;
        const update = () => {
            const max = row.scrollWidth - row.clientWidth;
            const next = {start: row.scrollLeft > 2, end: row.scrollLeft < max - 2};
            setEdges((prev) => (prev.start === next.start && prev.end === next.end ? prev : next));
        };
        update();
        row.addEventListener("scroll", update, {passive: true});
        const ro = typeof ResizeObserver === "function" ? new ResizeObserver(update) : null;
        ro?.observe(row);
        return () => {
            row.removeEventListener("scroll", update);
            ro?.disconnect();
        };
    }, []);

    useEffect(() => {
        const row = rowRef.current;
        const tab = refs.current[index];
        if (!row || !tab) return;
        const left = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
        row.scrollTo({left, behavior: motionDisabled() ? "auto" : "smooth"});
    }, [index]);

    const scrollBy = (dir) => {
        const row = rowRef.current;
        if (row) row.scrollBy({left: dir * row.clientWidth * 0.7, behavior: motionDisabled() ? "auto" : "smooth"});
    };

    const onKeyDown = (e) => {
        const last = PROGRAMS.length - 1;
        const next = {ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: last}[e.key];
        if (next === undefined) return;
        e.preventDefault();
        const target = (next + PROGRAMS.length) % PROGRAMS.length;
        onChange(PROGRAMS[target].id);
        refs.current[target]?.focus();
    };

    return (
        <div className={styles.tabsWrap} data-start={edges.start || undefined} data-end={edges.end || undefined}>
            <button type="button" className={styles.tabsArrow} data-side="start" tabIndex={-1} aria-hidden="true"
                    onClick={() => scrollBy(-1)}><IconChevronLeft size={16}/></button>
            <div ref={rowRef} className={styles.tabs} role="tablist" aria-label={t("Training.Training")}
                 onKeyDown={onKeyDown}>
                {PROGRAMS.map((p, i) => (
                    <button key={p.id} ref={(el) => { refs.current[i] = el; }} type="button" role="tab"
                            className={styles.tab} aria-selected={i === index} aria-controls={panelId}
                            tabIndex={i === index ? 0 : -1} onClick={() => onChange(p.id)}>
                        <span className={styles.tabNum} aria-hidden="true">{pad2(i + 1)}</span>
                        {t(p.title)}
                        {counts?.[p.id] != null && <span className={styles.tabCount}>{counts[p.id]}</span>}
                    </button>
                ))}
            </div>
            <button type="button" className={styles.tabsArrow} data-side="end" tabIndex={-1} aria-hidden="true"
                    onClick={() => scrollBy(1)}><IconChevronRight size={16}/></button>
        </div>
    );
}

/**
 * «NEFTGAZ MALAKA» o'quv markazi (to'q bo'lim): chapda belgi, sarlavha, qisqartirilgan lead («Batafsil» → modal),
 * raqamli chiplar va video kartochka (YouTube faqat modal ochilganda); o'ngda 6 ta 3D egiluvchan dastur kartochkasi
 * (bo'limga kelganda «tarqatiladi»). Fon: training.jpg duotonda parallaks bilan, aurora tasma va ko'tariluvchi zarrachalar.
 * Dastur modali: feature bosh qism, dasturlar orasida tablar; matnlar (/api/blog/all/57?isText=true, ~2.7 MB)
 * birinchi dastur ochilganda yuklanadi, sahifa bilan emas.
 */
export default function Training() {
    const {t} = useTranslation();
    const lang = useLang();
    const wrapRef = useRef(null);
    const inView = useInViewOnce(wrapRef);
    useParallax(wrapRef);
    const [openId, setOpenId] = useState(null);
    const [about, setAbout] = useState(false);
    const [video, setVideo] = useState(false);
    const [requested, setRequested] = useState(false);
    const {data, error, retry} = useFetch(requested ? `${BASE_URL}/api/blog/all/57?isText=true` : null);
    const training = data?.object;
    const panelId = "training-program-panel";

    const open = (id) => {
        setRequested(true);
        setOpenId(id);
    };

    const programIndex = PROGRAMS.findIndex((p) => p.id === openId);
    const program = PROGRAMS[programIndex];
    const entry = Array.isArray(training) ? training.find((item) => item?.id === openId) : null;
    const ProgramIcon = program?.Icon;
    // Tablardagi son (o'qituvchilar, yo'nalishlar, fayllar) — matnlar yuklangach
    const counts = useMemo(() => {
        if (!Array.isArray(training)) return null;
        return Object.fromEntries(training.map((item) => [
            item?.id, programCount(parseProgram(prepareHtmlCached(pick(item, "text", lang)))),
        ]));
    }, [training, lang]);

    return (
        <Section id="training" tone="inverse" className={styles.section}
                 aria-labelledby="home-training-title" style={{
                     "--training-bg": `url(${bgImage})`,
                     "--training-bg-webp": `image-set(url(${bgWebp}) type("image/webp"), url(${bgImage}) type("image/jpeg"))`,
                 }}>
            <span className={styles.bg} aria-hidden="true"/>
            <span className={styles.aurora} aria-hidden="true"/>
            <span className={styles.particles} aria-hidden="true">
                {PARTICLES.map(([x, delay, duration, size], i) => (
                    <span key={i} style={{"--x": `${x}%`, "--delay": `${delay}s`, "--life": `${duration}s`, "--size": `${size}px`}}/>
                ))}
            </span>

            <div ref={wrapRef} className={styles.layout} data-inview={inView || undefined}>
                <div className={styles.intro}>
                    <p className={styles.badge}>
                        <span className={styles.badgeMark} aria-hidden="true"><IconBook size={14}/></span>
                        {CENTER}
                    </p>
                    <p className={styles.eyebrow}>{t("Training.Improving")}</p>
                    <h2 id="home-training-title" className={styles.title}>{t("Training.Enhancing")}</h2>
                    <p className={styles.lead}>{t("Training.WeBuild")}</p>
                    <button type="button" className={styles.leadMore} aria-haspopup="dialog" onClick={() => setAbout(true)}>
                        {t("Common.more")} <IconArrowRight size={14}/>
                    </button>

                    <ul className={styles.chips}>
                        <li><b>{PROGRAMS.length}</b> {t("Training.programsLabel")}</li>
                        <li>{t("Training.experts")}</li>
                    </ul>

                    <button type="button" className={styles.video} aria-haspopup="dialog" onClick={() => setVideo(true)}>
                        <span className={styles.videoThumb} aria-hidden="true">
                            <Picture src={bgImage} webp={bgWebp} alt="" width="160" height="100" loading="lazy" decoding="async"/>
                            <span className={styles.videoPlay}><IconPlay size={14}/></span>
                        </span>
                        <span className={styles.videoText}>
                            <span className={styles.videoTitle}>{t("Common.watchVideo")}</span>
                            <span className={styles.videoSub}>{CENTER} · YouTube</span>
                        </span>
                    </button>
                </div>

                <ul className={styles.grid}>
                    {PROGRAMS.map((p, i) => (
                        <li key={p.id} className={styles.cell} style={{"--i": i}}>
                            <ProgramCard program={p} index={i} onOpen={open}/>
                        </li>
                    ))}
                </ul>
            </div>

            <Modal open={Boolean(program)} onClose={() => setOpenId(null)} contentKey={openId}
                   title={program && t(program.title)}
                   icon={ProgramIcon && <ProgramIcon size={22}/>}
                   eyebrow={CENTER}
                   meta={program && `${t("Training.program")} ${pad2(programIndex + 1)} / ${pad2(PROGRAMS.length)}`}
                   headerExtra={program && <ProgramTabs current={openId} onChange={setOpenId} panelId={panelId} counts={counts}/>}>
                <div id={panelId} role="tabpanel">
                    {entry
                        ? <TrainingProgram key={openId} html={pick(entry, "text", lang)} lang={lang}/>
                        : error
                            ? <EmptyState variant="error" title={t("Common.error")} headingAs="h3"
                                          action={<Button onClick={retry}>{t("Common.retry")}</Button>}/>
                            : <SkeletonArticle cover={false}/>}
                </div>
            </Modal>

            <Modal open={about} onClose={() => setAbout(false)} size="md" title={t("Training.Enhancing")}
                   icon={<IconBook size={22}/>} eyebrow={CENTER}>
                <p className={styles.aboutText}>{t("Training.WeBuild")}</p>
            </Modal>

            <Modal open={video} onClose={() => setVideo(false)} size="lg" title={t("Training.Enhancing")}>
                <div className={styles.videoFrame}>
                    <iframe src={VIDEO_URL} title={t("Training.Enhancing")}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen/>
                </div>
            </Modal>
        </Section>
    );
}
