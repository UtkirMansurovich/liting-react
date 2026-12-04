import React, {useCallback, useEffect, useState} from "react";
import {useTranslation} from "react-i18next";
import {Button, Container} from "../../ui";
import {IconArrowRight, IconChevronLeft, IconChevronRight, IconPause, IconPlay} from "../../ui/icons";
import {BASE_URL} from "../../utills/constant";
import {pick, useLang} from "../../utills/lang";
import {useFetch} from "../../utills/useFetch";
import {blogHref, photoUrl} from "../Blog/BlogCard";
import styles from "./Hero.module.css";

const INTERVAL = 8000;

const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Bosh sahifa banneri: /api/blog/all/main_slider yozuvlari.
 * Slaydlar ustma-ust turadi va almashadi (react-slick'siz). Avtomatik aylanish: 8 s, sichqoncha ustida
 * yoki fokus ichida bo'lsa to'xtaydi, «pauza» tugmasi bor, prefers-reduced-motion'da o'chiq.
 * Faol bo'lmagan slaydlar visibility: hidden — Tab va ekran o'quvchi ularni o'tkazib yuboradi.
 * Harakat (CSS): slaydlar crossfade, rasm sekin yaqinlashadi, faol slayd matni pastdan ketma-ket chiqadi,
 * avtoaylanish paytida faol nuqtada progress chizig'i to'ladi (data-autoplay, --hero-interval).
 */
export default function Hero() {
    const {t} = useTranslation();
    const lang = useLang();
    const {data, loading: isLoading} = useFetch(`${BASE_URL}/api/blog/all/main_slider`);
    const slides = Array.isArray(data?.object) ? data.object.filter(Boolean) : [];
    const count = slides.length;

    const [index, setIndex] = useState(0);
    const [playing, setPlaying] = useState(() => !prefersReducedMotion());
    const [hovered, setHovered] = useState(false);

    const go = useCallback((next) => setIndex((next + count) % count), [count]);

    useEffect(() => {
        if (index >= count && count > 0) setIndex(0);
    }, [count, index]);

    useEffect(() => {
        if (!playing || hovered || count < 2) return undefined;
        const id = window.setTimeout(() => setIndex((i) => (i + 1) % count), INTERVAL);
        return () => window.clearTimeout(id);
    }, [playing, hovered, count, index]);

    const onBlur = (e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setHovered(false);
    };

    return (
        <section className={styles.hero} aria-roledescription="carousel" aria-label={t("Title")}
                 data-autoplay={(playing && !hovered && count > 1) || undefined}
                 style={{"--hero-interval": `${INTERVAL}ms`}}
                 onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
                 onFocus={() => setHovered(true)} onBlur={onBlur}>
            {/* h1 slayd sarlavhalaridan (h2) oldin: sarlavhalar tartibi to'g'ri; .slides absolute, joylashuv o'zgarmaydi */}
            <Container className={styles.top}>
                <h1 className={styles.brand}>{t("Title")}</h1>
                <p className={styles.tagline}>{t("LoadingText.text")}</p>
            </Container>

            <div className={styles.slides} aria-live={playing && !hovered ? "off" : "polite"}>
                {slides.map((slide, i) => {
                    const active = i === index;
                    const image = photoUrl(slide.mainImage);
                    return (
                        <div key={slide.id ?? i} className={`${styles.slide} ${active ? styles.active : ""}`}
                             role="group" aria-roledescription="slide" aria-label={`${i + 1} / ${count}`}
                             aria-hidden={!active}>
                            {image && (
                                <img className={styles.image} src={image} alt="" width="1920" height="1080"
                                     loading={i === 0 ? "eager" : "lazy"} decoding="async"
                                     fetchpriority={i === 0 ? "high" : undefined}/>
                            )}
                            <div className={styles.shade}/>
                            <Container className={styles.content}>
                                <h2 className={styles.title}>{pick(slide, "title", lang)}</h2>
                                {pick(slide, "anons", lang) && <p className={styles.text}>{pick(slide, "anons", lang)}</p>}
                                <div className={styles.actions}>
                                    <Button to={blogHref(slide)} size="lg" iconEnd={<IconArrowRight size={18}/>}>
                                        {t("StartBanner.readMore")}
                                    </Button>
                                    {slide.category?.id && (
                                        <Button to={`/blogs/${slide.category.id}`} variant="inverse" size="lg">
                                            {pick(slide.category, "name", lang)}
                                        </Button>
                                    )}
                                </div>
                            </Container>
                        </div>
                    );
                })}
            </div>

            {isLoading && count === 0 && <div className={styles.loading} aria-hidden="true"/>}

            {count > 1 && (
                <Container className={styles.controls}>
                    <button type="button" className={styles.control} onClick={() => go(index - 1)} aria-label={t("Common.prev")}>
                        <IconChevronLeft/>
                    </button>
                    <ul className={styles.dots}>
                        {slides.map((slide, i) => (
                            <li key={slide.id ?? i}>
                                <button type="button" className={styles.dot} aria-current={i === index ? "true" : undefined}
                                        aria-label={t("Common.goToSlide", {n: i + 1})} onClick={() => setIndex(i)}/>
                            </li>
                        ))}
                    </ul>
                    <button type="button" className={styles.control} onClick={() => go(index + 1)} aria-label={t("Common.next")}>
                        <IconChevronRight/>
                    </button>
                    <button type="button" className={styles.control} onClick={() => setPlaying((p) => !p)}
                            aria-label={playing ? t("Common.pause") : t("Common.play")}>
                        {playing ? <IconPause size={16}/> : <IconPlay size={16}/>}
                    </button>
                </Container>
            )}
        </section>
    );
}
