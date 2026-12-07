import React, {useId, useRef} from "react";
import {useTranslation} from "react-i18next";
import {Container, SkeletonNewsGrid} from "../../ui";
import {useInViewOnce} from "../../ui/motion";
import {useFetch} from "../../utills/useFetch";
import {useNearViewport} from "../../utills/useNearViewport";
import {AllNewsLink} from "../Blog/AllNewsLink";
import {DealCell} from "../Blog/DealCell";
import {listUrl} from "../Blog/listUrl";
import {NewsCard} from "../Blog/NewsCard";
import styles from "./RelatedNews.module.css";

const COUNT = 3;

/** Sarlavha so'zlari o'z niqobidan ketma-ket ko'tariladi (--w); oxirgi so'z gradientda. */
function TitleWords({text}) {
    const words = text.split(/\s+/).filter(Boolean);
    return words.map((word, i) => (
        <React.Fragment key={`${word}-${i}`}>
            <span className={styles.word}>
                <span className={styles.wordInner} style={{"--w": i}}
                      data-accent={(words.length > 1 && i === words.length - 1) || undefined}>{word}</span>
            </span>
            {i < words.length - 1 && " "}
        </React.Fragment>
    ));
}

/**
 * Maqola ostida «Boshqa yangiliklar»: shu bo'limning so'nggi yozuvlari (joriy yozuvsiz, 3 ta) 3D kartochkalarda.
 * Ro'yxat sahifasining 1-sahifasi bilan bir xil so'rov (useFetch keshi); bo'lim ekranga ~600px qolganda yuklanadi.
 * Sarlavha qatori: miltillovchi «Eng so'nggi» chipi, so'zma-so'z ko'tariladigan h2, chizilib chiqadigan chiziq va
 * «Barcha yangiliklar» (navbatdagi 3 yozuv rasmlari + jami soni); telefonda havola kartochkalar ostida to'liq kenglikda.
 * O'ram har doim chiziladi (kuzatuv uchun), yozuv bo'lmasa ichi bo'sh.
 */
export function RelatedNews({catId, currentId, lang, allTo}) {
    const {t} = useTranslation();
    const titleId = useId();
    const ref = useRef(null);
    const near = useNearViewport(ref, "600px");
    const inView = useInViewOnce(ref);
    const {data, loading} = useFetch(near ? listUrl(catId, 0) : null);
    const others = (Array.isArray(data?.object) ? data.object : [])
        .filter((item) => item && String(item.id) !== String(currentId));
    const items = others.slice(0, COUNT);
    // Tugmadagi rasmlar — kartochkalarda ko'rsatilmagan navbatdagi yozuvlar (bo'lmasa — shu 3 tasi)
    const next = others.length > COUNT ? others.slice(COUNT) : items;
    const total = data?.totalElements || 0;
    const link = (block) => (
        <AllNewsLink to={allTo} label={t("Article.allNews")} items={next} count={total} block={block}/>
    );

    return (
        <section ref={ref} className={styles.section} data-inview={inView || undefined}
                 aria-labelledby={items.length ? titleId : undefined}>
            {near && loading && !data && (
                <Container><SkeletonNewsGrid count={COUNT} label={t("Article.related")}/></Container>
            )}
            {items.length > 0 && (
                <Container>
                    <div className={styles.head}>
                        <div className={styles.headText}>
                            <p className={styles.eyebrow}>
                                <span className={styles.pulse} aria-hidden="true"/>
                                {t("Common.latest")}
                            </p>
                            <h2 id={titleId} className={styles.title}><TitleWords text={t("Article.related")}/></h2>
                        </div>
                        <span className={styles.line} aria-hidden="true"/>
                        {allTo && <div className={styles.headLink}>{link(false)}</div>}
                    </div>
                    <ul className={styles.grid}>
                        {items.map((item) => (
                            <DealCell key={item.id}>
                                <NewsCard item={item} lang={lang} variant="grid" headingAs="h3"/>
                            </DealCell>
                        ))}
                    </ul>
                    {allTo && <div className={styles.footLink}>{link(true)}</div>}
                </Container>
            )}
        </section>
    );
}
