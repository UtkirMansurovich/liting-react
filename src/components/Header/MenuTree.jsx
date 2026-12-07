import React, {useId, useState} from "react";
import {Link, useLocation} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {containsPath, menuHref, menuLabel} from "./menu";
import {IconChevron} from "./icons";
import {MenuIcon} from "./menuIcons";
import styles from "./Menu.module.css";

/**
 * Rekursiv accordion menyu: mobil drawer va desktop dropdown ichida ishlatiladi.
 *   PAGE / BLOGS                → havola
 *   PARENT (bolalari bilan)     → butun qator ochib-yopuvchi tugma
 *   PAGE / BLOGS + bolalari bor → havola + yonida alohida ochish tugmasi (masalan, «Ilmiy kengaş»)
 * variant: "drawer" (katta, kamida 44 px qatorlar) | "dropdown" (ixcham).
 */
export function MenuList({items, lang, onNavigate, variant = "drawer", level = 0, id, hidden}) {
    return (
        <ul id={id} hidden={hidden} className={`${styles.list} ${styles[variant]}`} data-level={level}>
            {items.map((item, index) => (
                <MenuNode key={item.id} item={item} lang={lang} onNavigate={onNavigate} variant={variant} level={level}
                          index={index}/>
            ))}
        </ul>
    );
}

// Drawer ochilganda yuqori bandlar ketma-ket chiqadi; 8 tadan keyingilari birga (kutish cho'zilmasin)
const STAGGER_MAX = 8;

function MenuNode({item, lang, onNavigate, variant, level, index}) {
    const {t} = useTranslation();
    const {pathname} = useLocation();
    const listId = useId();
    const href = menuHref(item, lang);
    const label = menuLabel(item, lang);
    const hasChildren = item.children.length > 0;
    // Joriy sahifa ichida bo'lsa, accordion ochiq boshlanadi
    const [open, setOpen] = useState(() => hasChildren && containsPath(item, pathname));
    const isCurrent = href !== null && pathname === href;
    const toggle = () => setOpen((value) => !value);
    // Desktop dropdown'ning birinchi darajasida har bandda ikonka (menuIcons.jsx, nom bo'yicha tanlanadi)
    const icon = variant === "dropdown" && level === 1 ? (
        <span className={styles.icon}><MenuIcon node={item}/></span>
    ) : null;

    return (
        <li className={styles.item}
            style={level === 0 || (variant === "dropdown" && level === 1) ? {"--i": Math.min(index, STAGGER_MAX)} : undefined}>
            {/* data-row: desktop paneldagi suzuvchi hover foni shu qatorga joylashadi (DesktopNav) */}
            <div className={styles.row} data-row="">
                {href ? (
                    <Link to={href} className={styles.link} aria-current={isCurrent ? "page" : undefined} onClick={onNavigate}>
                        {icon}
                        <span className={styles.label}>{label}</span>
                    </Link>
                ) : (
                    <button type="button" className={`${styles.link} ${styles.parent}`} aria-expanded={open}
                            aria-controls={listId} onClick={toggle}>
                        {icon}
                        <span className={styles.label}>{label}</span>
                        <IconChevron className={styles.chevron}/>
                    </button>
                )}
                {href && hasChildren && (
                    <button type="button" className={styles.toggle} aria-expanded={open} aria-controls={listId}
                            aria-label={t("Header.submenu", {name: label})} onClick={toggle}>
                        <IconChevron className={styles.chevron}/>
                    </button>
                )}
            </div>
            {hasChildren && (
                <MenuList id={listId} hidden={!open} items={item.children} lang={lang} onNavigate={onNavigate}
                          variant={variant} level={level + 1}/>
            )}
        </li>
    );
}
