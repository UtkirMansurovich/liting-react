import React, {useEffect, useRef, useState} from "react";
import {Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {Button, EmptyState, ScrollRow, Section, SectionHeading, SkeletonRing} from "../../ui";
import {IconArrowRight, IconChevronLeft, IconChevronRight} from "../../ui/icons";
import {motionDisabled, useInViewOnce} from "../../ui/motion";
import {BASE_URL} from "../../utills/constant";
import {pick, useLang} from "../../utills/lang";
import {useFetch} from "../../utills/useFetch";
import {useNearViewport} from "../../utills/useNearViewport";
import {Photo} from "../../ui/Photo";
import {blogHref} from "../Blog/BlogCard";
import {blogsPath} from "../../utills/slug";
import {EMAIL} from "../Header/siteInfo";
import styles from "./Laboratory.module.css";

const CATEGORY = 56;
const CARD_W = 260; // .ringCard kengligi (CSS bilan bir xil) — halqa radiusi shundan
const AUTOPLAY_MS = 4500;
const pad2 = (n) => String(n).padStart(2, "0");
const mod = (n, m) => ((n % m) + m) % m;

// ---------- Laboratoriya turiga mos ikonkalar (name_ru bo'yicha, tartib muhim) ----------
const Svg = ({children}) => (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.75"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>
);
const IconRock = () => <Svg><path d="M3 18l4-7 4 4 3-5 7 8z"/><path d="M3 21h18M7 11l1.5-2.5M14 10l1-2"/></Svg>;
const IconChip = () => (
    <Svg><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 10h4v4h-4zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></Svg>
);
const IconCrack = () => <Svg><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4l-2 5 3 3-2 4 1 4"/></Svg>;
const IconDrill = () => <Svg><path d="M12 2v6M8 8h8l-1 5H9zM10 13l2 9 2-9"/><path d="M5 22h14"/></Svg>;
const IconFlask = () => <Svg><path d="M9 3h6M10 3v6L4.5 19A1.5 1.5 0 0 0 6 21h12a1.5 1.5 0 0 0 1.5-2L14 9V3"/><path d="M7 15h10"/></Svg>;
const IconSoil = () => <Svg><path d="M3 8h18M3 13h18M3 18h18"/><circle cx="7" cy="10.5" r=".6"/><circle cx="15" cy="15.5" r=".6"/><circle cx="11" cy="20" r=".6"/></Svg>;
const IconMicroscope = () => <Svg><path d="M6 21h12M9 17h6M12 17v4M10 4l4 2-3 6-4-2zM14 10a5 5 0 0 1 1 9"/></Svg>;

const LAB_ICONS = [
    [/петрофиз/, IconRock],
    [/асу|управлен/, IconChip],
    [/разруша/, IconCrack],
    [/буров|тампонаж/, IconDrill],
    [/физико|аналитич|хими/, IconFlask],
    [/грунт|геолог/, IconSoil],
];
const labIcon = (item) => {
    const name = String(item?.title_ru ?? "").toLowerCase();
    return (LAB_ICONS.find(([re]) => re.test(name)) ?? [null, IconMicroscope])[1];
};

/** API'da bir laboratoriya bir necha marta kelishi mumkin — sarlavha bo'yicha faqat birinchisi (eng yangisi). */
function uniqueLabs(list) {
    const seen = new Set();
    return list.filter((item) => {
        const key = String(item?.title_ru ?? item?.id).trim().toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

/** Laboratoriya kartochkasi (halqada ham, tekis qatorda ham): rasm, ikonka, raqam, nom, «Batafsil». */
function LabCard({item, lang, index, front, ring, onSelect}) {
    const {t} = useTranslation();
    const Icon = labIcon(item);
    const onClick = (e) => {
        if (ring && !front) {
            e.preventDefault();
            onSelect(index);
        }
    };
    return (
        <Link to={blogHref(item, lang)} className={styles.card} data-front={front || undefined} onClick={onClick}
              tabIndex={ring && !front ? -1 : undefined}>
            <span className={styles.media}>
                <Photo image={item?.mainImage} preset="card" fade width="520" height="400" loading="lazy"
                       decoding="async"/>
                {ring && <span className={styles.scan} aria-hidden="true"/>}
                {ring && <span className={styles.viewfinder} aria-hidden="true"><span/></span>}
            </span>
            <span className={styles.body}>
                <span className={styles.cardTop}>
                    <span className={styles.icon}><Icon/></span>
                    <span className={styles.num} aria-hidden="true">{pad2(index + 1)}</span>
                </span>
                <span className={styles.name}>{pick(item, "title", lang)}</span>
                <span className={styles.more} aria-hidden="true">
                    {t("Common.more")} <IconArrowRight size={14}/>
                </span>
            </span>
        </Link>
    );
}

/**
 * «Sinov bazasi»: laboratoriyalar vitrinasi (yangiliklar lentasi emas — sanalarsiz, takrorlar olib tashlangan).
 * Chapda sarlavha, lead va «xizmatlar» kartasi (tashqi buyurtmachilar uchun, e-mail), o'ngda 3D halqa karusel:
 * kartochkalar silindr bo'ylab (rotateY · translateZ), oldingisida skaner chizig'i va vizor qavslari; sekin avtomatik
 * aylanadi (hover/fokusda, ekrandan tashqarida va harakat o'chiq bo'lsa to'xtaydi), ‹ › / ← → / yon kartochka /
 * pastdagi indeks bilan boshqariladi. Telefonda, reduced motion va oq-qora rejimda — tekis ScrollRow.
 * Ma'lumot (/api/blog/all/56) bo'lim ekranga yaqinlashganda yuklanadi.
 */
export default function Laboratory() {
    const {t} = useTranslation();
    const lang = useLang();
    const wrapRef = useRef(null);
    const ringRef = useRef(null);
    const near = useNearViewport(wrapRef);
    const inView = useInViewOnce(wrapRef);
    const {data, error, retry} = useFetch(near ? `${BASE_URL}/api/blog/all/${CATEGORY}` : null);
    const labs = uniqueLabs(Array.isArray(data?.object) ? data.object.filter(Boolean) : []);
    const count = labs.length;
    // turn — yig'ma burilish (qisqa yo'l bilan aylanish uchun), active — oldingi kartochka
    const [turn, setTurn] = useState(0);
    const [paused, setPaused] = useState(false);
    const active = count ? mod(turn, count) : 0;

    const step = (delta) => setTurn((v) => v + delta);
    const select = (index) => {
        if (!count) return;
        let delta = mod(index - active, count);
        if (delta > count / 2) delta -= count;
        step(delta);
    };

    // Avtomatik aylanish: halqa ko'rinib tursa (≥992px, harakat yoqiq), ekranda bo'lsa va pauza bo'lmasa
    useEffect(() => {
        if (!inView || paused || count < 2 || motionDisabled()) return undefined;
        const id = window.setInterval(() => {
            const ring = ringRef.current;
            if (!ring || ring.offsetParent === null || document.hidden) return;
            const rect = ring.getBoundingClientRect();
            if (rect.bottom < 0 || rect.top > window.innerHeight) return;
            setTurn((v) => v + 1);
        }, AUTOPLAY_MS);
        return () => window.clearInterval(id);
    }, [inView, paused, count]);

    const onKeyDown = (e) => {
        if (e.key === "ArrowRight") step(1);
        else if (e.key === "ArrowLeft") step(-1);
        else return;
        e.preventDefault();
    };

    const angle = count ? 360 / count : 0;
    const radius = count > 2 ? Math.round((CARD_W / 2 / Math.tan(Math.PI / count)) * 1.12) : 0;

    return (
        <Section id="laboratory" tone="muted" className={styles.section} aria-labelledby="home-lab-title">
            <span className={styles.grid} aria-hidden="true"/>
            <span className={styles.ruler} aria-hidden="true"/>
            <span className={styles.glow} aria-hidden="true"/>

            <div ref={wrapRef} className={styles.layout} data-inview={inView || undefined}>
                <div className={styles.intro}>
                    <SectionHeading title={<span id="home-lab-title">{t("Laboratory.Title")}</span>}
                                    lead={t("Laboratory.Text")} className={styles.heading}/>
                    <div className={styles.service}>
                        <p className={styles.serviceTitle}>{t("Laboratory.services")}</p>
                        <p className={styles.serviceText}>{t("Laboratory.Text-2")}</p>
                        <ul className={styles.badges}>
                            {count > 0 && <li><b>{count}</b> {t("Laboratory.labsLabel")}</li>}
                            <li><span className={styles.dot} aria-hidden="true"/>{t("Laboratory.openForClients")}</li>
                        </ul>
                        <div className={styles.actions}>
                            <a href={`mailto:${EMAIL}`} className={styles.contact}>
                                {t("Laboratory.contact")}
                                <span className={styles.contactIcon} aria-hidden="true"><IconArrowRight size={16}/></span>
                            </a>
                            <Link to={blogsPath(labs[0]?.category ?? CATEGORY, lang)} className={styles.allLink}>
                                {t("Common.all")} <IconArrowRight size={16}/>
                            </Link>
                        </div>
                    </div>
                </div>

                <div className={styles.showcase}>
                    {count === 0 && !error && <SkeletonRing label={t("Laboratory.labs")}/>}
                    {count === 0 && error && (
                        <EmptyState variant="error" title={t("Common.error")} headingAs="h3"
                                    action={<Button variant="secondary" onClick={retry}>{t("Common.retry")}</Button>}/>
                    )}
                    {count > 0 && (
                        <>
                            {/* 3D halqa (≥992px, harakat yoqiq) */}
                            <div className={styles.ringArea} role="group" aria-roledescription="carousel"
                                 aria-label={t("Laboratory.labs")} onKeyDown={onKeyDown}
                                 onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}
                                 onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
                                <div className={styles.stage}>
                                    <ul ref={ringRef} className={styles.ring}
                                        style={{"--radius": `${radius}px`, "--turn": turn, "--angle": `${angle}deg`}}>
                                        {labs.map((item, i) => {
                                            const offset = Math.min(mod(i - active, count), mod(active - i, count));
                                            return (
                                                <li key={item.id} className={styles.ringItem} data-offset={offset}
                                                    style={{"--i": i}} aria-hidden={i !== active || undefined}>
                                                    <LabCard item={item} lang={lang} index={i} front={i === active} ring
                                                             onSelect={select}/>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </div>
                                <div className={styles.controls}>
                                    <button type="button" className={styles.arrow} onClick={() => step(-1)}
                                            aria-label={t("Common.prev")}><IconChevronLeft size={18}/></button>
                                    <div className={styles.index}>
                                        {labs.map((item, i) => (
                                            <button key={item.id} type="button" className={styles.indexItem}
                                                    aria-pressed={i === active} onClick={() => select(i)}
                                                    title={pick(item, "title", lang)}>
                                                <span aria-hidden="true">{pad2(i + 1)}</span>
                                                <span className={styles.srOnly}>{pick(item, "title", lang)}</span>
                                            </button>
                                        ))}
                                    </div>
                                    <button type="button" className={styles.arrow} onClick={() => step(1)}
                                            aria-label={t("Common.next")}><IconChevronRight size={18}/></button>
                                </div>
                                <p className={styles.caption} aria-live="polite">
                                    <span className={styles.captionNum}>{pad2(active + 1)} / {pad2(count)}</span>
                                    <span className={styles.captionText}>{pick(labs[active], "title", lang)}</span>
                                </p>
                            </div>

                            {/* Tekis qator: telefon, reduced motion, oq-qora rejim */}
                            <div className={styles.flat}>
                                <ScrollRow label={t("Laboratory.labs")}>
                                    {labs.map((item, i) => <LabCard key={item.id} item={item} lang={lang} index={i}/>)}
                                </ScrollRow>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </Section>
    );
}
