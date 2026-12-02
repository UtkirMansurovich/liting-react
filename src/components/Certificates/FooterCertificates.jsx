import React from "react";
import {useTranslation} from "react-i18next";
import {Container} from "../../ui";
import styles from "./FooterCertificates.module.css";

// Sifat menejmenti sertifikatlari logotiplari (avval eski header'da edi).
const CERTIFICATES = [
    {src: "/assets/images/iqnet.png", alt: "IQNet", width: 300, height: 301},
    {src: "/assets/images/stz.png", alt: "STZ", width: 1567, height: 1564},
    {src: "/assets/images/russian.png", alt: "Russian Register — ISO 9001", width: 300, height: 300},
];

/** Footer ostidagi «Sertifikatlar» qatori (dizayn tizimi tokenlari bilan). */
export function FooterCertificates() {
    const {t} = useTranslation();
    return (
        <section className={styles.strip} aria-labelledby="footer-certificates-title">
            <Container className={styles.inner}>
                <h2 id="footer-certificates-title" className={styles.title}>{t("StartFooter.certificates")}</h2>
                <ul className={styles.list}>
                    {CERTIFICATES.map(({src, alt, width, height}) => (
                        <li key={src} className={styles.item}>
                            <img src={src} alt={alt} title={alt} width={width} height={height}
                                 loading="lazy" decoding="async" className={styles.logo}/>
                        </li>
                    ))}
                </ul>
            </Container>
        </section>
    );
}
