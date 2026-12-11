import React, {useCallback, useEffect, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {Link} from "react-router-dom";
import {Button, Container} from "../../ui";
import {BrandMark} from "../../ui/Loader";
import {IconArrowRight, IconChevronLeft, IconChevronRight, IconPause, IconPlay} from "../../ui/icons";
import {BASE_URL} from "../../utills/constant";
import {formatDate, isoDate, pick, pickAnons, useLang} from "../../utills/lang";
import {useFetch} from "../../utills/useFetch";
import {motionDisabled, smoothScrollTo} from "../../ui/motion";
import {Photo} from "../../ui/Photo";
import {photoAt} from "../../utills/photo";
import {blogHref} from "../Blog/BlogCard";
import {blogsPath} from "../../utills/slug";
import styles from "./Hero.module.css";

const INTERVAL = 8000;

const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
// Scroll'dan keyin ekranda qoladigan ixcham header balandligi (Header.module.css: --header-height − --bar-pad)
const COMPACT_HEADER = 60;
const pad2 = (n) => String(n).padStart(2, "0");
// Spotlight, magnit va parallaks faqat sichqonchali keng ekranda
const richMotion = () => !motionDisabled() && window.matchMedia?.("(min-width: 992px) and (hover: hover)").matches;
const COMPANY = /ÖZLITINEFTGAZ/;

const IconArrowDown = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M12 5v14M6 13l6 6 6-6"/>
    </svg>
);

const IconNews = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M5 4h11a1 1 0 0 1 1 1v14a1 1 0 0 0 1 1H6a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1Z"/>
        <path d="M17 8h2a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2M8 8h5M8 12h5M8 16h3"/>
    </svg>
);

/**
 * Sarlavha so'zlari: har biri maska (overflow: clip) ichida pastdan suzib chiqadi (--w — tartib raqami).
 * «ÖZLITINEFTGAZ» bo'lgan so'z apelsin gradientda. Bo'shliqlar matn tugunlari — ekran o'quvchi oddiy jumla o'qiydi.
 */
function TitleWords({text}) {
    const words = String(text ?? "").split(/\s+/).filter(Boolean);
    return words.map((word, i) => (
        <React.Fragment key={i}>
            {i > 0 && " "}
            <span className={styles.word}>
                <span className={`${styles.wordInner} ${COMPANY.test(word) ? styles.nameMark : ""}`}
                      style={{"--w": Math.min(i, 14)}}>{word}</span>
            </span>
        </React.Fragment>
    ));
}

/** Magnit tugma: sichqoncha yaqinida tugma unga qarab bir necha piksel tortiladi (CSS: translate × --mx/--my). */
function useMagnet() {
    const frame = useRef(0);
    const onPointerMove = useCallback((e) => {
        if (e.pointerType !== "mouse" || !richMotion()) return;
        const el = e.currentTarget;
        const rect = el.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
            el.style.setProperty("--mx", (x * 8).toFixed(2));
            el.style.setProperty("--my", (y * 6).toFixed(2));
        });
    }, []);
    const onPointerLeave = useCallback((e) => {
        cancelAnimationFrame(frame.current);
        e.currentTarget.style.setProperty("--mx", "0");
        e.currentTarget.style.setProperty("--my", "0");
    }, []);
    useEffect(() => () => cancelAnimationFrame(frame.current), []);
    return {onPointerMove, onPointerLeave};
}

/**
 * Bosh sahifa banneri: /api/blog/all/main_slider yozuvlari.
 * Slaydlar ustma-ust turadi va almashadi (react-slick'siz). Avtomatik aylanish: 8 s, sichqoncha ustida
 * yoki fokus ichida bo'lsa to'xtaydi, «pauza» tugmasi bor, prefers-reduced-motion'da o'chiq.
 * Faol bo'lmagan slaydlar visibility: hidden — Tab va ekran o'quvchi ularni o'tkazib yuboradi.
 * Harakat (CSS): yangi rasm kattaroqdan sekin kichrayib ochiladi, chiqayotgani chapga surilib so'nadi (data-leaving),
 * sarlavha so'zma-so'z chiqadi, avtoaylanish paytida joriy segment va keyingi slayd kartochkasi chizig'i to'ladi.
 * Sichqonchali keng ekranda: kursor ortidan yumshoq nur (--sx/--sy), magnit tugmalar, scroll parallaksi (--scroll:
 * rasm sekinroq siljiydi, matn ko'tarilib so'nadi). Hammasi transform/opacity; harakat o'chiq bo'lsa yo'q.
 * Balandlik: ekran minus header (100svh − 72px, desktop'da − 112px), 560…960px.
 * Pastda: chapda shisha boshqaruv paneli (01 / 03, story uslubidagi segmentlar, ‹ › ⏸), o'ngda keyingi slayd
 * kartochkasi, markazda «pastga» tugmasi (keyingi bo'limga silliq scroll).
 */
export default function Hero() {
    const {t} = useTranslation();
    const lang = useLang();
    const {data, loading: isLoading, error, retry} = useFetch(`${BASE_URL}/api/blog/all/main_slider`);
    const slides = Array.isArray(data?.object) ? data.object.filter(Boolean) : [];
    const count = slides.length;

    const [index, setIndex] = useState(0);
    const [leaving, setLeaving] = useState(null);
    const lastIndex = useRef(0);
    const [playing, setPlaying] = useState(() => !prefersReducedMotion());
    const [hovered, setHovered] = useState(false);
    const magnet = useMagnet();

    const go = useCallback((next) => setIndex((next + count) % count), [count]);

    useEffect(() => {
        if (index >= count && count > 0) setIndex(0);
    }, [count, index]);

    // Chiqayotgan slayd (chapga surilib so'nadi)
    useEffect(() => {
        if (lastIndex.current !== index) setLeaving(lastIndex.current);
        lastIndex.current = index;
    }, [index]);

    useEffect(() => {
        if (!playing || hovered || count < 2) return undefined;
        const id = window.setTimeout(() => setIndex((i) => (i + 1) % count), INTERVAL);
        return () => window.clearTimeout(id);
    }, [playing, hovered, count, index]);

    const sectionRef = useRef(null);

    // Scroll parallaksi: --scroll 0…1 (Hero balandligiga nisbatan), bir kadrda bir marta
    useEffect(() => {
        const el = sectionRef.current;
        if (!el) return undefined;
        let frame = 0;
        const update = () => {
            frame = 0;
            if (!richMotion()) {
                el.style.removeProperty("--scroll");
                return;
            }
            const rect = el.getBoundingClientRect();
            const p = Math.min(1, Math.max(0, -rect.top / rect.height));
            el.style.setProperty("--scroll", p.toFixed(3));
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        update();
        window.addEventListener("scroll", onScroll, {passive: true});
        window.addEventListener("resize", onScroll);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
        };
    }, []);

    // Kursor nuri (spotlight)
    const spotFrame = useRef(0);
    const onPointerMove = (e) => {
        if (e.pointerType !== "mouse" || !richMotion()) return;
        const el = sectionRef.current;
        const rect = el.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        cancelAnimationFrame(spotFrame.current);
        spotFrame.current = requestAnimationFrame(() => {
            el.style.setProperty("--sx", `${x.toFixed(0)}px`);
            el.style.setProperty("--sy", `${y.toFixed(0)}px`);
            el.dataset.pointer = "";
        });
    };
    const onPointerLeave = () => {
        cancelAnimationFrame(spotFrame.current);
        delete sectionRef.current?.dataset.pointer;
    };
    useEffect(() => () => cancelAnimationFrame(spotFrame.current), []);

    const scrollDown = () => {
        const el = sectionRef.current;
        if (!el) return;
        smoothScrollTo(() => el.getBoundingClientRect().bottom + window.scrollY - COMPACT_HEADER);
    };
    const next = count > 1 ? slides[(index + 1) % count] : null;
    const nextImage = next ? photoAt(next.mainImage, 160) : undefined;

    const onBlur = (e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setHovered(false);
    };

    return (
        <section ref={sectionRef} id="hero" className={styles.hero} aria-roledescription="carousel" aria-label={t("Title")}
                 data-autoplay={(playing && !hovered && count > 1) || undefined}
                 style={{"--hero-interval": `${INTERVAL}ms`}}
                 onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
                 onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}
                 onFocus={() => setHovered(true)} onBlur={onBlur}>
            {/* Sahifaning h1'i — kompaniya nomi va faoliyati. Ekranda ko'rinmaydi: nom header'da turibdi
                (lockup), Hero tepasida esa slayd ma'lumoti (bo'lim · sana). Slayd sarlavhalaridan (h2) oldin */}
            <h1 className={styles.srOnly}>{t("Title")} — {t("LoadingText.text")}</h1>

            <div className={styles.slides} aria-live={playing && !hovered ? "off" : "polite"}>
                {slides.map((slide, i) => {
                    const active = i === index;
                    return (
                        <div key={slide.id ?? i} className={`${styles.slide} ${active ? styles.active : ""}`}
                             data-leaving={(!active && i === leaving) || undefined}
                             role="group" aria-roledescription="slide" aria-label={`${i + 1} / ${count}`}
                             aria-hidden={!active}>
                            <div className={styles.media}>
                                {/* Ken Burns o'z animatsiyasi bor — fade yo'q */}
                                <Photo className={styles.image} image={slide.mainImage} preset="hero" width="1920"
                                       height="1080" loading={i === 0 ? "eager" : "lazy"} decoding="async"
                                       fetchpriority={i === 0 ? "high" : undefined}/>
                            </div>
                            <div className={styles.shade}/>
                            {/* Kursor nuri: shade ustida, matn ostida */}
                            <span className={styles.spotlight} aria-hidden="true"/>
                            <Container className={styles.content}>
                                {(slide.category || slide.publishDate) && (
                                    <p className={styles.meta}>
                                        {slide.category && <span>{pick(slide.category, "name", lang)}</span>}
                                        {slide.category && formatDate(slide.publishDate, lang) && <span className={styles.metaDot} aria-hidden="true"/>}
                                        {formatDate(slide.publishDate, lang) && (
                                            <time dateTime={isoDate(slide.publishDate)}>{formatDate(slide.publishDate, lang)}</time>
                                        )}
                                    </p>
                                )}
                                <h2 className={styles.title}><TitleWords text={pick(slide, "title", lang)}/></h2>
                                {pickAnons(slide, lang) && <p className={styles.text}>{pickAnons(slide, lang)}</p>}
                                <div className={styles.actions}>
                                    <Link to={blogHref(slide, lang)} className={`${styles.cta} ${styles.ctaPrimary}`} {...magnet}>
                                        <span className={styles.ctaShine} aria-hidden="true"/>
                                        <span className={styles.ctaLabel}>{t("BlogPageCom.readMore")}</span>
                                        <span className={styles.ctaIcon} aria-hidden="true"><IconArrowRight size={18}/></span>
                                    </Link>
                                    {slide.category?.id && (
                                        <Link to={blogsPath(slide.category, lang)} className={`${styles.cta} ${styles.ctaGlass}`} {...magnet}>
                                            <IconNews/>
                                            <span className={styles.ctaLabel}>{pick(slide.category, "name", lang)}</span>
                                        </Link>
                                    )}
                                </div>
                            </Container>
                        </div>
                    );
                })}
            </div>

            {isLoading && count === 0 && (
                <div className={styles.loading} role="status">
                    <BrandMark tone="dark" label={t("Common.loading")} slow={t("Common.slow")}/>
                </div>
            )}
            {!isLoading && error && count === 0 && (
                <div className={styles.loading} style={{zIndex: 1}}>
                    <Button variant="inverse" onClick={retry}>{t("Common.retry")}</Button>
                </div>
            )}

            <Container className={styles.bottom}>
                {count > 1 && (
                    <div className={styles.controlBar}>
                        <span className={styles.counter} aria-hidden="true">
                            <span className={styles.counterCurrent}>{pad2(index + 1)}</span> / {pad2(count)}
                        </span>
                        <ul className={styles.segments}>
                            {slides.map((slide, i) => (
                                <li key={slide.id ?? i}>
                                    <button type="button" className={styles.segment}
                                            data-state={i < index ? "done" : i === index ? "current" : undefined}
                                            aria-current={i === index ? "true" : undefined}
                                            aria-label={t("Common.goToSlide", {n: i + 1})} onClick={() => setIndex(i)}/>
                                </li>
                            ))}
                        </ul>
                        <span className={styles.barDivider} aria-hidden="true"/>
                        <button type="button" className={styles.control} onClick={() => go(index - 1)} aria-label={t("Common.prev")}>
                            <IconChevronLeft size={18}/>
                        </button>
                        <button type="button" className={styles.control} onClick={() => go(index + 1)} aria-label={t("Common.next")}>
                            <IconChevronRight size={18}/>
                        </button>
                        <button type="button" className={styles.control} onClick={() => setPlaying((p) => !p)}
                                aria-label={playing ? t("Common.pause") : t("Common.play")}>
                            {playing ? <IconPause size={14}/> : <IconPlay size={14}/>}
                        </button>
                    </div>
                )}

                <button type="button" className={styles.scrollCue} onClick={scrollDown} aria-label={t("Common.scrollDown")}>
                    <IconArrowDown/>
                </button>

                {next && (
                    <button type="button" className={styles.nextCard} onClick={() => go(index + 1)}
                            aria-label={`${t("Common.nextSlide")}: ${pick(next, "title", lang)}`}>
                        <span className={styles.nextThumb}>
                            {nextImage && <img src={nextImage} alt="" width="96" height="64" loading="lazy" decoding="async"/>}
                        </span>
                        <span className={styles.nextText} aria-hidden="true">
                            <span className={styles.nextLabel}>{t("Common.nextSlide")}</span>
                            <span className={styles.nextTitle}>{pick(next, "title", lang)}</span>
                        </span>
                        {/* Har slaydda qayta mount — chiziq boshidan to'ladi (kartochkaning o'zi fokusni yo'qotmaydi) */}
                        <span key={index} className={styles.nextProgress} aria-hidden="true"/>
                    </button>
                )}
            </Container>
        </section>
    );
}
