import React, {useCallback, useEffect, useLayoutEffect, useRef, useState} from "react";
import {Link, useLocation} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {MenuList} from "./MenuTree";
import {containsPath, menuHref, menuLabel} from "./menu";
import {IconChevron} from "./icons";
import styles from "./DesktopNav.module.css";

const HOVER_CLOSE_DELAY = 200;
// Panel ichida klaviatura bilan yuriladigan elementlar (yopiq accordion ichidagilari hisobga olinmaydi)
const PANEL_FOCUSABLE = "a[href], button:not([disabled])";

const visible = (el) => el.offsetParent !== null;

/**
 * Desktop asosiy menyu: yuqori darajadagi elementlar gorizontal qatorda, bolalari dropdown panelda
 * (panel ichida qolgan darajalar MenuList accordion'i bilan). Panel bosish, Enter/Space, ↓ va sichqoncha
 * olib kelinganda ochiladi; Escape, tashqariga bosish yoki fokus menyudan chiqishi yopadi.
 *
 * Klaviatura: ← / → yuqori qatorda yuradi, Home / End — birinchi / oxirgi band; ↓ panelni ochib birinchi
 * havolaga o'tadi; panel ichida ↑ / ↓, Home / End; birinchi banddan ↑ — panelni ochgan tugmaga qaytadi.
 *
 * Siljuvchi indikator: hover / fokusdagi (bo'lmasa joriy bo'limdagi) band ortidagi ko'tarilgan oq «chip» (menyu kapsulasi ichida).
 * Faqat transform bilan siljiydi; o'lchami DOM'dan o'qiladi, oyna / shrift o'lchami o'zgarsa qayta hisoblanadi.
 */
export function DesktopNav({items, lang, onNavigate}) {
    const {t} = useTranslation();
    const {pathname} = useLocation();
    const [openId, setOpenId] = useState(null);
    const navRef = useRef(null);
    const barRef = useRef(null);
    const indicatorRef = useRef(null);
    const itemRefs = useRef({});
    const triggers = useRef({});
    const closeTimer = useRef(null);
    const openedByHover = useRef(false);
    const focusFirstOnOpen = useRef(null);
    const pointedId = useRef(null);

    useEffect(() => setOpenId(null), [pathname]);
    useEffect(() => () => clearTimeout(closeTimer.current), []);

    // ---------- Siljuvchi indikator ----------
    const activeId = items.find((item) => containsPath(item, pathname))?.id ?? null;

    const placeIndicator = useCallback((id) => {
        const indicator = indicatorRef.current;
        const li = id != null ? itemRefs.current[id] : null;
        if (!indicator) return;
        // <1200px menyu yashirin (o'lcham 0) — joylashtirilmaydi, kengayganda ResizeObserver qayta chaqiradi
        if (!li || !li.offsetWidth) {
            indicator.style.opacity = "0";
            return;
        }
        // Chip uch bo'lakdan: ikki yarim doira uch (o'lchami o'zgarmaydi, faqat siljiydi) va o'rta qism
        // (asos kengligi 100px, scaleX bilan cho'ziladi) — radius cho'zilib buzilmaydi, faqat transform animatsiya.
        const w = li.offsetWidth;
        const h = li.offsetHeight;
        const vars = {
            "--x": `${li.offsetLeft}px`,
            "--y": `${li.offsetTop}px`,
            "--w": `${w}px`,
            "--h": `${h}px`,
            "--sx": String(Math.max(w - h + 1, 0) / 100), // +1px: bo'laklar orasida chok ko'rinmasin
        };
        Object.entries(vars).forEach(([k, v]) => indicator.style.setProperty(k, v));
        indicator.style.opacity = "1";
        // Birinchi joylashuv animatsiyasiz (chapdan sirpanib kelmasin), keyingilarida transition yoqiladi
        if (!indicator.dataset.placed) {
            indicator.dataset.placed = "true";
            requestAnimationFrame(() => {
                indicator.dataset.ready = "true";
            });
        }
    }, []);

    const restIndicator = useCallback(() => {
        placeIndicator(openId ?? pointedId.current ?? activeId);
    }, [placeIndicator, openId, activeId]);

    // Menyu, til yoki ochiq panel o'zgarganda indikator joyiga qaytadi
    useLayoutEffect(() => {
        restIndicator();
    }, [restIndicator, items, lang]);

    // Oyna kengligi, shrift kattaligi (maxsus imkoniyatlar) yoki shrift yuklanishi o'lchamlarni o'zgartiradi
    useEffect(() => {
        const bar = barRef.current;
        if (!bar || typeof ResizeObserver === "undefined") return undefined;
        const observer = new ResizeObserver(() => restIndicator());
        observer.observe(bar);
        return () => observer.disconnect();
    }, [restIndicator]);

    // ---------- Ochish / yopish ----------
    useEffect(() => {
        if (openId === null) return undefined;
        const onPointerDown = (e) => {
            if (!navRef.current?.contains(e.target)) setOpenId(null);
        };
        const onKeyDown = (e) => {
            if (e.key !== "Escape") return;
            const trigger = triggers.current[openId];
            setOpenId(null);
            // Fokus panel ichida bo'lsa, uni ochgan tugmaga qaytaramiz
            if (navRef.current?.contains(document.activeElement)) trigger?.focus();
        };
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [openId]);

    // ↓ bilan ochilgan panel: fokus birinchi havolaga (panel endi ko'rinadi)
    useEffect(() => {
        if (openId === null || focusFirstOnOpen.current !== openId) return;
        focusFirstOnOpen.current = null;
        panelFocusables(openId)[0]?.focus();
    }, [openId]);

    const onBlur = (e) => {
        if (navRef.current?.contains(e.relatedTarget)) return;
        setOpenId(null);
        // Fokus menyudan chiqdi — indikator joriy bo'limga qaytadi
        pointedId.current = null;
        placeIndicator(activeId);
    };

    const hoverOpen = (e, id) => {
        if (e.pointerType !== "mouse") return;
        clearTimeout(closeTimer.current);
        if (openId !== id) openedByHover.current = true;
        setOpenId(id);
    };
    const hoverClose = (e) => {
        if (e.pointerType !== "mouse") return;
        clearTimeout(closeTimer.current);
        closeTimer.current = setTimeout(() => setOpenId(null), HOVER_CLOSE_DELAY);
    };

    const onTriggerClick = (id) => {
        // Sichqoncha olib kelinganda ochilgan panel birinchi bosishda yopilib qolmasin
        if (openedByHover.current && openId === id) {
            openedByHover.current = false;
            return;
        }
        openedByHover.current = false;
        setOpenId(openId === id ? null : id);
    };

    const handleNavigate = () => {
        setOpenId(null);
        onNavigate?.();
    };

    // ---------- Klaviatura ----------
    const topFocusables = () =>
        barRef.current ? [...barRef.current.querySelectorAll(":scope > li > a, :scope > li > button")] : [];

    function panelFocusables(id) {
        const panel = document.getElementById(`header-menu-${id}`);
        return panel ? [...panel.querySelectorAll(PANEL_FOCUSABLE)].filter(visible) : [];
    }

    const moveIn = (list, current, key) => {
        if (!list.length) return null;
        const i = list.indexOf(current);
        if (key === "Home") return list[0];
        if (key === "End") return list[list.length - 1];
        if (key === "ArrowRight" || key === "ArrowDown") return list[(i + 1) % list.length];
        return list[(i - 1 + list.length) % list.length];
    };

    const onKeyDown = (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const target = e.target;
        const li = target.closest("li[data-item-id]");
        const id = li ? Number(li.dataset.itemId) : null;
        const inPanel = Boolean(target.closest("[data-panel]"));

        if (!inPanel) {
            // Yuqori qator
            if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
                e.preventDefault();
                setOpenId(null);
                moveIn(topFocusables(), target, e.key)?.focus();
            } else if (e.key === "ArrowDown" && id !== null && triggers.current[id]) {
                e.preventDefault();
                openedByHover.current = false;
                if (openId === id) panelFocusables(id)[0]?.focus();
                else {
                    focusFirstOnOpen.current = id;
                    setOpenId(id);
                }
            }
            return;
        }

        // Panel ichi
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key) || id === null) return;
        e.preventDefault();
        const list = panelFocusables(id);
        if (e.key === "ArrowUp" && list.indexOf(target) === 0) {
            triggers.current[id]?.focus();
            return;
        }
        moveIn(list, target, e.key)?.focus();
    };

    return (
        <nav ref={navRef} className={styles.nav} aria-label={t("Header.mainMenu")} onBlur={onBlur}
             onKeyDown={onKeyDown}>
            {/* Indikator (ko'tarilgan chip) bandlar ortida: DOM'da birinchi, z-index 0 */}
            <span ref={indicatorRef} className={styles.indicator} aria-hidden="true">
                <span className={styles.chipStart}/>
                <span className={styles.chipMid}/>
                <span className={styles.chipEnd}/>
            </span>
            <ul ref={barRef} className={styles.bar}
                onPointerLeave={() => {
                    pointedId.current = null;
                    restIndicator();
                }}>
                {items.map((item, index) => {
                    const href = menuHref(item);
                    const label = menuLabel(item, lang);
                    const hasChildren = item.children.length > 0;
                    const open = openId === item.id;
                    const panelId = `header-menu-${item.id}`;
                    const active = activeId === item.id;
                    // Ko'p bandli bo'lim — mega-menu: 9–12 band 2 ustun, 13+ band 3 ustun (nav kengligiga
                    // nisbatan o'ng chetga joylashadi, shuning uchun bunday li positioned emas — data-mega)
                    const count = item.children.length;
                    const mega = count > 12;
                    const panelCls = [
                        styles.panel,
                        mega ? styles.cols3 : count > 8 ? styles.cols2 : "",
                        !mega && index >= items.length / 2 ? styles.alignEnd : "",
                    ].join(" ");
                    const point = () => {
                        pointedId.current = item.id;
                        placeIndicator(item.id);
                    };

                    return (
                        <li key={item.id} ref={(el) => { itemRefs.current[item.id] = el; }}
                            className={styles.barItem} data-item-id={item.id} data-active={active || undefined}
                            data-mega={mega || undefined}
                            onPointerEnter={(e) => {
                                point();
                                if (hasChildren) hoverOpen(e, item.id);
                            }}
                            onPointerLeave={hasChildren ? hoverClose : undefined}
                            onFocus={(e) => {
                                // Faqat yuqori qatordagi fokus indikatorni siljitadi (panel ichidagisi emas)
                                if (!e.target.closest("[data-panel]")) point();
                            }}>
                            {href && (
                                <Link to={href} className={styles.barLink} onClick={handleNavigate}
                                      aria-current={pathname === href ? "page" : undefined}>
                                    {label}
                                </Link>
                            )}
                            {hasChildren && (
                                <button type="button" ref={(el) => { triggers.current[item.id] = el; }}
                                        className={href ? styles.barToggle : styles.barLink}
                                        aria-expanded={open} aria-controls={panelId}
                                        aria-label={href ? t("Header.submenu", {name: label}) : undefined}
                                        onClick={() => onTriggerClick(item.id)}>
                                    {!href && <span>{label}</span>}
                                    <IconChevron className={styles.chevron}/>
                                </button>
                            )}
                            {hasChildren && (
                                <div id={panelId} className={panelCls} hidden={!open} data-panel="">
                                    <div className={styles.panelHead}>
                                        <span className={styles.panelTitle} aria-hidden="true">{label}</span>
                                        {href && (
                                            <Link to={href} className={styles.panelLink} onClick={handleNavigate}>
                                                {t("Header.viewSection")}
                                                <span className={styles.panelArrow} aria-hidden="true"/>
                                            </Link>
                                        )}
                                    </div>
                                    <MenuList items={item.children} lang={lang} onNavigate={handleNavigate}
                                              variant="dropdown" level={1}/>
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
