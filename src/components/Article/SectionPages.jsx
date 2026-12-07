import React, {useEffect, useMemo, useRef} from "react";
import {Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {IconArrowRight} from "../../ui/icons";
import {useCardTilt} from "../../ui/motion";
import {findMenuPath, menuHref, menuLabel, prepareMenu} from "../Header/menu";
import {MenuIcon} from "../Header/menuIcons";
import styles from "./SectionPages.module.css";

/**
 * Joriy sahifa tegishli bo'lim sahifalari — menyu daraxtidan, admin panelda qo'shilgan bo'lim ham avtomatik chiqadi.
 * Guruh: sahifaning o'z bolalari bo'lsa — o'zi (masalan «Ilmiy kengash» + a'zolar, e'lonlar…), aks holda
 * ota bo'limi. Ro'yxat: guruhning o'zi (havolasi bo'lsa) + havolali ko'rinadigan bolalari (prepareMenu).
 *   → {items: [{id, label, to, node, current}], index, parent: {label, to} | null}
 * parent — sarlavha ustidagi chip uchun (sahifaning ota bo'limi; ildiz element bo'lsa null).
 */
export function useSectionPages(navParent, catId, lang) {
    return useMemo(() => {
        const empty = {items: [], index: -1, parent: null};
        const path = findMenuPath(prepareMenu(navParent), catId);
        const node = path.at(-1);
        if (!node) return empty;
        const parentNode = path.at(-2);
        const parent = parentNode ? {label: menuLabel(parentNode, lang), to: menuHref(parentNode, lang)} : null;
        const group = node.children?.length ? node : parentNode;
        if (!group) return {...empty, parent};
        const nodes = [group, ...(group.children || [])].filter((item) => menuHref(item, lang));
        const items = nodes.map((item) => ({
            id: item.id,
            node: item,
            label: menuLabel(item, lang),
            to: menuHref(item, lang),
            current: String(item.id) === String(catId),
        })).filter((item) => item.label);
        return {items: items.length > 1 ? items : [], index: items.findIndex((item) => item.current), parent};
    }, [navParent, catId, lang]);
}

/**
 * Bo'lim sahifalari — sarlavha qismidagi gorizontal «tabletkalar» qatori (to'q fonda). Joriy sahifa belgilangan
 * va qator ochilganda ko'rinadigan joyga suriladi (faqat qatorning o'zi — sahifa aylanmaydi); chetlarda yana
 * sahifalar bo'lsa yumshoq so'nish (data-start / data-end).
 */
export function SectionPills({items}) {
    const {t} = useTranslation();
    const scrollRef = useRef(null);

    useEffect(() => {
        const el = scrollRef.current;
        if (!el) return undefined;
        const current = el.querySelector("[aria-current]");
        if (current) {
            const left = current.offsetLeft - (el.clientWidth - current.offsetWidth) / 2;
            el.scrollLeft = Math.max(0, left);
        }
        let frame = 0;
        const update = () => {
            frame = 0;
            const max = el.scrollWidth - el.clientWidth;
            el.dataset.start = el.scrollLeft > 4 ? "more" : "";
            el.dataset.end = el.scrollLeft < max - 4 ? "more" : "";
        };
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
        update();
        el.addEventListener("scroll", onScroll, {passive: true});
        window.addEventListener("resize", onScroll);
        return () => {
            el.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
            cancelAnimationFrame(frame);
        };
    }, [items]);

    if (!items.length) return null;
    return (
        <nav className={styles.pillsNav} aria-label={t("Article.sectionPages")}>
            <ul ref={scrollRef} className={styles.pills}>
                {items.map((item, i) => (
                    <li key={item.id} style={{"--i": i}}>
                        <Link to={item.to} className={styles.pill} aria-current={item.current ? "page" : undefined}>
                            <span className={styles.pillIcon} aria-hidden="true"><MenuIcon node={item.node} size={15}/></span>
                            <span className={styles.pillLabel}>{item.label}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}

function NeighborCard({item, dir, label}) {
    const tilt = useCardTilt();
    return (
        <Link to={item.to} className={styles.card} data-dir={dir} {...tilt}>
            <span className={styles.cardGlare} aria-hidden="true"/>
            <span className={styles.cardIcon} aria-hidden="true"><MenuIcon node={item.node} size={22}/></span>
            <span className={styles.cardText}>
                <span className={styles.cardDir}>{label}</span>
                <span className={styles.cardTitle}>{item.label}</span>
            </span>
            <span className={styles.cardArrow} aria-hidden="true"><IconArrowRight size={18}/></span>
        </Link>
    );
}

/** Sahifa oxirida bo'limdagi oldingi va keyingi sahifa — ikkita 3D kartochka (menyu tartibida). */
export function PageNeighbors({items, index}) {
    const {t} = useTranslation();
    if (index < 0) return null;
    const prev = items[index - 1];
    const next = items[index + 1];
    if (!prev && !next) return null;
    return (
        <nav className={styles.neighbors} aria-label={t("Article.sectionPages")}>
            {prev ? <NeighborCard item={prev} dir="prev" label={t("Article.prevPage")}/> : <span aria-hidden="true"/>}
            {next && <NeighborCard item={next} dir="next" label={t("Article.nextPage")}/>}
        </nav>
    );
}
