import React from "react";
import {useTranslation} from "react-i18next";
import styles from "./FooterCertificates.module.css";

// Sifat menejmenti sertifikatlari (avval eski header'da edi).
const CERTIFICATES = [
    {src: "/assets/images/iqnet.png", name: "IQNet", note: "ISO 9001", width: 263, height: 264},
    {src: "/assets/images/stz.png", name: "STZ", note: "ISO 9001", width: 264, height: 263},
    {src: "/assets/images/russian.png", name: "Russian Register", note: "ISO 9001", width: 264, height: 264},
];

/**
 * Footer'ning pastki qatoridagi «Sertifikatlar»: kichik 3D tangalar — hover/fokusda tanga kabi aylanadi, orqa tomonida nomi;
 * old tomonida yaltiroq o'tadi. Harakatsiz rejimlarda aylanmaydi (nom title va alt'da).
 */
export function FooterCertificates() {
    const {t} = useTranslation();
    return (
        <section className={styles.certs} aria-labelledby="footer-certificates-title">
            <h2 id="footer-certificates-title" className={styles.title}>{t("StartFooter.certificates")}</h2>
            <ul className={styles.list}>
                {CERTIFICATES.map(({src, name, note, width, height}, i) => (
                    <li key={src} className={styles.item} style={{"--i": i}}>
                        <span className={styles.coin} tabIndex={0} title={`${name} — ${note}`}>
                            <span className={styles.front}>
                                <img src={src} alt={`${name} — ${note}`} width={width} height={height}
                                     loading="lazy" decoding="async" className={styles.logo}/>
                                <span className={styles.shine} aria-hidden="true"/>
                            </span>
                            <span className={styles.back} aria-hidden="true">
                                <strong>{name}</strong>
                                <span>{note}</span>
                            </span>
                        </span>
                    </li>
                ))}
            </ul>
        </section>
    );
}
