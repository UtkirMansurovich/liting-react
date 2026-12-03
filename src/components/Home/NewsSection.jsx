import React, {useRef} from "react";
import {useTranslation} from "react-i18next";
import {Button, ScrollRow, Section, SectionHeading, SkeletonRow} from "../../ui";
import {IconArrowRight} from "../../ui/icons";
import {BASE_URL} from "../../utills/constant";
import {useLang} from "../../utills/lang";
import {useFetch} from "../../utills/useFetch";
import {useNearViewport} from "../../utills/useNearViewport";
import {BlogCard} from "../Blog/BlogCard";
import styles from "./NewsSection.module.css";

/**
 * Bosh sahifadagi yozuvlar qatori (yangiliklar, sinov bazasi): sarlavha, lead matnlar,
 * gorizontal kartochkalar va «Barchasi» → /blogs/<categoryId>.
 * Yozuvlar (/api/blog/all/<categoryId>) bo'lim ekranga yaqinlashganda yuklanadi; xato bo'lsa qator ko'rsatilmaydi.
 */
export default function NewsSection({id, title, lead, categoryId, tone = "default"}) {
    const {t} = useTranslation();
    const lang = useLang();
    const rowRef = useRef(null);
    const near = useNearViewport(rowRef);
    const {data, error} = useFetch(near ? `${BASE_URL}/api/blog/all/${categoryId}` : null);
    const list = Array.isArray(data?.object) ? data.object.filter(Boolean) : [];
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
            <div ref={rowRef}>
                {list.length > 0 && (
                    <ScrollRow label={title}>
                        {list.map((item) => <BlogCard key={item.id} item={item} lang={lang}/>)}
                    </ScrollRow>
                )}
                {list.length === 0 && !error && <SkeletonRow label={title}/>}
            </div>
        </Section>
    );
}
