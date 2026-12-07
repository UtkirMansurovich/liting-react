import React, {useCallback, useContext, useEffect, useMemo, useRef, useState} from "react";
import {Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {AppContext} from "../../context";
import {Container} from "../../ui";
import {IconArrowRight} from "../../ui/icons";
import {richMotion, smoothScrollTo, useCardTilt, useInViewOnce} from "../../ui/motion";
import {FooterCertificates} from "../Certificates/FooterCertificates";
import {EMAIL, LOGO_SRC, MAP_URL, SOCIALS} from "../Header/siteInfo";
import {IconMail, IconPin} from "../Header/icons";
import {menuHref, menuLabel, prepareMenu} from "../Header/menu";
import BrandLockup from "../Brand/BrandLockup";
import {useNearViewport} from "../../utills/useNearViewport";
import {useOpenNow} from "../../utills/workHours";
import styles from "./SiteFooter.module.css";

// Eski footer'da yorliqlar va raqamlar ikki ustunda qator tartibida mos kelardi; bu yerda juft qilib yozildi.
const PHONES = [
    {key: "contactOne", text: "(+998 71) 280-67-00", tel: "+998712806700"},
    {key: "contactTwo", text: "(+998 71) 280-67-05", tel: "+998712806705"},
    {key: "contactThree", text: "(+998 71) 280-67-26", tel: "+998712806726"},
    {key: "contactFour", text: "(+998 71) 280-67-11", tel: "+998712806711"},
    {key: "contactFive", text: "(+998 71) 280-67-11", tel: "+998712806711"},
];
const MAIN_PHONE = PHONES[0];

const MAP_EMBED = "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2997.086675071735!2d69.27166511566874!3d41.30697800893857!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x38ae8b279606b233%3A0xaeeeb424d7001633!2sAO%20%22O%27ZLITINEFTGAZ%22!5e0!3m2!1suz!2str!4v1648109225004!5m2!1suz!2str";
const DIRECTIONS_URL = "https://www.google.com/maps/dir/?api=1&destination=41.3070059,69.2740643";
const CERTIFICATE_PAGE = "/page/74";
const WORDMARK = "ÖZLITINEFTGAZ";

/** Menyu elementining havolasi; o'zi havolasiz (PARENT) bo'lsa — birinchi havolali avlodi. */
function firstHref(node, lang) {
    const own = menuHref(node, lang);
    if (own) return own;
    for (const child of node?.children ?? []) {
        const href = firstHref(child, lang);
        if (href) return href;
    }
    return null;
}

/** Ijtimoiy tarmoq tugmasi: sichqonchaga «magnitdek» tortiladi (faqat richMotion). */
function MagneticSocial({name, href, Icon}) {
    const onPointerMove = (e) => {
        if (e.pointerType !== "mouse" || !richMotion()) return;
        const el = e.currentTarget;
        const rect = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${((e.clientX - rect.left) / rect.width - 0.5) * 12}px`);
        el.style.setProperty("--my", `${((e.clientY - rect.top) / rect.height - 0.5) * 12}px`);
    };
    const onPointerLeave = (e) => {
        e.currentTarget.style.setProperty("--mx", "0px");
        e.currentTarget.style.setProperty("--my", "0px");
    };
    return (
        <li>
            <a href={href} className={styles.social} target="_blank" rel="noopener noreferrer" aria-label={name}
               title={name} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
                <Icon/>
            </a>
        </li>
    );
}

/** Telefon qatori: qo'ng'iroq havolasi + «nusxa olish» tugmasi. */
function PhoneRow({label, text, tel, copied, onCopy}) {
    const {t} = useTranslation();
    return (
        <div className={styles.phone}>
            <dt>{label}</dt>
            <dd>
                <a href={`tel:${tel}`} className={styles.phoneLink}>{text}</a>
                <button type="button" className={styles.copy} data-copied={copied || undefined}
                        onClick={() => onCopy(text)} aria-label={`${t("Footer.copy")}: ${text}`}>
                    {copied
                        ? <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M5 12l5 5 9-10" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                        : <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" strokeWidth="1.8"/></svg>}
                </button>
            </dd>
        </div>
    );
}

/**
 * Ulkan «ÖZLITINEFTGAZ»: harflar navbat bilan ko'tariladi, kursor atrofida «projektor» bilan yoritiladi.
 * Bir ekran rejimida footer'ning qolgan balandligini egallaydi, shrift o'lchami shu balandlik va kenglikdan (cqh/cqw).
 */
function Wordmark() {
    const ref = useRef(null);
    const letters = [...WORDMARK];
    const onPointerMove = (e) => {
        if (e.pointerType !== "mouse" || !richMotion()) return;
        const rect = ref.current.getBoundingClientRect();
        if (!rect.height) return;
        ref.current.style.setProperty("--sx", `${e.clientX - rect.left}px`);
        ref.current.style.setProperty("--sy", `${e.clientY - rect.top}px`);
        ref.current.dataset.lit = "";
    };
    const onPointerLeave = () => {
        delete ref.current.dataset.lit;
    };
    const row = (bright) => letters.map((ch, i) => (
        <span key={i} className={styles.letter} style={{"--i": i, "--n": letters.length}}
              data-bright={bright || undefined}>{ch}</span>
    ));
    return (
        <div className={styles.wordmark} aria-hidden="true" onPointerMove={onPointerMove}
             onPointerLeave={onPointerLeave}>
            <div ref={ref} className={styles.wordInner}>
                <span className={styles.wordBase}>{row(false)}</span>
                <span className={styles.wordLit}>{row(true)}</span>
            </div>
        </div>
    );
}

/** Xarita: 3D kartochka, ustida qoplama (egilish ishlashi va sahifa aylantirilganda xarita «ushlab» qolmasligi uchun). */
function MapCard() {
    const {t} = useTranslation();
    const ref = useRef(null);
    const near = useNearViewport(ref, "200px");
    const tilt = useCardTilt();
    const [active, setActive] = useState(false);
    return (
        <div ref={ref} className={styles.mapCard} data-active={active || undefined} {...(active ? {} : tilt)}>
            <div className={styles.mapFrame}>
                {/* Google Maps (~1 MB) faqat footer ekranga yaqinlashganda; joy aspect-ratio bilan band */}
                {near && (
                    <iframe src={MAP_EMBED} title={t("StartFooter.map")} loading="lazy" allowFullScreen
                            referrerPolicy="no-referrer-when-downgrade" tabIndex={active ? 0 : -1}/>
                )}
            </div>
            {!active && (
                <button type="button" className={styles.mapCover} onClick={() => setActive(true)}>
                    <span className={styles.pin} aria-hidden="true"><IconPin/></span>
                    <span className={styles.mapCoverLabel}>{t("Footer.openMap")}</span>
                </button>
            )}
            <a href={DIRECTIONS_URL} className={styles.directions} target="_blank" rel="noopener noreferrer">
                {t("Footer.directions")} <IconArrowRight size={14}/>
            </a>
        </div>
    );
}

/** «Yuqoriga» tugmasi: atrofidagi halqa — sahifa qancha o'qilgani (faqat footer ko'rinib turganda hisoblanadi). */
function ToTop({visible}) {
    const {t} = useTranslation();
    const [progress, setProgress] = useState(1);
    useEffect(() => {
        if (!visible) return undefined;
        let frame = 0;
        const update = () => {
            frame = 0;
            const max = document.documentElement.scrollHeight - window.innerHeight;
            setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 1);
        };
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
        update();
        window.addEventListener("scroll", onScroll, {passive: true});
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", onScroll);
        };
    }, [visible]);
    return (
        <button type="button" className={styles.toTop} onClick={() => smoothScrollTo(() => 0)}
                style={{"--p": progress}}>
            <span className={styles.toTopRing} aria-hidden="true">
                <svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" pathLength="1"/><circle cx="20" cy="20" r="18" pathLength="1"/></svg>
                <IconArrowRight size={14}/>
            </span>
            {t("Footer.toTop")}
        </button>
    );
}

/**
 * Sayt footer'i: «bog'laning» CTA kartochkasi (sahifa ustiga yarim chiqib turadi) → kompaniya / sayt bo'limlari /
 * kontaktlar (nusxa olish, «hozir ochiq») / xarita → ulkan «ÖZLITINEFTGAZ» → pastki qator (mualliflik huquqi,
 * sertifikat medallari, «Yuqoriga»). ≥992px va ≥640px balandlikda bir ekranga sig'adi (CTA chiqib turgan qismi bilan).
 */
export default function SiteFooter() {
    const {t, i18n} = useTranslation();
    const {navParent, getCookie} = useContext(AppContext);
    const lang = getCookie?.i18next || i18n.resolvedLanguage || "ru";
    const rootRef = useRef(null);
    const inView = useInViewOnce(rootRef);
    const near = useNearViewport(rootRef, "200px");
    const open = useOpenNow(near);
    const ctaTilt = useCardTilt();
    const [copied, setCopied] = useState(null);
    const year = new Date().getFullYear();

    const sections = useMemo(() => prepareMenu(navParent)
        .map((node) => ({id: node.id, href: firstHref(node, lang), label: menuLabel(node, lang)}))
        .filter((s) => s.href && s.label)
        .slice(0, 7), [navParent, lang]);

    const copy = useCallback(async (text) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(text);
        } catch {
            setCopied(null);
        }
    }, []);
    useEffect(() => {
        if (!copied) return undefined;
        const id = window.setTimeout(() => setCopied(null), 2000);
        return () => window.clearTimeout(id);
    }, [copied]);

    return (
        <footer ref={rootRef} id="contacts" className={styles.footer} data-inview={inView || undefined}>
            <span className={styles.topLine} aria-hidden="true"/>
            <span className={styles.dots} aria-hidden="true"/>
            <span className={styles.glowA} aria-hidden="true"/>
            <span className={styles.glowB} aria-hidden="true"/>

            <Container>
                {/* Bog'laning */}
                <div className={styles.cta} {...ctaTilt}>
                    <span className={styles.ctaGlare} aria-hidden="true"/>
                    <span className={styles.ctaSweep} aria-hidden="true"/>
                    <div>
                        <p className={styles.ctaTitle}>{t("Footer.ctaTitle")}</p>
                        <p className={styles.ctaLead}>{t("Footer.ctaText")}</p>
                    </div>
                    <div className={styles.ctaActions}>
                        <a href={`tel:${MAIN_PHONE.tel}`} className={styles.ctaPrimary}>
                            {t("Footer.call")}
                            <span className={styles.ctaIcon} aria-hidden="true"><IconArrowRight size={16}/></span>
                        </a>
                        <a href={`mailto:${EMAIL}`} className={styles.ctaSecondary}>
                            <IconMail/> {t("Footer.write")}
                        </a>
                    </div>
                </div>

                <div className={styles.grid}>
                    <div className={styles.brand}>
                        <Link to="/" className={styles.logo}>
                            <img src={LOGO_SRC} alt="" width="168" height="145" loading="lazy" decoding="async"/>
                            <span className={styles.srOnly}>{t("Title")}</span>
                            <BrandLockup tone="dark" compact/>
                        </Link>
                        <a href={MAP_URL} className={styles.address} target="_blank" rel="noopener noreferrer">
                            <IconPin/>
                            <span>{t("TopBar.address")}</span>
                        </a>
                        <ul className={styles.socials} aria-label={t("Header.social")}>
                            {SOCIALS.map((s) => <MagneticSocial key={s.name} {...s}/>)}
                        </ul>
                    </div>

                    <nav className={styles.col} aria-labelledby="footer-sections-title">
                        <h2 id="footer-sections-title" className={styles.heading}>{t("Footer.sections")}</h2>
                        <ul className={styles.list}>
                            {sections.map((s) => (
                                <li key={s.id}><Link to={s.href} className={styles.navLink}>{s.label}</Link></li>
                            ))}
                            <li>
                                <Link to={CERTIFICATE_PAGE} className={`${styles.navLink} ${styles.navAccent}`}>
                                    {t("Footer.checkCertificate")}
                                </Link>
                            </li>
                        </ul>
                    </nav>

                    <div className={styles.col}>
                        <h2 className={styles.heading}>{t("StartFooter.contact")}</h2>
                        <dl className={styles.contacts}>
                            {PHONES.map(({key, text, tel}) => (
                                <PhoneRow key={key} label={t(`StartFooter.${key}`).replace(/:\s*$/, "")} text={text}
                                          tel={tel} copied={copied === text} onCopy={copy}/>
                            ))}
                            <div className={styles.phone}>
                                <dt>{t("StartFooter.contactSix").replace(/:\s*$/, "")}</dt>
                                <dd><a href={`mailto:${EMAIL}`} className={styles.phoneLink}>{EMAIL}</a></dd>
                            </div>
                            <div className={styles.phone} data-wide="">
                                <dt>{t("StartFooter.contactSeven").replace(/:\s*$/, "")}</dt>
                                <dd className={styles.hours}>
                                    <span>{t("StartFooter.workTime")}, 8:00 – 17:00</span>
                                    <span className={styles.status} data-open={open || undefined}>
                                        <span className={styles.statusDot} aria-hidden="true"/>
                                        {open ? t("Footer.openNow") : t("Footer.closedNow")}
                                    </span>
                                </dd>
                            </div>
                        </dl>
                        <p className={styles.srOnly} aria-live="polite">{copied ? t("Footer.copied") : ""}</p>
                    </div>

                    <div className={styles.col}>
                        <h2 className={styles.heading}>{t("StartFooter.map")}</h2>
                        <MapCard/>
                    </div>
                </div>
            </Container>

            <Wordmark/>

            <div className={styles.bottom}>
                <Container className={styles.bottomInner}>
                    <div className={styles.copyright}>
                        <p>
                            {t("StartFooter.footerBelowCopyRight")} © {year} {t("StartFooter.footerBelowText")}.{" "}
                            {t("StartFooter.footerBelowTextOne")}.
                        </p>
                        <p>{t("StartFooter.footerBelowTextTwo")}.</p>
                    </div>
                    <FooterCertificates/>
                    <ToTop visible={near}/>
                </Container>
            </div>
        </footer>
    );
}
