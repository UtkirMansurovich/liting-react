import React, {useCallback, useId, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {Button, Modal, Section, SectionHeading} from "../../ui";
import {IconArrowRight} from "../../ui/icons";
import {IconMail, IconPin} from "../Header/icons";
import {EMAIL, MAP_URL} from "../Header/siteInfo";
import {motionDisabled, useInViewOnce, useProgress} from "../../ui/motion";
import {ACTIVITIES} from "./aboutData";
import styles from "./About.module.css";
import {Picture} from "../../ui/Picture";

const PROJECTS = 2000;

const pad2 = (n) => String(n).padStart(2, "0");
const trimEnd = (s) => s.trim().replace(/[;.,\s]+$/, "");

/**
 * Ro'yxat bandini kartochka uchun tuzilmaga soladi:
 *   «sarlavha: a; b; c» → sarlavha + teglar; «sarlavha: izoh» → sarlavha + izoh; {text, children} → ichki ro'yxat.
 * Ikki nuqta faqat boshida (120 belgigacha) bo'lsa hisobga olinadi.
 */
function parseItem(item) {
    if (typeof item !== "string") {
        return {head: trimEnd(item.text), list: item.children.map(trimEnd)};
    }
    const text = trimEnd(item);
    const colon = text.indexOf(":");
    if (colon > 0 && colon < 120) {
        const head = text.slice(0, colon).trim();
        const rest = text.slice(colon + 1).trim();
        const parts = rest.split(";").map(trimEnd).filter(Boolean);
        return parts.length > 1 ? {head, tags: parts} : {head, detail: rest};
    }
    return {head: text};
}

function ActivityCards({items}) {
    return (
        <ol className={styles.cards} role="list">
            {items.map((item, i) => {
                const {head, detail, tags, list} = parseItem(item);
                const wide = Boolean(tags || list) || head.length + (detail?.length ?? 0) > 110;
                return (
                    <li key={`${i}-${head}`} className={styles.card} data-wide={wide || undefined} style={{"--i": Math.min(i, 10)}}>
                        <span className={styles.cardNum} aria-hidden="true">{pad2(i + 1)}</span>
                        <div className={styles.cardBody}>
                            <p className={styles.cardHead}>{head}</p>
                            {detail && <p className={styles.cardDetail}>{detail}</p>}
                            {tags && (
                                <ul className={styles.tags}>
                                    {tags.map((tag) => <li key={tag}>{tag}</li>)}
                                </ul>
                            )}
                            {list && (
                                <ul className={styles.subList}>
                                    {list.map((entry) => <li key={entry}>{entry}</li>)}
                                </ul>
                            )}
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}

/** Ikki yo'nalish orasida o'tish: tablar, suzuvchi tanlov foni (CSS translateX), ←/→ Home/End. */
function ActivityTabs({current, onChange, panelId}) {
    const {t} = useTranslation();
    const index = Math.max(0, ACTIVITIES.findIndex((a) => a.buttonKey === current));
    const refs = useRef([]);

    const onKeyDown = (e) => {
        const last = ACTIVITIES.length - 1;
        const next = {ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: last}[e.key];
        if (next === undefined) return;
        e.preventDefault();
        const target = (next + ACTIVITIES.length) % ACTIVITIES.length;
        onChange(ACTIVITIES[target].buttonKey);
        refs.current[target]?.focus();
    };

    return (
        <div className={styles.tabs} role="tablist" aria-label={t("StartAbout.activities")}
             style={{"--index": index, "--count": ACTIVITIES.length}} onKeyDown={onKeyDown}>
            <span className={styles.tabPill} aria-hidden="true"/>
            {ACTIVITIES.map((a, i) => (
                <button key={a.buttonKey} ref={(el) => { refs.current[i] = el; }} type="button" role="tab"
                        className={styles.tab} aria-selected={i === index} aria-controls={panelId}
                        tabIndex={i === index ? 0 : -1} onClick={() => onChange(a.buttonKey)}>
                    {t(a.buttonKey)}
                </button>
            ))}
        </div>
    );
}

function ActivityFooter({onClose}) {
    const {t} = useTranslation();
    return (
        <div className={styles.footer}>
            <div className={styles.footerContact}>
                <p className={styles.footerLabel}>{t("StartAbout.contactUs")}</p>
                <div className={styles.footerLinks}>
                    <a href={`mailto:${EMAIL}`} className={styles.footerLink}><IconMail/><span>{EMAIL}</span></a>
                    <a href={MAP_URL} className={styles.footerLink} target="_blank" rel="noopener noreferrer">
                        <IconPin/><span>{t("TopBar.address")}</span>
                    </a>
                </div>
            </div>
            <Button variant="secondary" onClick={onClose}>{t("Common.close")}</Button>
        </div>
    );
}

const Svg = ({children}) => (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        {children}
    </svg>
);

// Yo'nalish ikonkalari: izlanish (kompas) va tadqiqot (atom)
const ACTIVITY_ICONS = {
    "StartAbout.development": <Svg><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></Svg>,
    "StartAbout.design": (
        <Svg>
            <circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="9" ry="3.8"/>
            <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)"/>
            <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(120 12 12)"/>
        </Svg>
    ),
};

/**
 * Kompozitsiya sichqoncha bilan yengil egiladi (3D), qatlamlar turli chuqurlikda siljiydi (CSS: --px/--py ×
 * har qatlamning --depth). Faqat sichqonchada; reduced motion / oq-qora rejimda (motionDisabled) — yo'q.
 * Qiymatlar requestAnimationFrame bilan bir kadrda bir marta yoziladi.
 */
function usePointerTilt() {
    const ref = useRef(null);
    const frame = useRef(0);

    const onPointerMove = useCallback((e) => {
        if (e.pointerType !== "mouse" || motionDisabled()) return;
        const el = ref.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 … 0.5
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
            el.style.setProperty("--px", x.toFixed(3));
            el.style.setProperty("--py", y.toFixed(3));
            el.dataset.tilting = "";
        });
    }, []);

    const onPointerLeave = useCallback(() => {
        const el = ref.current;
        cancelAnimationFrame(frame.current);
        if (!el) return;
        el.style.setProperty("--px", "0");
        el.style.setProperty("--py", "0");
        delete el.dataset.tilting;
    }, []);

    return {ref, onPointerMove, onPointerLeave};
}

/**
 * «Biz haqimizda»: qatlamli kompozitsiya — asosiy foto, ustma-ust chiqib turgan ikkinchi foto, orqada nur
 * dog'lari va nuqtali to'r, «2000+» shisha kartochkasi (ekranga kirganda sanaladi). O'ngda sarlavha, matn va
 * ikki faoliyat yo'nalishi kartochkasi (modal oynada ro'yxat). Orqada xira gradientli «ÖZLITINEFTGAZ» watermark. Modal: hero bosh qism, yo'nalishlar orasida tablar, raqamli kartochkalar, kontaktli footer.
 * Paydo bo'lish: bo'lim ekranga kirganda (data-inview) qatlamlar ketma-ket chiqadi — faqat transform/opacity.
 */
export default function About() {
    const {t} = useTranslation();
    const [open, setOpen] = useState(null);
    const activity = ACTIVITIES.find((a) => a.buttonKey === open);
    const closeModal = useCallback(() => setOpen(null), []);
    const panelId = useId();

    const stageRef = useRef(null);
    const inView = useInViewOnce(stageRef);
    const progress = useProgress(inView);
    const tilt = usePointerTilt();
    const count = Math.round(PROJECTS * progress).toLocaleString("ru-RU");
    const total = PROJECTS.toLocaleString("ru-RU");

    return (
        <Section id="about" className={styles.section}>
            <span className={styles.watermark} aria-hidden="true">ÖZLITINEFTGAZ</span>

            <div ref={stageRef} className={styles.layout} data-inview={inView || undefined}>
                <figure ref={tilt.ref} className={styles.media} onPointerMove={tilt.onPointerMove}
                        onPointerLeave={tilt.onPointerLeave}>
                    <span className={`${styles.glow} ${styles.glowWarm}`} aria-hidden="true"/>
                    <span className={`${styles.glow} ${styles.glowCool}`} aria-hidden="true"/>
                    <span className={styles.dots} aria-hidden="true"/>

                    <div className={styles.tiltScene}>
                        <div className={`${styles.layer} ${styles.photoMain}`}>
                            <Picture src="/assets/images/homepage-1/about.jpeg" alt="" width="741" height="630"
                                 loading="lazy" decoding="async"/>
                        </div>
                        <div className={`${styles.layer} ${styles.photoSecond}`}>
                            <Picture src="/assets/images/about-us/history3.jpg" alt="" width="500" height="460"
                                 loading="lazy" decoding="async"/>
                        </div>
                    </div>

                    <figcaption className={`${styles.layer} ${styles.badge}`}>
                        <span className={styles.badgeInner}>
                            <strong className={styles.badgeValue}>
                                <span className={styles.ghost} aria-hidden="true">{total}+</span>
                                <span className={styles.count} aria-hidden="true">{count}+</span>
                                <span className={styles.srOnly}>{total}+</span>
                            </strong>
                            <span className={styles.badgeLabel}>{t("StartAbout.projectLabel")}</span>
                        </span>
                    </figcaption>
                </figure>

                <div className={styles.text}>
                    <SectionHeading eyebrow={t("Title")} title={t("StartAbout.about")} className={styles.heading}/>
                    <p className={`${styles.lead} ${styles.enter}`}>{t("StartAbout.text")}</p>
                    <div className={styles.actions}>
                        {ACTIVITIES.map((a, i) => (
                            <button key={a.buttonKey} type="button" className={`${styles.activity} ${styles.enter}`}
                                    style={{"--i": i + 1}} aria-haspopup="dialog" onClick={() => setOpen(a.buttonKey)}>
                                <span className={styles.activityIcon}>{ACTIVITY_ICONS[a.buttonKey]}</span>
                                <span className={styles.activityText}>
                                    <span className={styles.activityTitle}>{t(a.buttonKey)}</span>
                                    <span className={styles.activityMeta}>
                                        {t("StartAbout.directions", {count: a.items.length})}
                                    </span>
                                </span>
                                <span className={styles.activityArrow}><IconArrowRight size={18}/></span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Keyingi bo'limga o'tish bezagi: ingichka chiziqlar va o'rtada logotip tomchisi */}
            <div className={styles.divider} aria-hidden="true">
                <svg width="14" height="18" viewBox="0 0 14 18" focusable="false">
                    <path d="M7 0.8C4.6 4.6 1 8.4 1 11.8A6 6 0 0 0 13 11.8C13 8.4 9.4 4.6 7 0.8Z" fill="currentColor"/>
                </svg>
            </div>

            <Modal open={Boolean(activity)} onClose={closeModal} contentKey={open}
                   title={activity && t(activity.buttonKey)}
                   icon={activity && ACTIVITY_ICONS[activity.buttonKey]}
                   eyebrow={activity && <span lang="ru">{activity.title}</span>}
                   meta={activity && t("StartAbout.directions", {count: activity.items.length})}
                   headerExtra={activity && <ActivityTabs current={open} onChange={setOpen} panelId={panelId}/>}
                   footer={<ActivityFooter onClose={closeModal}/>}>
                {activity && (
                    <div key={activity.buttonKey} id={panelId} role="tabpanel" lang="ru" className={styles.modalBody}>
                        {activity.intro && <p className={styles.modalLead}>{activity.intro}</p>}
                        <ActivityCards items={activity.items}/>
                    </div>
                )}
            </Modal>
        </Section>
    );
}
