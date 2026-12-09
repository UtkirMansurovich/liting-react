import React from "react";
import {useTranslation} from "react-i18next";
import {Container} from "./Container";
import {Skeleton, SkeletonArticle, SkeletonNewsGrid} from "./Skeleton";
import styles from "./SkeletonPage.module.css";

/**
 * Sahifa kodi (lazy chunk) yuklanguncha header ostida chiqadigan skelet — sahifaning o'z shaklida, logo emas
 * (logo header'da turibdi; brend yuklanish ekrani faqat birinchi ochilishda, index.html #boot).
 * variant: "article" (/page/…, /blogs/…/…: to'q sarlavha qismi + muqova + matn — Article'ning o'z skeleti bilan
 * bir xil, almashganda sakramaydi), "list" (/blogs/…: to'q sarlavha + statistika + yangiliklar to'ri),
 * "home" (Hero o'lchamidagi to'q blok), "plain" (qidiruv, test, 404).
 * 150ms kechikib paydo bo'ladi (CSS animation-delay, taymersiz) — tez o'tishlarda miltillamaydi.
 */
export function SkeletonPage({variant = "article"}) {
    const {t} = useTranslation();
    const home = variant === "home";
    return (
        <div className={styles.page} data-variant={variant}>
            <div className={styles.band} data-cover={variant === "article" || undefined}
                 role={home ? "status" : undefined}>
                {home && <span className={styles.srOnly}>{t("Common.loading")}</span>}
                <span className={styles.grid} aria-hidden="true"/>
                <Container className={styles.inner} aria-hidden="true">
                    {!home && <Skeleton className={styles.dark} width="15rem" height="0.75rem" radius="var(--radius-full)"/>}
                    {home && <Skeleton className={styles.dark} width="12rem" height="1.6rem" radius="var(--radius-full)"/>}
                    <div className={styles.title}>
                        <Skeleton className={styles.dark} width="78%" height="clamp(1.9rem, 1.4rem + 1.8vw, 3rem)"/>
                        <Skeleton className={styles.dark} width="46%" height="clamp(1.9rem, 1.4rem + 1.8vw, 3rem)"/>
                    </div>
                    {variant === "list" ? (
                        <div className={styles.stats}>
                            {[0, 1, 2].map((i) => (
                                <div key={i} className={styles.stat}>
                                    <Skeleton className={styles.dark} width="4.5rem" height="2rem"/>
                                    <Skeleton className={styles.dark} width="6rem" height="0.7rem"/>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className={styles.chips}>
                            {(home ? ["11rem", "9rem"] : ["7rem", "5.5rem", "6.5rem"]).map((w) => (
                                <Skeleton key={w} className={styles.dark} width={w}
                                          height={home ? "52px" : "32px"} radius="var(--radius-full)"/>
                            ))}
                        </div>
                    )}
                </Container>
            </div>

            {!home && (
                <Container className={styles.body}>
                    {variant === "list" ? <SkeletonNewsGrid count={6}/> : (
                        <div className={styles.main}>
                            <SkeletonArticle cover={variant === "article"} coverClassName={styles.cover}/>
                        </div>
                    )}
                </Container>
            )}
        </div>
    );
}
