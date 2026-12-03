import React from "react";
import {useTranslation} from "react-i18next";
import {Reveal, Section, SectionHeading} from "../../ui";
import {IconExternal} from "../../ui/icons";
import {pickStatic, useLang} from "../../utills/lang";
import {UsefulResourcesData} from "../UsefulResourcesData";
import styles from "./UsefulLinks.module.css";

/** «Foydali manbalar»: davlat portallari va vazirliklar logotiplari (UsefulResourcesData.js). */
export default function UsefulLinks() {
    const {t} = useTranslation();
    const lang = useLang();
    return (
        <Section>
            <SectionHeading title={t("UsefulResources.title")}/>
            <ul className={styles.grid}>
                {UsefulResourcesData.map((item) => (
                    <Reveal as="li" key={item.id} className={styles.item}>
                        <a href={pickStatic(item, "link", lang)} className={styles.link} target="_blank" rel="noopener noreferrer">
                            <span className={styles.logo}>
                                <img src={item.logo} alt="" loading="lazy" decoding="async"/>
                            </span>
                            <span className={styles.name}>{pickStatic(item, "name", lang)}</span>
                            <IconExternal className={styles.external}/>
                        </a>
                    </Reveal>
                ))}
            </ul>
        </Section>
    );
}
