import React from "react";
import Header from "../Header/Header";
import SiteFooter from "../Footer/SiteFooter";
import styles from "./PageLayout.module.css";

/** Har bir sahifaning karkasi: Header (ichida «asosiy mazmunga o'tish» nishoni) → <main> → footer. */
export default function PageLayout({children, tone = "default"}) {
    return (
        <div className={styles.page}>
            <Header/>
            <main className={`${styles.main} ${tone === "muted" ? styles.muted : ""}`}>{children}</main>
            <SiteFooter/>
        </div>
    );
}
