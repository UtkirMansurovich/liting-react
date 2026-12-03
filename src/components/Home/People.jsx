import React, {useState} from "react";
import {useTranslation} from "react-i18next";
import {Grid, Modal, Reveal, RichText, Section, SectionHeading} from "../../ui";
import {IconArrowRight} from "../../ui/icons";
import {pickStatic, useLang} from "../../utills/lang";
import {cheifEngineers, ourMentors} from "../SliderData";
import {assetUrl} from "./Stats";
import styles from "./People.module.css";

function PersonCard({person, lang, onOpen, dark = false}) {
    const {t} = useTranslation();
    const name = pickStatic(person, "fullName", lang);
    const position = pickStatic(person, "position", lang);
    const content = (
        <>
            <span className={styles.photo}>
                <img src={assetUrl(person.image)} alt="" width="400" height="500" loading="lazy" decoding="async"/>
            </span>
            <span className={styles.body}>
                <span className={styles.name}>{name}</span>
                {position && <span className={styles.position}>{position}</span>}
                {onOpen && (
                    <span className={styles.more}>
                        {t("Common.more")}
                        <IconArrowRight size={16}/>
                    </span>
                )}
            </span>
        </>
    );

    return onOpen
        ? <button type="button" className={`${styles.card} ${styles.interactive}`} aria-haspopup="dialog"
                  onClick={() => onOpen(person)}>{content}</button>
        : <div className={`${styles.card} ${dark ? styles.dark : ""}`}>{content}</div>;
}

/** «Loyihaning bosh muhandislari» (GIP): kartochka bosilsa — tarjimai hol va loyihalar ro'yxati (SliderData.js). */
export function ChiefEngineers() {
    const {t} = useTranslation();
    const lang = useLang();
    const [person, setPerson] = useState(null);

    return (
        <Section>
            <SectionHeading title={t("StartService.ourService")} lead={t("StartService.text")}/>
            <Grid as="ul" min="240px" gap="var(--space-5)">
                {cheifEngineers.map((p) => (
                    <Reveal as="li" key={p.id ?? p.image} className={styles.item}>
                        <PersonCard person={p} lang={lang} onOpen={setPerson}/>
                    </Reveal>
                ))}
            </Grid>
            <Modal open={Boolean(person)} onClose={() => setPerson(null)} title={person && pickStatic(person, "fullName", lang)}>
                {person && <RichText html={pickStatic(person, "text", lang)}/>}
            </Modal>
        </Section>
    );
}

/** «Bizning murabbiylarimiz» (to'q bo'lim). */
export function Mentors() {
    const {t} = useTranslation();
    const lang = useLang();
    return (
        <Section tone="inverse">
            <SectionHeading title={t("StartTeam.ourTeam")} lead={t("StartTeam.text")}/>
            <Grid as="ul" min="220px" gap="var(--space-5)">
                {ourMentors.map((p) => (
                    <Reveal as="li" key={p.image} className={styles.item}>
                        <PersonCard person={p} lang={lang} dark/>
                    </Reveal>
                ))}
            </Grid>
        </Section>
    );
}

/** Ikkala bo'lim birga: Home.jsx ularni (SliderData.js bilan) alohida chunk sifatida kech yuklaydi. */
export default function PeopleSections() {
    return (
        <>
            <ChiefEngineers/>
            <Mentors/>
        </>
    );
}
