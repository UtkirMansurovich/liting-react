import React from "react";
import {useTranslation} from "react-i18next";
import {Reveal, Section, SectionHeading} from "../../ui";
import {pickStatic, useLang} from "../../utills/lang";
import {SliderOurCategory} from "./departmentsData";
import {assetUrl, Stats} from "./Stats";
import styles from "./Departments.module.css";

/** «Bizning bo'limlarimiz»: bo'limlar to'ri (departmentsData.js) va kompaniya raqamlari. */
export default function Departments() {
    const {t} = useTranslation();
    const lang = useLang();

    const stats = [
        {icon: "/assets/images/svg/1.png", value: 414, label: t("StartOurCategory.service")},
        {icon: "/assets/images/svg/4.png", value: 57, label: t("StartOurCategory.control")},
        {icon: "/assets/images/svg/5.svg", value: 357, label: t("StartOurCategory.construction")},
        {icon: "/assets/images/svg/3.png", value: 2000, suffix: "+", label: t("StartOurCategory.restructured")},
    ];

    return (
        <Section tone="muted">
            <SectionHeading title={t("StartOurCategory.ourCategory")} lead={t("StartOurCategory.text")}/>
            <ul className={styles.grid}>
                {SliderOurCategory.map((item) => (
                    <Reveal as="li" key={item.image} className={styles.item}>
                        <img src={assetUrl(item.image)} alt="" width="600" height="750" loading="lazy" decoding="async"/>
                        <h3 className={styles.title}>{pickStatic(item, "title", lang)}</h3>
                    </Reveal>
                ))}
            </ul>
            <Stats items={stats} className={styles.stats}/>
        </Section>
    );
}
