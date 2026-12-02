import React from "react";
import {Container} from "./Container";
import styles from "./Section.module.css";

/**
 * Sahifa bo'limi: fon (tone), vertikal oraliq va ichida Container.
 * tone: "default" | "muted" | "inverse" (to'q ko'k fon, oq matn); spacing: "default" | "compact"
 */
export function Section({tone = "default", size = "default", spacing = "default", id, className = "", children, ...rest}) {
    return (
        <section
            id={id}
            className={`${styles.section} ${styles[tone]} ${spacing === "compact" ? styles.compact : ""} ${className}`}
            {...rest}
        >
            <Container size={size}>{children}</Container>
        </section>
    );
}
