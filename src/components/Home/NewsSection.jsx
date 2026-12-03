import React from "react";
import {useTranslation} from "react-i18next";
import {Button, ScrollRow, Section, SectionHeading} from "../../ui";
import {IconArrowRight} from "../../ui/icons";
import {useLang} from "../../utills/lang";
import {BlogCard} from "../Blog/BlogCard";
import styles from "./NewsSection.module.css";

/**
 * Bosh sahifadagi yozuvlar qatori (yangiliklar, sinov bazasi): sarlavha, lead matnlar,
 * gorizontal kartochkalar va «Barchasi» → /blogs/<categoryId>.
 */
export default function NewsSection({id, title, lead, items, categoryId, tone = "default"}) {
    const {t} = useTranslation();
    const lang = useLang();
    const list = Array.isArray(items) ? items.filter(Boolean) : [];
    const leads = (Array.isArray(lead) ? lead : [lead]).filter(Boolean);

    return (
        <Section tone={tone} aria-labelledby={id}>
            <SectionHeading
                title={<span id={id}>{title}</span>}
                lead={leads[0]}
                action={categoryId && (
                    <Button variant="secondary" to={`/blogs/${categoryId}`} iconEnd={<IconArrowRight size={18}/>}>
                        {t("Common.all")}
                    </Button>
                )}
            />
            {leads.slice(1).map((text) => <p key={text} className={styles.extra}>{text}</p>)}
            {list.length > 0
                ? (
                    <ScrollRow label={title}>
                        {list.map((item) => <BlogCard key={item.id} item={item} lang={lang}/>)}
                    </ScrollRow>
                )
                : <div className={styles.placeholder} aria-hidden="true"/>}
        </Section>
    );
}
