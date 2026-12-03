import React, {useRef} from "react";
import {Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {Container} from "../../ui";
import {IconExternal} from "../../ui/icons";
import {FooterCertificates} from "../Certificates/FooterCertificates";
import {EMAIL, LOGO_SRC, MAP_URL, SocialLinks} from "../Header/siteInfo";
import {IconPin} from "../Header/icons";
import {useNearViewport} from "../../utills/useNearViewport";
import styles from "./SiteFooter.module.css";

const LINKS = [
    {key: "linkOne", href: "https://minenergy.uz/ru"},
    {key: "linkTwo", href: "https://ung.uz/"},
    {key: "linkThree", href: "https://www.gov.uz/ru/"},
    {key: "linkFour", href: "https://my.gov.uz/ru"},
];

// Eski footer'da yorliqlar va raqamlar ikki ustunda qator tartibida mos kelardi; bu yerda juft qilib yozildi.
const PHONES = [
    {key: "contactOne", text: "(+998 71) 280-67-00", tel: "+998712806700"},
    {key: "contactTwo", text: "(+998 71) 280-67-05", tel: "+998712806705"},
    {key: "contactThree", text: "(+998 71) 280-67-26", tel: "+998712806726"},
    {key: "contactFour", text: "(+998 71) 280-67-11", tel: "+998712806711"},
    {key: "contactFive", text: "(+998 71) 280-67-11", tel: "+998712806711"},
];

const MAP_EMBED = "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2997.086675071735!2d69.27166511566874!3d41.30697800893857!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x38ae8b279606b233%3A0xaeeeb424d7001633!2sAO%20%22O%27ZLITINEFTGAZ%22!5e0!3m2!1suz!2str!4v1648109225004!5m2!1suz!2str";

/** Sayt footer'i: kompaniya, havolalar, aloqa, xarita → sertifikatlar qatori → mualliflik huquqi. */
export default function SiteFooter() {
    const {t} = useTranslation();
    const mapRef = useRef(null);
    const mapNear = useNearViewport(mapRef, "200px");
    const year = new Date().getFullYear();

    return (
        <footer className={styles.footer}>
            <Container className={styles.grid}>
                <div className={styles.brand}>
                    <Link to="/" className={styles.logo}>
                        <img src={LOGO_SRC} alt="" width="56" height="48" loading="lazy" decoding="async"/>
                        <span>{t("Title")}</span>
                    </Link>
                    <p className={styles.tagline}>{t("LoadingText.text")}</p>
                    <a href={MAP_URL} className={styles.address} target="_blank" rel="noopener noreferrer">
                        <IconPin/>
                        <span>{t("TopBar.address")}</span>
                    </a>
                    <SocialLinks className={styles.socials} linkClassName={styles.socialLink}/>
                </div>

                <nav className={styles.col} aria-labelledby="footer-links-title">
                    <h2 id="footer-links-title" className={styles.heading}>{t("StartFooter.link")}</h2>
                    <ul className={styles.list}>
                        {LINKS.map(({key, href}) => (
                            <li key={key}>
                                <a href={href} className={styles.link} target="_blank" rel="noopener noreferrer">
                                    <span>{t(`StartFooter.${key}`)}</span>
                                    <IconExternal className={styles.external}/>
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>

                <div className={styles.col}>
                    <h2 className={styles.heading}>{t("StartFooter.contact")}</h2>
                    <dl className={styles.contacts}>
                        {PHONES.map(({key, text, tel}) => (
                            <div key={key} className={styles.contact}>
                                <dt>{t(`StartFooter.${key}`).replace(/:\s*$/, "")}</dt>
                                <dd><a href={`tel:${tel}`} className={styles.link}>{text}</a></dd>
                            </div>
                        ))}
                        <div className={styles.contact}>
                            <dt>{t("StartFooter.contactSix").replace(/:\s*$/, "")}</dt>
                            <dd><a href={`mailto:${EMAIL}`} className={styles.link}>{EMAIL}</a></dd>
                        </div>
                        <div className={styles.contact}>
                            <dt>{t("StartFooter.contactSeven").replace(/:\s*$/, "")}</dt>
                            <dd>{t("StartFooter.workTime")}, 8:00 – 17:00</dd>
                        </div>
                    </dl>
                </div>

                <div className={styles.col}>
                    <h2 className={styles.heading}>{t("StartFooter.map")}</h2>
                    {/* Google Maps (~1 MB, o'nlab so'rov) faqat footer ekranga yaqinlashganda: sahifa hali yuklanayotganda
                        (footer qisqa sahifada ekranga yaqin) LCP bilan talashmaydi. Joy .map aspect-ratio bilan band. */}
                    <div className={styles.map} ref={mapRef}>
                        {mapNear && (
                            <iframe src={MAP_EMBED} title={t("StartFooter.map")} loading="lazy" allowFullScreen
                                    referrerPolicy="no-referrer-when-downgrade"/>
                        )}
                    </div>
                </div>
            </Container>

            <FooterCertificates/>

            <div className={styles.bottom}>
                <Container className={styles.bottomInner}>
                    <p>
                        {t("StartFooter.footerBelowCopyRight")} © {year} {t("StartFooter.footerBelowText")}.{" "}
                        {t("StartFooter.footerBelowTextOne")}.
                    </p>
                    <p>{t("StartFooter.footerBelowTextTwo")}.</p>
                </Container>
            </div>
        </footer>
    );
}
