import React, {useId, useState} from "react";
import {Link, useLocation} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {containsPath, menuHref, menuLabel} from "./menu";
import {IconChevron} from "./icons";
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
            {items.map((item) => (
                <MenuNode key={item.id} item={item} lang={lang} onNavigate={onNavigate} variant={variant} level={level}/>
            ))}
        </ul>
    );
}

function MenuNode({item, lang, onNavigate, variant, level}) {
    const {t} = useTranslation();
    const {pathname} = useLocation();
    const listId = useId();
    const href = menuHref(item);
    const label = menuLabel(item, lang);
    const hasChildren = item.children.length > 0;
    // Joriy sahifa ichida bo'lsa, accordion ochiq boshlanadi
    const [open, setOpen] = useState(() => hasChildren && containsPath(item, pathname));
    const isCurrent = href !== null && pathname === href;
    const toggle = () => setOpen((value) => !value);

    return (
        <li className={styles.item}>
            <div className={styles.row}>
                {href ? (
                    <Link to={href} className={styles.link} aria-current={isCurrent ? "page" : undefined} onClick={onNavigate}>
                        {label}
                    </Link>
                ) : (
                    <button type="button" className={`${styles.link} ${styles.parent}`} aria-expanded={open}
                            aria-controls={listId} onClick={toggle}>
                        <span>{label}</span>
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
