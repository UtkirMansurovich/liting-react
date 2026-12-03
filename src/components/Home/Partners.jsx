import React, {useContext} from "react";
import {useTranslation} from "react-i18next";
import {AppContext} from "../../context";
import {RichText, ScrollRow, Section, SectionHeading} from "../../ui";
import {IconQuote} from "../../ui/icons";
import {pick, useLang} from "../../utills/lang";
import {photoUrl} from "../Blog/BlogCard";
import styles from "./Partners.module.css";

const initials = (name) => (name || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

/** «Bizning hamkorlarimiz»: /api/blog/all/58 — hamkor (ism, lavozim, rasm) va uning fikri. */
export default function Partners() {
    const {t} = useTranslation();
    const lang = useLang();
    const {partners} = useContext(AppContext);
    const list = Array.isArray(partners) ? partners.filter(Boolean) : [];
    if (!list.length) return null;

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
                                    ? <img src={image} alt="" width="64" height="64" loading="lazy" className={styles.avatar}/>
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
