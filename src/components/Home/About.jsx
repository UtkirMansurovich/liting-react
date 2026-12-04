import React, {useState} from "react";
import {useTranslation} from "react-i18next";
import {Modal, Reveal, Section, SectionHeading} from "../../ui";
import {IconArrowRight} from "../../ui/icons";
import {ACTIVITIES} from "./aboutData";
import styles from "./About.module.css";

function ActivityList({items}) {
    return (
        <ul className={styles.list}>
            {items.map((item) => typeof item === "string"
                ? <li key={item}>{item}</li>
                : (
                    <li key={item.text}>
                        {item.text}
                        <ul>{item.children.map((child) => <li key={child}>{child}</li>)}</ul>
                    </li>
                ))}
        </ul>
    );
}

/** «Biz haqimizda»: rasm + «2000+ loyiha» belgisi, matn va ikki faoliyat yo'nalishi (modal oynada ro'yxat). */
export default function About() {
    const {t} = useTranslation();
    const [open, setOpen] = useState(null);
    const activity = ACTIVITIES.find((a) => a.buttonKey === open);

    return (
        <Section>
            <div className={styles.layout}>
                <Reveal as="figure" className={styles.media}>
                    <img src="/assets/images/homepage-1/about.jpeg" alt="" width="741" height="630" loading="lazy"
                         decoding="async"/>
                    <figcaption className={styles.badge}>
                        <img src="/assets/images/banner-icon-01.png" alt="" width="48" height="48" loading="lazy" decoding="async"/>
                        <span>{t("StartAbout.project")}</span>
                    </figcaption>
                </Reveal>

                <Reveal className={styles.text}>
                    <SectionHeading eyebrow={t("Title")} title={t("StartAbout.about")} className={styles.heading}/>
                    <p className={styles.lead}>{t("StartAbout.text")}</p>
                    <div className={styles.actions}>
                        {ACTIVITIES.map((a) => (
                            <button key={a.buttonKey} type="button" className={styles.activity}
                                    aria-haspopup="dialog" onClick={() => setOpen(a.buttonKey)}>
                                <span>{t(a.buttonKey)}</span>
                                <IconArrowRight size={18}/>
                            </button>
                        ))}
                    </div>
                </Reveal>
            </div>

            <Modal open={Boolean(activity)} onClose={() => setOpen(null)} title={activity && t(activity.buttonKey)}>
                {activity && (
                    <div lang="ru" className={styles.modalBody}>
                        <p className={styles.modalTitle}>{activity.title}</p>
                        {activity.intro && <p>{activity.intro}</p>}
                        <ActivityList items={activity.items}/>
                    </div>
                )}
            </Modal>
        </Section>
    );
}
