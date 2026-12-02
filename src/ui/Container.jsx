import React from "react";
import styles from "./Container.module.css";

/** Sahifa kengligini cheklaydigan va yon oraliqlarni (gutter) beradigan o'ram. */
export function Container({size = "default", as: Tag = "div", className = "", children, ...rest}) {
    return (
        <Tag className={`${styles.container} ${size === "narrow" ? styles.narrow : ""} ${className}`} {...rest}>
            {children}
        </Tag>
    );
}
