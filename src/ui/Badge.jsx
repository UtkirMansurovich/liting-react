import React from "react";
import styles from "./Badge.module.css";

/** Kichik yorliq: sana, kategoriya, holat. tone: "neutral" | "brand" | "inverse" */
export function Badge({tone = "neutral", as: Tag = "span", className = "", children, ...rest}) {
    return <Tag className={`${styles.badge} ${styles[tone]} ${className}`} {...rest}>{children}</Tag>;
}
