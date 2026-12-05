import React, {useCallback, useEffect, useState} from "react";
import {createPortal} from "react-dom";
import {useTranslation} from "react-i18next";
import {IconChevronLeft, IconChevronRight} from "../../ui/icons";
import {smoothScrollTo} from "../../ui/motion";
import styles from "./SectionNav.module.css";

// Scroll'dagi ixcham header balandligi (Header.module.css: --header-height − --bar-pad)
const COMPACT_HEADER = 60;

/**
 * Bosh sahifaning «vitrina» bo'limlari bo'yicha suzuvchi navigator (o'ng chetda, faqat ≥992px):
 * vertikal nuqtalar (joriy bo'lim cho'zilib apelsin rangda), hover/fokusda bo'lim nomi, ↑/↓ — oldingi/keyingi bo'lim.
 * Joriy bo'lim: yuqori chegarasi ekran o'rtasidan o'tgan oxirgi bo'lim (scroll'da, bir kadrda bir marta).
 * Sahifa boshidan (Hero) sahifa oxirigacha (oxirgi element — footer) ko'rinadi.
 * To'q fonli bo'lim (item.dark) ustida to'q shisha variantga o'tadi (data-tone="dark").
 * position: fixed — document.body'ga portal (.all-contrast filtri ichida fixed ekranga nisbatan bo'lmaydi);
 * oq-qora rejimda grayscale shu yerda beriladi.
 *   items: [{id, label, dark?, offset?}] — birinchisi Hero (u yerda ↑ o'chiq); offset — bo'lim tepasidan yuqoriga
 *   chiqib turgan qism (px), o'tganda u ham ko'rinsin (footer'ning CTA kartochkasi). Oxirgisi — footer, u sahifa
 *   oxirigacha cho'zilgani uchun navigator footer ustida ham ko'rinib turadi.
 */
export default function SectionNav({items}) {
    const {t} = useTranslation();
    const [active, setActive] = useState(-1);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        let frame = 0;
        const update = () => {
            frame = 0;
            const middle = window.innerHeight / 2;
            const els = items.map((item) => document.getElementById(item.id));
            let current = -1;
            els.forEach((el, i) => {
                if (el && el.getBoundingClientRect().top <= middle) current = i;
            });
            // Kech yuklanadigan bo'limlar (People) hali DOM'da bo'lmasligi mumkin — mavjud oxirgisi olinadi
            const last = [...els].reverse().find(Boolean);
            const pastLast = last ? last.getBoundingClientRect().bottom < middle : true;
            setActive(current);
            setVisible(current >= 0 && !pastLast);
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        update();
        window.addEventListener("scroll", onScroll, {passive: true});
        window.addEventListener("resize", onScroll);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
        };
    }, [items]);

    const goTo = useCallback((index) => {
        // Bo'lim hali yuklanmagan bo'lsa — undan oldingi mavjud bo'limga (yaqinlashganda o'zi yuklanadi)
        let i = index;
        while (i >= 0 && !document.getElementById(items[i]?.id)) i -= 1;
        if (i < 0) return;
        // Element har kadrda qayta topiladi: yo'lda bo'lim yuklansa (placeholder almashsa), asl manzilga boradi
        const find = () => document.getElementById(items[index].id) ?? document.getElementById(items[i].id);
        // Hero → sahifa boshi (0), qolganlari — bo'lim tepasi ixcham header ostida
        smoothScrollTo(() => {
            const el = find();
            if (index === 0) return 0;
            return el
                ? el.getBoundingClientRect().top + window.scrollY - COMPACT_HEADER - (items[index].offset ?? 0)
                : window.scrollY;
        });
    }, [items]);

    const onLinkClick = (e, index) => {
        e.preventDefault();
        goTo(index);
    };

    return createPortal(
        <nav className={styles.nav} data-visible={visible || undefined} data-tone={items[active]?.dark ? "dark" : undefined}
             aria-label={t("Common.sections")}
             aria-hidden={!visible || undefined}>
            <button type="button" className={styles.arrow} onClick={() => goTo(active - 1)} disabled={active <= 0}
                    aria-label={t("Common.prevSection")} tabIndex={visible ? 0 : -1}>
                <IconChevronLeft size={16}/>
            </button>
            <ol className={styles.list}>
                {items.map((item, i) => (
                    <li key={item.id}>
                        <a href={`#${item.id}`} className={styles.dot} aria-current={i === active ? "true" : undefined}
                           tabIndex={visible ? 0 : -1} onClick={(e) => onLinkClick(e, i)}>
                            <span className={styles.label}>{item.label}</span>
                        </a>
                    </li>
                ))}
            </ol>
            <button type="button" className={styles.arrow} onClick={() => goTo(active + 1)}
                    disabled={active >= items.length - 1} aria-label={t("Common.nextSection")} tabIndex={visible ? 0 : -1}>
                <IconChevronRight size={16}/>
            </button>
        </nav>,
        document.body
    );
}
