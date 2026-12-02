import React from "react";
import {Link} from "react-router-dom";
import styles from "./Button.module.css";

/**
 * Tugma yoki tugma ko'rinishidagi havola.
 *   to   — sayt ichidagi sahifa (react-router Link)
 *   href — tashqi havola (yangi oynada ochiladi)
 *   aks holda <button type="button">
 * variant: "primary" | "secondary" | "ghost" | "inverse"; size: "md" | "lg"
 */
export function Button({variant = "primary", size = "md", to, href, iconEnd, className = "", children, ...rest}) {
    const cls = `${styles.button} ${styles[variant]} ${size === "lg" ? styles.lg : ""} ${className}`;
    const content = (
        <>
            <span>{children}</span>
            {iconEnd && <span className={styles.icon} aria-hidden="true">{iconEnd}</span>}
        </>
    );
    if (to) return <Link to={to} className={cls} {...rest}>{content}</Link>;
    if (href) return <a href={href} className={cls} target="_blank" rel="noopener noreferrer" {...rest}>{content}</a>;
    return <button type="button" className={cls} {...rest}>{content}</button>;
}
