import React, {useRef} from "react";
import {useTranslation} from "react-i18next";
import {RichText, ScrollRow, Section, SectionHeading} from "../../ui";
import {IconQuote} from "../../ui/icons";
import {BASE_URL} from "../../utills/constant";
import {pick, useLang} from "../../utills/lang";
import {useFetch} from "../../utills/useFetch";
import {useNearViewport} from "../../utills/useNearViewport";
import {photoUrl} from "../Blog/BlogCard";
import styles from "./Partners.module.css";

const initials = (name) => (name || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

/**
 * «Bizning hamkorlarimiz»: /api/blog/all/58 — hamkor (ism, lavozim, rasm) va uning fikri.
 * Ma'lumot bo'lim ekranga yaqinlashganda yuklanadi; yozuv bo'lmasa bo'lim ko'rsatilmaydi.
 */
export default function Partners() {
    const {t} = useTranslation();
    const lang = useLang();
    const sentinelRef = useRef(null);
    const near = useNearViewport(sentinelRef);
    const {data} = useFetch(near ? `${BASE_URL}/api/blog/all/58?isText=true` : null);
    const list = Array.isArray(data?.object) ? data.object.filter(Boolean) : [];
    if (!list.length) return near ? null : <div ref={sentinelRef} aria-hidden="true"/>;

    return (
        <Section tone="muted">
            <SectionHeading title={t("StartClient.title")}/>
            <ScrollRow label={t("StartClient.title")}>
                {list.map((item) => {
                    const name = pick(item, "title", lang);
                    const image = photoUrl(item.mainImage);
                    return (
                        <figure key={item.id} className={styles.card}>
                            <IconQuote size={28} className={styles.quoteIcon}/>
                            {/* <blockquote> emas: template CSS blockquote va uning span'lariga qat'iy uslub beradi */}
                            <div className={styles.quote}>
                                <RichText html={pick(item, "text", lang)} className={styles.text}/>
                            </div>
                            <figcaption className={styles.author}>
                                {image
                                    ? <img src={image} alt="" width="64" height="64" loading="lazy" decoding="async" className={styles.avatar}/>
                                    : <span className={styles.avatar} aria-hidden="true">{initials(name)}</span>}
                                <span className={styles.who}>
                                    <span className={styles.name}>{name}</span>
                                    <span className={styles.role}>{pick(item, "anons", lang)}</span>
                                </span>
                            </figcaption>
                        </figure>
                    );
                })}
            </ScrollRow>
        </Section>
    );
}
