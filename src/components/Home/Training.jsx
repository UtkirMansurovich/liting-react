import React, {useState} from "react";
import {useTranslation} from "react-i18next";
import {Button, Modal, Reveal, RichText, Section, SectionHeading} from "../../ui";
import {IconArrowRight, IconPlay} from "../../ui/icons";
import {BASE_URL} from "../../utills/constant";
import {pick, useLang} from "../../utills/lang";
import {useFetch} from "../../utills/useFetch";
import iconWoman from "../../images/icon_woman.png";
import iconDiscipline from "../../images/icon_Discipline.png";
import iconTheme from "../../images/icon_theme.png";
import iconMentor from "../../images/icon_mentor.png";
import iconProject from "../../images/icon_project.png";
import iconJob from "../../images/icon_job_profile.png";
import bgImage from "../../images/training.jpg";
import styles from "./Training.module.css";

// Har bir dastur — /api/blog/all/57 (NEFTGAZ MALAKA) dagi yozuv; id'lar avvalgi sahifadagidek.
const PROGRAMS = [
    {id: 120, icon: iconWoman, title: "Training.NewHire", sub: "Training.NewHireSpan"},
    {id: 121, icon: iconDiscipline, title: "Training.Discipline", sub: "Training.DisciplineSpan"},
    {id: 122, icon: iconTheme, title: "Training.ThemeBased", sub: "Training.ThemeBasedSpan"},
    {id: 123, icon: iconMentor, title: "Training.Mentored", sub: "Training.MentoredSpan"},
    {id: 125, icon: iconProject, title: "Training.ProjectBased", sub: "Training.ProjectBasedSpan"},
    {id: 126, icon: iconJob, title: "Training.Job", sub: "Training.JobSpan"},
];

const VIDEO_URL = "https://youtu.be/OHCbiPtMgGg";

/**
 * «NEFTGAZ MALAKA» o'quv markazi: 6 ta dastur, har biri API matni bilan modal oynada ochiladi.
 * Matnlar (/api/blog/all/57?isText=true, ~2.7 MB) birinchi dastur ochilganda yuklanadi, sahifa bilan emas.
 */
export default function Training() {
    const {t} = useTranslation();
    const lang = useLang();
    const [openId, setOpenId] = useState(null);
    const [requested, setRequested] = useState(false);
    const {data, error} = useFetch(requested ? `${BASE_URL}/api/blog/all/57?isText=true` : null);
    const training = data?.object;

    const open = (id) => {
        setRequested(true);
        setOpenId(id);
    };

    const program = PROGRAMS.find((p) => p.id === openId);
    const entry = Array.isArray(training) ? training.find((item) => item?.id === openId) : null;

    return (
        <Section tone="inverse" className={styles.section} style={{"--training-bg": `url(${bgImage})`}}>
            <SectionHeading
                align="center"
                eyebrow={t("Training.Improving")}
                title={t("Training.Enhancing")}
                lead={t("Training.WeBuild")}
            />

            <ul className={styles.grid}>
                {PROGRAMS.map((p) => (
                    <Reveal as="li" key={p.id}>
                        <button type="button" className={styles.program} aria-haspopup="dialog" onClick={() => open(p.id)}>
                            <span className={styles.icon}><img src={p.icon} alt="" width="40" height="40" loading="lazy" decoding="async"/></span>
                            <span className={styles.text}>
                                <span className={styles.title}>{t(p.title)}</span>
                                <span className={styles.sub}>{t(p.sub)}</span>
                            </span>
                            <IconArrowRight size={18} className={styles.arrow}/>
                        </button>
                    </Reveal>
                ))}
            </ul>

            <div className={styles.footer}>
                <Button href={VIDEO_URL} variant="inverse" iconEnd={<IconPlay size={16}/>}>{t("Common.watchVideo")}</Button>
            </div>

            <Modal open={Boolean(program)} onClose={() => setOpenId(null)} title={program && t(program.title)}>
                {entry
                    ? <RichText html={pick(entry, "text", lang)}/>
                    : <p className={styles.empty} role="status">{error ? t("Common.error") : t("Common.loading")}</p>}
            </Modal>
        </Section>
    );
}
