import React from "react";
import styles from "./Grid.module.css";

/**
 * Moslashuvchan to'r: ustunlar soni ekran kengligiga qarab o'zi o'zgaradi.
 * min — bitta ustunning minimal kengligi (masalan "280px"); gap — oraliq.
 */
export function Grid({min = "280px", gap = "var(--space-6)", as: Tag = "div", className = "", style, children, ...rest}) {
    return (
        <Tag className={`${styles.grid} ${className}`} style={{"--grid-min": min, "--grid-gap": gap, ...style}} {...rest}>
            {children}
        </Tag>
    );
}
