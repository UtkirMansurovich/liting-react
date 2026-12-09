import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {Modal, RichText, ScrollRow, Section} from "../../ui";
import {IconArrowRight, IconChevronLeft, IconChevronRight} from "../../ui/icons";
import {motionDisabled, tokenMs, useCardTilt, useInViewOnce, useProgress} from "../../ui/motion";
import {pickStatic, useLang} from "../../utills/lang";
import {cheifEngineers, ourMentors} from "../SliderData";
import {assetUrl} from "./Stats";
import styles from "./People.module.css";
import {Picture} from "../../ui/Picture";

const pad2 = (n) => String(n).padStart(2, "0");
const clean = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const OTHERS = /^и\s+друг/i; // «и другие …» — ro'yxat oxiridagi izoh, loyiha emas

/** Bio HTML'idagi <li> lar: loyiha soni (izohsiz) va «va boshqalar» bormi. Ro'yxat har tilda bir xil (rus tilida). */
function countProjects(html) {
    const items = (String(html).match(/<li[\s\S]*?<\/li>/g) ?? []).map((li) => clean(li.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ")));
    return {count: items.filter((x) => !OTHERS.test(x)).length, more: items.some((x) => OTHERS.test(x))};
}

const ENGINEERS = cheifEngineers.map((p) => {
    const {count, more} = countProjects(p.text_ru);
    const since = String(p.text_ru).match(/((?:19|20)\d\d)\s*года/)?.[1] ?? null;
    return {...p, projects: count, more, since};
});
const MAX_PROJECTS = Math.max(...ENGINEERS.map((p) => p.projects), 1);
const TOTAL_PROJECTS = ENGINEERS.reduce((sum, p) => sum + p.projects, 0);

/**
 * Bio HTML → {intro: <ul>siz HTML, projects: [{title, types}], notes: [«и другие …»]}.
 * Loyiha turi: boshida «РП «…»» yoki oxirida «(ПТЭО, ТЭО, РП)» / «(РП-2020г.)» qavsida.
 */
function parseBio(html) {
    if (typeof DOMParser === "undefined") return {intro: html, projects: [], notes: []};
    const doc = new DOMParser().parseFromString(String(html ?? ""), "text/html");
    const projects = [];
    const notes = [];
    doc.querySelectorAll("li").forEach((li) => {
        let title = clean(li.textContent).replace(/[;.,]+$/, "");
        if (!title) return;
        if (OTHERS.test(title)) {
            notes.push(title);
            return;
        }
        let types = [];
        // «РП «…»» — tur olib tashlanadi; «ТЭО проекта «…»» — matn o'zgarmaydi, tur chip sifatida ham chiqadi
        const lead = title.match(/^([А-ЯЁA-Z]{2,6})\s+/);
        if (lead) {
            types = [lead[1]];
            if (/^[«"]/.test(title.slice(lead[0].length))) title = title.slice(lead[0].length);
        }
        const tail = title.match(/\s*\(([^()]*)\)$/);
        if (tail) {
            const found = tail[1].match(/[А-ЯЁA-Z]{2,6}(?=[\s,\-–]|$)/g);
            if (found && found.length) {
                types = [...new Set([...types, ...found])];
                title = title.slice(0, tail.index);
            }
        }
        projects.push({title, types});
    });
    doc.querySelectorAll("ul, ol").forEach((list) => list.remove());
    return {intro: doc.body.innerHTML, projects, notes};
}

/** Sanab chiqadigan raqam: joy oxirgi qiymat bo'yicha band, ekran o'quvchiga faqat oxirgi qiymat. */
function Count({value, suffix = "", progress}) {
    const final = `${value}${suffix}`;
    return (
        <span className={styles.count}>
            <span className={styles.countGhost} aria-hidden="true">{final}</span>
            <span className={styles.countLive} aria-hidden="true">{Math.round(value * progress)}{progress === 1 ? suffix : ""}</span>
            <span className={styles.srOnly}>{final}</span>
        </span>
    );
}

/** Uzun lead: 3–4 qatorga qisqartirilgan, «Batafsil» — to'liq matn modalda. */
function ClampedLead({text, title, dark}) {
    const {t} = useTranslation();
    const [open, setOpen] = useState(false);
    const paragraphs = String(text ?? "").split(/\n+/).map(clean).filter(Boolean);
    return (
        <>
            <p className={styles.lead}>{paragraphs.join(" ")}</p>
            <button type="button" className={styles.leadMore} data-dark={dark || undefined} aria-haspopup="dialog"
                    onClick={() => setOpen(true)}>
                {t("Common.more")} <IconArrowRight size={14}/>
            </button>
            <Modal open={open} onClose={() => setOpen(false)} size="md" title={title}>
                <div className={styles.leadFull}>
                    {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
                </div>
            </Modal>
        </>
    );
}

// ======================================================================
// Bosh muhandislar — «Spotlight»
// ======================================================================

/** Telefon/planshet uchun kartochka (ScrollRow ichida). */
function ChiefCard({person, lang, onOpen}) {
    const {t} = useTranslation();
    return (
        <button type="button" className={styles.chiefCard} aria-haspopup="dialog" onClick={onOpen}>
            <span className={styles.chiefCardMedia}>
                <Picture src={assetUrl(person.image)} alt="" width="800" height="900" loading="lazy" decoding="async"/>
            </span>
            <span className={styles.chiefCardBody}>
                <span className={styles.role}>{pickStatic(person, "position", lang)}</span>
                <span className={styles.chiefCardName}>{pickStatic(person, "fullName", lang)}</span>
                <span className={styles.chiefCardMeta}>
                    <b>{person.projects}{person.more ? "+" : ""}</b> {t("People.projectsLabel")}
                    <IconArrowRight size={14}/>
                </span>
            </span>
        </button>
    );
}

/** Muhandis modali tanasi: bio, loyihalar raqamli kartochkalarda (tur chiplari bilan), izohlar. */
function PersonBio({person, lang}) {
    const {t} = useTranslation();
    const html = pickStatic(person, "text", lang);
    const bio = useMemo(() => parseBio(html), [html]);
    const textLang = lang !== "ru" && html === person.text_ru ? "ru" : undefined;
    return (
        <div className={styles.bio} lang={textLang}>
            {bio.intro && <RichText html={bio.intro}/>}
            {bio.projects.length > 0 && (
                <>
                    <h3 className={styles.bioHeading}>
                        {t("People.projects")} <span className={styles.bioCount}>{bio.projects.length}</span>
                    </h3>
                    <ol className={styles.projects}>
                        {bio.projects.map((p, i) => (
                            <li key={i} className={styles.project}>
                                <span className={styles.projectNum} aria-hidden="true">{pad2(i + 1)}</span>
                                <span className={styles.projectTitle}>{p.title}</span>
                                {p.types.length > 0 && (
                                    <span className={styles.projectTypes}>
                                        {p.types.map((type) => <span key={type} className={styles.type}>{type}</span>)}
                                    </span>
                                )}
                            </li>
                        ))}
                    </ol>
                </>
            )}
            {bio.notes.map((note, i) => <p key={i} className={styles.bioNote}>{note}</p>)}
        </div>
    );
}

export function ChiefEngineers() {
    const {t} = useTranslation();
    const lang = useLang();
    const wrapRef = useRef(null);
    const rowRefs = useRef([]);
    const inView = useInViewOnce(wrapRef);
    const progress = useProgress(inView);
    const tilt = useCardTilt();
    const [active, setActive] = useState(0);
    const [modal, setModal] = useState(null); // ochiq muhandis indeksi
    const person = ENGINEERS[active];
    const shown = modal === null ? null : ENGINEERS[modal];
    const count = ENGINEERS.length;
    const title = clean(t("StartService.ourService"));

    const onRosterKey = (e) => {
        const next = {ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: count - 1}[e.key];
        if (next === undefined) return;
        e.preventDefault();
        const target = (next + count) % count;
        setActive(target);
        rowRefs.current[target]?.focus();
    };

    const since = (p) => p.since && <><dt>{t("People.since")}</dt><dd>{p.since}</dd></>;

    return (
        <Section id="chief-engineers" className={styles.chiefs} aria-labelledby="home-chiefs-title">
            <span className={styles.blueprint} aria-hidden="true"/>
            <span className={styles.chiefGlow} aria-hidden="true"/>

            <div ref={wrapRef} className={styles.chiefLayout} data-inview={inView || undefined}>
                <header className={styles.head}>
                    <div className={styles.headText}>
                        <h2 id="home-chiefs-title" className={styles.title}>{title}</h2>
                        <ClampedLead text={t("StartService.text")} title={title}/>
                    </div>
                    <dl className={styles.headStats}>
                        <div>
                            <dt>{t("People.chiefsLabel")}</dt>
                            <dd><Count value={count} progress={progress}/></dd>
                        </div>
                        <div>
                            <dt>{t("People.projectsLabel")}</dt>
                            <dd><Count value={TOTAL_PROJECTS} suffix="+" progress={progress}/></dd>
                        </div>
                    </dl>
                </header>

                {/* ≥992px: katta 3D portret + ro'yxat */}
                <div className={styles.spot}>
                    <div className={styles.portrait} {...tilt}>
                        <div key={active} className={styles.flip}>
                            <div className={styles.portraitMedia}>
                                <Picture src={assetUrl(person.image)} alt="" width="800" height="900" decoding="async"/>
                            </div>
                            <span className={styles.portraitGlare} aria-hidden="true"/>
                            <div className={styles.portraitInfo} aria-live="polite">
                                <span className={styles.role}>{pickStatic(person, "position", lang)}</span>
                                <h3 className={styles.portraitName}>{pickStatic(person, "fullName", lang)}</h3>
                                <dl className={styles.portraitStats}>
                                    <dt>{t("People.projects")}</dt>
                                    <dd>{person.projects}{person.more ? "+" : ""}</dd>
                                    {since(person)}
                                </dl>
                                <button type="button" className={styles.viewProjects} aria-haspopup="dialog"
                                        onClick={() => setModal(active)}>
                                    {t("People.viewProjects")}
                                    <span className={styles.viewIcon} aria-hidden="true"><IconArrowRight size={16}/></span>
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className={styles.rosterWrap} style={{"--index": active}}>
                    <span className={styles.rosterHighlight} aria-hidden="true"/>
                    <ol className={styles.roster} onKeyDown={onRosterKey} aria-label={title}>
                        {ENGINEERS.map((p, i) => (
                            <li key={p.id ?? p.image} className={styles.rosterItem} style={{"--i": i}}>
                                <button ref={(el) => { rowRefs.current[i] = el; }} type="button" className={styles.row}
                                        aria-pressed={i === active} tabIndex={i === active ? 0 : -1}
                                        onClick={() => setActive(i)} onFocus={() => setActive(i)}>
                                    <Picture className={styles.avatar} src={assetUrl(p.image)} alt="" width="48" height="48"
                                         loading="lazy" decoding="async"/>
                                    <span className={styles.rowText}>
                                        <span className={styles.rowName} title={pickStatic(p, "fullName", lang)}>
                                            {pickStatic(p, "fullName", lang)}
                                        </span>
                                        <span className={styles.rowRole}>{pickStatic(p, "position", lang)}</span>
                                    </span>
                                    <span className={styles.rowCount}>
                                        <span className={styles.rowNum}>{p.projects}{p.more ? "+" : ""}</span>
                                        <span className={styles.rowBar} aria-hidden="true"
                                              style={{"--share": p.projects / MAX_PROJECTS}}/>
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ol>
                    </div>
                </div>

                {/* <992px: oddiy karusel */}
                <div className={styles.flat}>
                    <ScrollRow label={title}>
                        {ENGINEERS.map((p, i) => (
                            <ChiefCard key={p.id ?? p.image} person={p} lang={lang} onOpen={() => setModal(i)}/>
                        ))}
                    </ScrollRow>
                </div>
            </div>

            <Modal open={Boolean(shown)} onClose={() => setModal(null)} contentKey={modal}
                   title={shown && pickStatic(shown, "fullName", lang)}
                   icon={shown && <Picture className={styles.modalAvatar} src={assetUrl(shown.image)} alt="" width="60" height="60"/>}
                   eyebrow={shown && pickStatic(shown, "position", lang)}
                   meta={shown && `${t("People.projects")}: ${shown.projects}${shown.more ? "+" : ""}${shown.since ? ` · ${t("People.since")} ${shown.since}` : ""}`}
                   footer={shown && (
                       <div className={styles.modalNav}>
                           <button type="button" className={styles.navBtn}
                                   onClick={() => setModal((modal - 1 + count) % count)}>
                               <IconChevronLeft size={16}/> {t("Common.prev")}
                           </button>
                           <span className={styles.navCount} aria-hidden="true">{pad2(modal + 1)} / {pad2(count)}</span>
                           <button type="button" className={styles.navBtn} onClick={() => setModal((modal + 1) % count)}>
                               {t("Common.next")} <IconChevronRight size={16}/>
                           </button>
                       </div>
                   )}>
                {shown && <PersonBio person={shown} lang={lang}/>}
            </Modal>
        </Section>
    );
}

// ======================================================================
// Murabbiylar — «Faxriylar devori» (coverflow)
// ======================================================================

export function Mentors() {
    const {t} = useTranslation();
    const lang = useLang();
    const wrapRef = useRef(null);
    const trackRef = useRef(null);
    const itemRefs = useRef([]);
    const drag = useRef(null);
    const inView = useInViewOnce(wrapRef);
    const count = ourMentors.length;
    const [active, setActive] = useState(0);
    const title = t("People.mentorsTitle");

    // Har kartochkaning markazdan uzoqligi (--d, kartochka kengligida, ±3) va |d| (--ad) — egrilik CSS'da
    const measure = useCallback(() => {
        const track = trackRef.current;
        if (!track) return;
        const center = track.scrollLeft + track.clientWidth / 2;
        let best = 0;
        let bestDist = Infinity;
        itemRefs.current.forEach((el, i) => {
            if (!el) return;
            const d = (el.offsetLeft + el.offsetWidth / 2 - center) / el.offsetWidth;
            const clamped = Math.max(-3, Math.min(3, d));
            el.style.setProperty("--d", clamped.toFixed(3));
            el.style.setProperty("--ad", Math.abs(clamped).toFixed(3));
            el.style.zIndex = String(10 - Math.round(Math.abs(clamped)));
            if (Math.abs(d) < bestDist) {
                bestDist = Math.abs(d);
                best = i;
            }
        });
        setActive((v) => (v === best ? v : best));
    }, []);

    // O'z «sirpanish» animatsiyamiz (brauzerning smooth scroll'i qisqa va keskin): ease-in-out, masofaga qarab
    // davomiylik; vaqtincha snap o'chadi (data-gliding), foydalanuvchi g'ildirak/sensor/bosish bilan to'xtatadi.
    const glide = useRef(null);
    const stopGlide = useCallback(() => {
        const state = glide.current;
        if (!state) return;
        cancelAnimationFrame(state.frame);
        state.cleanup();
        glide.current = null;
    }, []);
    useEffect(() => stopGlide, [stopGlide]);

    const scrollToIndex = useCallback((index, smooth = true) => {
        const track = trackRef.current;
        const el = itemRefs.current[index];
        if (!track || !el) return;
        stopGlide();
        const max = track.scrollWidth - track.clientWidth;
        const target = Math.max(0, Math.min(max, el.offsetLeft + el.offsetWidth / 2 - track.clientWidth / 2));
        const from = track.scrollLeft;
        const cards = Math.abs(target - from) / el.offsetWidth;
        const duration = smooth && !motionDisabled()
            ? tokenMs("--duration-slow", 400) * Math.min(3, 1.6 + Math.max(0, cards - 1) * 0.3)
            : 0;
        if (duration <= 0 || Math.abs(target - from) < 1) {
            track.scrollLeft = target;
            return;
        }
        track.dataset.gliding = "";
        const interrupt = () => stopGlide();
        const events = ["wheel", "touchstart", "pointerdown"];
        events.forEach((type) => track.addEventListener(type, interrupt, {passive: true}));
        const state = {
            frame: 0,
            cleanup: () => {
                delete track.dataset.gliding;
                events.forEach((type) => track.removeEventListener(type, interrupt));
            },
        };
        glide.current = state;
        const begin = performance.now();
        const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
        const tick = (now) => {
            const t = Math.min(1, (now - begin) / duration);
            track.scrollLeft = from + (target - from) * ease(t);
            if (t < 1) state.frame = requestAnimationFrame(tick);
            else stopGlide();
        };
        state.frame = requestAnimationFrame(tick);
    }, [stopGlide]);

    useEffect(() => {
        const track = trackRef.current;
        if (!track) return undefined;
        let frame = 0;
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(() => { frame = 0; measure(); });
        };
        // Boshida o'rtadagi murabbiy markazda — devor ikki tomonga to'la
        scrollToIndex(Math.floor((count - 1) / 2), false);
        measure();
        track.addEventListener("scroll", onScroll, {passive: true});
        const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onScroll) : null;
        ro?.observe(track);
        return () => {
            cancelAnimationFrame(frame);
            track.removeEventListener("scroll", onScroll);
            ro?.disconnect();
        };
    }, [count, measure, scrollToIndex]);

    const go = (index) => scrollToIndex(Math.max(0, Math.min(count - 1, index)));

    const onKeyDown = (e) => {
        const next = {ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: count - 1}[e.key];
        if (next === undefined) return;
        e.preventDefault();
        go(next);
    };

    // Sichqoncha bilan sudrash (sensor/trackpad — brauzerning o'z aylantirishi)
    const onPointerDown = (e) => {
        if (e.pointerType !== "mouse" || e.button !== 0) return;
        const track = trackRef.current;
        drag.current = {x: e.clientX, left: track.scrollLeft, moved: false, id: e.pointerId};
    };
    const onPointerMove = (e) => {
        const state = drag.current;
        if (!state) return;
        const dx = e.clientX - state.x;
        if (!state.moved) {
            if (Math.abs(dx) <= 5) return;
            // Faqat haqiqiy sudrashda: capture va snap o'chirish (oddiy bosish kartochkaga yetib borsin)
            state.moved = true;
            trackRef.current.dataset.dragging = "";
            trackRef.current.setPointerCapture?.(state.id);
        }
        trackRef.current.scrollLeft = state.left - dx;
    };
    const endDrag = () => {
        const state = drag.current;
        if (!state) return;
        const track = trackRef.current;
        delete track.dataset.dragging;
        drag.current = null;
        if (state.moved) {
            track.dataset.justDragged = "";
            window.setTimeout(() => { delete track.dataset.justDragged; }, 0);
            scrollToIndex(active);
        }
    };
    const onItemClick = (i) => {
        if (trackRef.current?.dataset.justDragged !== undefined) return;
        if (i !== active) go(i);
    };

    const current = ourMentors[active];

    return (
        <Section id="mentors" tone="inverse" className={styles.mentors} aria-labelledby="home-mentors-title">
            <span className={styles.stageLight} aria-hidden="true"/>
            <span className={styles.floor} aria-hidden="true"/>
            <span className={styles.sparkles} aria-hidden="true">
                {Array.from({length: 18}, (_, i) => (
                    <span key={i} style={{"--x": `${(i * 53 + 7) % 100}%`, "--y": `${(i * 29 + 11) % 88}%`,
                        "--delay": `${((i * 0.73) % 5).toFixed(2)}s`}}/>
                ))}
            </span>

            <div ref={wrapRef} className={styles.mentorLayout} data-inview={inView || undefined}>
                <header className={styles.mentorHead}>
                    <h2 id="home-mentors-title" className={styles.title}>{title}</h2>
                    <ClampedLead text={t("StartTeam.text")} title={title} dark/>
                </header>

                <div className={styles.wall} role="group" aria-roledescription="carousel" aria-label={title}>
                    <ul ref={trackRef} className={styles.track} tabIndex={0} onKeyDown={onKeyDown}
                        onPointerDown={onPointerDown} onPointerMove={onPointerMove}
                        onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}>
                        {ourMentors.map((p, i) => (
                            <li key={p.image} ref={(el) => { itemRefs.current[i] = el; }} className={styles.mentor}
                                data-front={i === active || undefined} style={{"--i": i}} onClick={() => onItemClick(i)}>
                                <figure className={styles.mentorCard}>
                                    <span className={styles.mentorMedia}>
                                        <Picture src={assetUrl(p.image)} alt="" width="698" height="1000" loading="lazy"
                                             decoding="async" draggable="false"/>
                                    </span>
                                    <figcaption className={styles.mentorInfo}>
                                        <span className={styles.mentorName}>{pickStatic(p, "fullName", lang)}</span>
                                        <span className={styles.mentorRole}>{pickStatic(p, "position", lang)}</span>
                                    </figcaption>
                                </figure>
                            </li>
                        ))}
                    </ul>

                    <div className={styles.wallControls}>
                        <button type="button" className={styles.wallArrow} onClick={() => go(active - 1)}
                                disabled={active === 0} aria-label={t("Common.prev")}>
                            <IconChevronLeft size={18}/>
                        </button>
                        <p className={styles.wallCaption} aria-live="polite">
                            <span className={styles.wallNum}>{pad2(active + 1)} / {pad2(count)}</span>
                            <span key={active} className={styles.wallName}>{pickStatic(current, "fullName", lang)}</span>
                        </p>
                        <button type="button" className={styles.wallArrow} onClick={() => go(active + 1)}
                                disabled={active === count - 1} aria-label={t("Common.next")}>
                            <IconChevronRight size={18}/>
                        </button>
                    </div>
                </div>
            </div>
        </Section>
    );
}

/** Ikkala bo'lim birga: Home.jsx ularni (SliderData.js bilan) alohida chunk sifatida kech yuklaydi. */
export default function PeopleSections() {
    return (
        <>
            <ChiefEngineers/>
            <Mentors/>
        </>
    );
}
