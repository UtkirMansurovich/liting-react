import React, {useEffect, useRef, useState} from "react";
import {Link, useLocation} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {MenuList} from "./MenuTree";
import {containsPath, menuHref, menuLabel} from "./menu";
import {IconChevron} from "./icons";
import styles from "./DesktopNav.module.css";

const HOVER_CLOSE_DELAY = 200;

/**
 * Desktop asosiy menyu: yuqori darajadagi elementlar gorizontal qatorda, bolalari dropdown panelda
 * (panel ichida qolgan darajalar MenuList accordion'i bilan). Panel bosish, Enter/Space va sichqoncha
 * olib kelinganda ochiladi; Escape, tashqariga bosish yoki fokus menyudan chiqishi yopadi.
 */
export function DesktopNav({items, lang, onNavigate}) {
    const {t} = useTranslation();
    const {pathname} = useLocation();
    const [openId, setOpenId] = useState(null);
    const navRef = useRef(null);
    const triggers = useRef({});
    const closeTimer = useRef(null);
    const openedByHover = useRef(false);

    useEffect(() => setOpenId(null), [pathname]);
    useEffect(() => () => clearTimeout(closeTimer.current), []);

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

    const onBlur = (e) => {
        if (!navRef.current?.contains(e.relatedTarget)) setOpenId(null);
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

    return (
        <nav ref={navRef} className={styles.nav} aria-label={t("Header.mainMenu")} onBlur={onBlur}>
            <ul className={styles.bar}>
                {items.map((item, index) => {
                    const href = menuHref(item);
                    const label = menuLabel(item, lang);
                    const hasChildren = item.children.length > 0;
                    const open = openId === item.id;
                    const panelId = `header-menu-${item.id}`;
                    const active = containsPath(item, pathname);
                    const panelCls = [
                        styles.panel,
                        index >= items.length / 2 ? styles.alignEnd : "",
                        item.children.length > 8 ? styles.wide : "",
                    ].join(" ");

                    return (
                        <li key={item.id} className={styles.barItem} data-active={active || undefined}
                            onPointerEnter={hasChildren ? (e) => hoverOpen(e, item.id) : undefined}
                            onPointerLeave={hasChildren ? hoverClose : undefined}>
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
                                <div id={panelId} className={panelCls} hidden={!open}>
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
