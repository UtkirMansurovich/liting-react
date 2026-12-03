import React from "react";
import {IconAlert, IconInbox, IconSearch} from "./icons";
import styles from "./EmptyState.module.css";

const ICONS = {empty: IconInbox, error: IconAlert, search: IconSearch};

/**
 * Bo'sh natija, xato yoki "topilmadi" holati.
 * variant: "empty" | "error" | "search"; action — tugma (masalan, <Button to="/">).
 */
export function EmptyState({variant = "empty", title, text, action, headingAs: Heading = "h2", className = ""}) {
    const Icon = ICONS[variant] || IconInbox;
    return (
        <div className={`${styles.box} ${variant === "error" ? styles.error : ""} ${className}`}
             role={variant === "error" ? "alert" : undefined}>
            <span className={styles.icon}><Icon size={28}/></span>
            {title && <Heading className={styles.title}>{title}</Heading>}
            {text && <p className={styles.text}>{text}</p>}
            {action && <div className={styles.action}>{action}</div>}
        </div>
    );
}
