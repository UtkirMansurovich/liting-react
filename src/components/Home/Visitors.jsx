import React from "react";
import {useTranslation} from "react-i18next";
import {Section, SectionHeading} from "../../ui";
import {Stats} from "./Stats";

/** «Tashriflar»: sayt statistikasi (raqamlar hozircha statik — avvalgi sahifadagidek). */
export default function Visitors() {
    const {t} = useTranslation();
    const items = [
        {icon: "/assets/images/svg/year.svg", value: 11764, label: t("Visitors.year")},
        {icon: "/assets/images/svg/30-days.svg", value: 2655, label: t("Visitors.month")},
        {icon: "/assets/images/svg/calendar.svg", value: 89, label: t("Visitors.day")},
        {icon: "/assets/images/svg/schedule.svg", value: 15930, label: t("Visitors.total")},
    ];
    return (
        <Section tone="muted" spacing="compact">
            <SectionHeading title={t("Visitors.visit")}/>
            <Stats items={items}/>
        </Section>
    );
}
