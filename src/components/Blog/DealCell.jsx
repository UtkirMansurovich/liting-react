import React, {useEffect, useRef} from "react";
import {motionDisabled, observeOnce} from "../../ui/motion";
import styles from "./DealCell.module.css";

/**
 * Kartochka katagi (<li>): ekranga birinchi kirganda 3D «tarqatiladi» (pastdan rotateX, ketma-ket --stagger).
 * Harakat o'chiq (reduced motion, oq-qora) bo'lsa darhol ko'rinadi. Yangiliklar ro'yxati va «Boshqa yangiliklar».
 */
export function DealCell({children, className = ""}) {
    const ref = useRef(null);
    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        if (motionDisabled()) {
            el.dataset.in = "";
            return undefined;
        }
        return observeOnce(el, (i) => {
            el.style.setProperty("--stagger", i);
            el.dataset.in = "";
        });
    }, []);
    return <li ref={ref} className={`${styles.cell} ${className}`}>{children}</li>;
}
