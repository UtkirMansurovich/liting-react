import React from "react";
import {Link} from "react-router-dom";
import {Container} from "./Container";
import styles from "./PageHeader.module.css";

/**
 * Ichki sahifa sarlavhasi: breadcrumbs, h1, ixtiyoriy meta qator (sana, ko'rishlar) va qo'shimcha (children).
 *   crumbs — [{label, to?}]; oxirgisi joriy sahifa (havolasiz, aria-current).
 *   title  — h1 (sahifada yagona h1). Yuklanayotganda bo'sh bo'lsa skeleton ko'rsatiladi.
 */
export function PageHeader({crumbs = [], title, meta, size = "default", breadcrumbLabel = "Breadcrumb", children}) {
    return (
        <div className={styles.header}>
            <Container size={size} className={styles.inner}>
                {crumbs.length > 0 && (
                    <nav aria-label={breadcrumbLabel}>
                        <ol className={styles.crumbs}>
                            {crumbs.map((crumb, index) => {
                                const last = index === crumbs.length - 1;
                                return (
                                    <li key={`${crumb.label}-${index}`} className={styles.crumb}>
                                        {crumb.to && !last
                                            ? <Link to={crumb.to} className={styles.crumbLink}>{crumb.label}</Link>
                                            : <span aria-current={last ? "page" : undefined}>{crumb.label}</span>}
                                    </li>
                                );
                            })}
                        </ol>
                    </nav>
                )}
                {title
                    ? <h1 className={styles.title}>{title}</h1>
                    : <div className={styles.skeleton} aria-hidden="true"/>}
                {meta && <div className={styles.meta}>{meta}</div>}
                {children}
            </Container>
        </div>
    );
}
