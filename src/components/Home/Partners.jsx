import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {Button, EmptyState, Section, SkeletonOrbit} from "../../ui";
import {IconChevronLeft, IconChevronRight} from "../../ui/icons";
import {motionDisabled, tokenMs, useCardTilt, useInViewOnce} from "../../ui/motion";
import {BASE_URL} from "../../utills/constant";
import {pick, useLang} from "../../utills/lang";
import {useFetch} from "../../utills/useFetch";
import {useNearViewport} from "../../utills/useNearViewport";
import {photoAt} from "../../utills/photo";
import {LOGO_SRC} from "../Header/siteInfo";
import styles from "./Partners.module.css";

const CATEGORY = 58;
const IMAGE_EXT = /^(jpe?g|png|webp|gif|avif)$/i; // API'da «rasm» sifatida .txt ham bor
const pad2 = (n) => String(n).padStart(2, "0");
const clean = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

const initials = (name) => clean(name).split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

/** HTML → oddiy matn (so'zma-so'z animatsiya uchun). */
function plainText(html) {
    if (typeof DOMParser === "undefined") return clean(String(html ?? "").replace(/<[^>]+>/g, " "));
    return clean(new DOMParser().parseFromString(String(html ?? ""), "text/html").body.textContent);
}

/** Lavozimdan kompaniya nomi: birinchi «…» yoki "…" (ichma-ich qo'shtirnoq bilan), bo'lmasa oxirgi verguldan keyingi qism. */
function companyOf(role) {
    const text = clean(role);
    const start = text.indexOf("«");
    if (start >= 0) {
        let depth = 0;
        for (let i = start; i < text.length; i += 1) {
            if (text[i] === "«") depth += 1;
            if (text[i] === "»") depth -= 1;
            if (depth === 0) return text.slice(start + 1, i);
        }
    }
    const quoted = text.match(/"([^"]{2,60})"/);
    if (quoted) return quoted[1];
    const comma = text.lastIndexOf(",");
    return comma > 0 ? text.slice(comma + 1).trim() || null : null;
}

/** Hamkor rasmi yoki bosh harflar (rasm yo'q / yuklanmadi). */
function Avatar({partner, size, className = ""}) {
    const [failed, setFailed] = useState(false);
    return partner.image && !failed
        ? <img className={`${styles.avatarImg} ${className}`} src={partner.image} alt="" width={size} height={size}
               loading="lazy" decoding="async" draggable="false" onError={() => setFailed(true)}/>
        : <span className={`${styles.avatarInitials} ${className}`} aria-hidden="true">{initials(partner.name)}</span>;
}

/**
 * Orbita: avatarlar qiya ellips bo'ylab (JS har biriga --cos/--sin/--depth yozadi, joylashuv CSS'da cqw/cqh bilan).
 * Tanlangan hamkor doim oldinga (pastki markaz, θ = 90°) aylanib keladi; markazga nur chizig'i.
 */
function Orbit({partners, active, onSelect}) {
    const {t} = useTranslation();
    const itemRefs = useRef([]);
    const rotation = useRef(null); // joriy burilish (radian)
    const count = partners.length;
    const step = (Math.PI * 2) / count;

    const place = useCallback((rot) => {
        itemRefs.current.forEach((el, i) => {
            if (!el) return;
            const angle = Math.PI / 2 + i * step - rot;
            const sin = Math.sin(angle);
            const depth = (sin + 1) / 2;
            el.style.setProperty("--cos", Math.cos(angle).toFixed(4));
            el.style.setProperty("--sin", sin.toFixed(4));
            el.style.setProperty("--depth", depth.toFixed(3));
            el.style.zIndex = String(Math.round(depth * 100));
        });
    }, [step]);

    useEffect(() => {
        const target = active * step;
        const from = rotation.current;
        if (from === null || motionDisabled()) {
            rotation.current = target;
            place(target);
            return undefined;
        }
        // Qisqa yo'l bilan
        let delta = (target - from) % (Math.PI * 2);
        if (delta > Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;
        const duration = tokenMs("--duration-slow", 400) * 2.4;
        if (duration <= 0) {
            rotation.current = from + delta;
            place(rotation.current);
            return undefined;
        }
        const begin = performance.now();
        const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
        let frame = requestAnimationFrame(function tick(now) {
            const p = Math.min(1, (now - begin) / duration);
            rotation.current = from + delta * ease(p);
            place(rotation.current);
            if (p < 1) frame = requestAnimationFrame(tick);
        });
        return () => cancelAnimationFrame(frame);
    }, [active, step, place]);

    const onKeyDown = (e) => {
        const next = {ArrowRight: active + 1, ArrowDown: active + 1, ArrowLeft: active - 1, ArrowUp: active - 1,
            Home: 0, End: count - 1}[e.key];
        if (next === undefined) return;
        e.preventDefault();
        const target = (next + count) % count;
        onSelect(target);
        itemRefs.current[target]?.focus();
    };

    return (
        <div className={styles.orbit} role="group" aria-label={t("Partners.nav")} onKeyDown={onKeyDown}>
            <span className={styles.ring} aria-hidden="true"/>
            <span className={`${styles.ring} ${styles.ringOuter}`} aria-hidden="true"/>
            <span className={styles.beam} aria-hidden="true"><span/></span>
            <span className={styles.core} aria-hidden="true">
                <span className={styles.halo}/>
                <img src={LOGO_SRC} alt="" width="168" height="145" decoding="async"/>
            </span>
            {partners.map((p, i) => (
                <button key={p.id} ref={(el) => { itemRefs.current[i] = el; }} type="button" className={styles.planet}
                        aria-pressed={i === active} tabIndex={i === active ? 0 : -1} onClick={() => onSelect(i)}
                        aria-label={p.name} title={p.name}>
                    <span className={styles.planetInner}>
                        <Avatar partner={p} size={72}/>
                    </span>
                </button>
            ))}
        </div>
    );
}

/**
 * «Hamkorlar ovozi»: /api/blog/all/58 — hamkor (ism, lavozim, rasm) va uning fikri.
 * Chapda katta 3D fikr kartochkasi (so'zma-so'z paydo bo'ladi, 7 s da keyingisi — progress animatsiyasi tugaganda),
 * o'ngda hamkorlar orbitasi (≥992px; telefonda avatarlar qatori), pastda kompaniyalar lentasi (cheksiz, hover'da to'xtaydi).
 * Ma'lumot bo'lim ekranga yaqinlashganda yuklanadi; yozuv bo'lmasa bo'lim ko'rsatilmaydi.
 */
export default function Partners() {
    const {t} = useTranslation();
    const lang = useLang();
    const wrapRef = useRef(null);
    const near = useNearViewport(wrapRef);
    const inView = useInViewOnce(wrapRef);
    const tilt = useCardTilt();
    const {data, error, retry} = useFetch(near ? `${BASE_URL}/api/blog/all/${CATEGORY}?isText=true` : null);
    const [active, setActive] = useState(0);
    const [paused, setPaused] = useState(false);

    const partners = useMemo(() => (Array.isArray(data?.object) ? data.object.filter(Boolean) : []).map((item) => {
        const role = clean(pick(item, "anons", lang));
        return {
            id: item.id,
            name: clean(pick(item, "title", lang)),
            role,
            company: companyOf(role),
            quote: plainText(pick(item, "text", lang)),
            image: IMAGE_EXT.test(item.mainImage?.extension ?? "") ? photoAt(item.mainImage, 320) : undefined,
        };
    }), [data, lang]);
    const count = partners.length;
    const companies = useMemo(() => [...new Set(partners.map((p) => p.company).filter(Boolean))], [partners]);
    const marqueeTail = useMemo(() => {
        if (!companies.length) return [];
        const half = Array.from({length: Math.ceil(12 / companies.length)}, () => companies).flat();
        return [...half.slice(companies.length), ...half]; // [qolgan takrorlar] + [ikkinchi yarmi]
    }, [companies]);

    if (data && !count) return null;

    const current = partners[Math.min(active, count - 1)];
    const go = (index) => setActive((index + count) % count);
    const title = clean(t("StartClient.title"));

    return (
        <Section id="partners" tone="muted" className={styles.section} aria-labelledby="home-partners-title">
            <span className={styles.dots} aria-hidden="true"/>
            <span className={styles.glow} aria-hidden="true"/>

            <div ref={wrapRef} className={styles.layout} data-inview={inView || undefined}>
                <header className={styles.head}>
                    <div>
                        <h2 id="home-partners-title" className={styles.title}>{title}</h2>
                        <p className={styles.lead}>{t("Partners.lead")}</p>
                    </div>
                    {count > 0 && (
                        <p className={styles.countChip}><b>{count}</b> {t("Partners.countLabel")}</p>
                    )}
                </header>

                {!count && !error && <SkeletonOrbit label={title}/>}
                {!count && error && (
                    <EmptyState variant="error" title={t("Common.error")} headingAs="h3"
                                action={<Button variant="secondary" onClick={retry}>{t("Common.retry")}</Button>}/>
                )}

                {current && (
                    <div className={styles.stage}>
                        <div className={styles.quoteSide}
                             onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}
                             onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
                            <figure className={styles.quoteCard} {...tilt}>
                                <span className={styles.quoteGlare} aria-hidden="true"/>
                                <svg className={styles.quoteMark} viewBox="0 0 64 48" aria-hidden="true" focusable="false">
                                    <defs>
                                        <linearGradient id="partners-quote-grad" x1="0" y1="0" x2="1" y2="1">
                                            <stop offset="0" style={{stopColor: "var(--color-accent-vivid)"}}/>
                                            <stop offset="1" style={{stopColor: "var(--color-wordmark-end)"}}/>
                                        </linearGradient>
                                    </defs>
                                    <path fill="url(#partners-quote-grad)"
                                          d="M0 48V28C0 12 8 3 24 0l3 6C18 9 13 15 13 22h11v26zm36 0V28c0-16 8-25 24-28l3 6c-9 3-14 9-14 16h11v26z"/>
                                </svg>
                                <div aria-live="polite">
                                    <blockquote key={current.id} className={styles.quote}>
                                        {current.quote.split(" ").map((word, i) => (
                                            <React.Fragment key={i}>
                                                <span className={styles.word} style={{"--w": i}}>{word}</span>{" "}
                                            </React.Fragment>
                                        ))}
                                    </blockquote>
                                </div>
                                <figcaption key={`a-${current.id}`} className={styles.author}>
                                    <span className={styles.authorAvatar}><Avatar partner={current} size={64}/></span>
                                    <span className={styles.who}>
                                        <span className={styles.name}>{current.name}</span>
                                        <span className={styles.role}>{current.role}</span>
                                    </span>
                                </figcaption>
                            </figure>

                            <div className={styles.controls}>
                                <button type="button" className={styles.arrow} onClick={() => go(active - 1)}
                                        aria-label={t("Common.prev")}><IconChevronLeft size={18}/></button>
                                <span className={styles.counter} aria-hidden="true">
                                    {pad2(active + 1)} <span>/ {pad2(count)}</span>
                                </span>
                                <button type="button" className={styles.arrow} onClick={() => go(active + 1)}
                                        aria-label={t("Common.next")}><IconChevronRight size={18}/></button>
                                {/* Avtomatik almashish: progress animatsiyasi tugaganda keyingisi (reduced/bw'da animatsiya yo'q) */}
                                <span className={styles.progress} aria-hidden="true">
                                    <span key={active} data-paused={paused || !inView || undefined}
                                          onAnimationEnd={() => go(active + 1)}/>
                                </span>
                            </div>
                        </div>

                        <Orbit partners={partners} active={active} onSelect={setActive}/>

                        {/* <992px: avatarlar qatori */}
                        <div className={styles.picker} role="group" aria-label={t("Partners.nav")}>
                            {partners.map((p, i) => (
                                <button key={p.id} type="button" className={styles.pick} aria-pressed={i === active}
                                        onClick={() => setActive(i)} aria-label={p.name} title={p.name}>
                                    <Avatar partner={p} size={56}/>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {companies.length > 0 && (
                    <div className={styles.marquee}>
                        <ul className={styles.marqueeTrack} aria-label={title}>
                            {companies.map((c) => <li key={c}>{c}</li>)}
                            {/* Lentaning yarmi ekrandan keng bo'lsin: nomlar kamida 12 ta bo'lguncha takrorlanadi, keyin ikkinchi yarmi */}
                            {marqueeTail.map((c, i) => <li key={`dup-${i}`} aria-hidden="true" data-dup="">{c}</li>)}
                        </ul>
                    </div>
                )}
            </div>
        </Section>
    );
}
