import React, {useEffect, useId, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {useSearchParams} from "react-router-dom";
import {Button, EmptyState} from "../../ui";
import {IconArrowRight, IconSearch} from "../../ui/icons";
import {smoothScrollTo} from "../../ui/motion";
import {BASE_URL} from "../../utills/constant";
import {useFetch} from "../../utills/useFetch";
import {EMAIL} from "../Header/siteInfo";
import CertificateArt from "./CertificateArt";
import CertificateModal from "./CertificateModal";
import styles from "./CertificateSearch.module.css";

const PNFL_LENGTH = 14;
// Natijaga avtomatik tushishdan oldin: sertifikatga «TASDIQLANDI» urilishi va maydon ostidagi kartochka ko'rinib olsin
const SCROLL_DELAY = 1400;
const COMPACT_HEADER = 60;

/** JShShIRning o'rtasi yashiriladi (ekranda begona ko'z uchun): 3210••••••4567 */
const maskPnfl = (pnfl = "") => (pnfl.length > 8 ? `${pnfl.slice(0, 4)}${"•".repeat(pnfl.length - 8)}${pnfl.slice(-4)}` : pnfl);

const STEPS = [
    {title: "SearchCertificate.step1", text: "SearchCertificate.step1Text", icon: "id"},
    {title: "SearchCertificate.step2", text: "SearchCertificate.step2Text", icon: "search"},
    {title: "SearchCertificate.step3", text: "SearchCertificate.step3Text", icon: "pdf"},
];

function StepIcon({name}) {
    const common = {width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8,
        strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true};
    if (name === "id") {
        return (
            <svg {...common}>
                <rect x="3" y="5" width="18" height="14" rx="2.5"/>
                <circle cx="9" cy="11" r="2.2"/>
                <path d="M5.8 16c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14.5 10h4M14.5 13.5h3"/>
            </svg>
        );
    }
    if (name === "search") {
        return (
            <svg {...common}>
                <path d="M7 3.5h7l4 4v5"/>
                <path d="M14 3.5v4h4M7 3.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h4"/>
                <circle cx="16" cy="16.5" r="3"/>
                <path d="M18.2 18.7l2.3 2.3"/>
            </svg>
        );
    }
    return (
        <svg {...common}>
            <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/>
            <path d="M4.5 16.5v1.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-1.5"/>
        </svg>
    );
}

const IconCheck = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"
         strokeLinejoin="round" aria-hidden="true">
        <path d="M5 12.5l4.2 4.2L19 7"/>
    </svg>
);

/**
 * /page/74 — malaka oshirish sertifikatini JShShIR (PINFL) bo'yicha tekshirish.
 * Yuqorida «sahna» (sarlavha qismiga chiqib turadi): chapda 3D «tirik» sertifikat (CertificateArt), o'ngda
 * tekshirish pulti — 14 xonali hisoblagichli maydon, 3 qadam va ishonch belgilari. Natijalar — sertifikat
 * kartochkalari (ism, kurs, raqam, «Tasdiqlangan»), «Ko'rish» oynani ochadi (u yerda PDF).
 * Manzil holati (avvalgi formadagi kabi, sertifikatdagi QR havolalari shunga tayanadi):
 *   ?pnfl=…                      → shu JShShIR bo'yicha ro'yxat
 *   ?pnfl=…&certificateNumber=…  → ro'yxat + sertifikat oynasi darhol ochiladi
 * Yangi qidiruv faqat ?pnfl= ni qoldiradi.
 */
export default function CertificateSearch() {
    const {t} = useTranslation();
    const inputId = useId();
    const hintId = useId();
    const resultId = useId();
    const [searchParams, setSearchParams] = useSearchParams();
    const query = (searchParams.get("pnfl") || "").trim();
    const [value, setValue] = useState(query);
    const [selected, setSelected] = useState(searchParams.get("certificateNumber") || "");
    // Foydalanuvchi «Tekshirish»ni bosgan har safar oshadi: faqat shunda natijaga avtomatik tushiladi (QR havola bilan
    // kirganda emas)
    const [scrollRequest, setScrollRequest] = useState(0);
    const resultsRef = useRef(null);

    useEffect(() => setValue(query), [query]);

    const {data, loading, error, retry} = useFetch(query ? `${BASE_URL}/api/certificate/pnfl/${encodeURIComponent(query)}` : null);
    const rows = data?.success && Array.isArray(data.object) ? data.object.filter(Boolean) : [];
    const first = !loading ? rows[0] : null;
    const digits = value.replace(/\D/g, "").length;

    const scrollToResults = () => {
        const el = resultsRef.current;
        if (el) smoothScrollTo(() => el.getBoundingClientRect().top + window.scrollY - COMPACT_HEADER - 16);
    };

    // Qidiruvdan keyin: natija topilsa, biroz kutib (yuqoridagi animatsiyalar), natijalar bo'limiga silliq tushiladi —
    // agar u hali ekranda to'liq ko'rinmasa va foydalanuvchi bu orada oynani ochmagan bo'lsa
    useEffect(() => {
        if (!scrollRequest || loading || !rows.length || selected) return undefined;
        const id = setTimeout(() => {
            const el = resultsRef.current;
            if (!el) return;
            const top = el.getBoundingClientRect().top;
            if (top > window.innerHeight * 0.55) scrollToResults();
        }, SCROLL_DELAY);
        return () => clearTimeout(id);
    }, [scrollRequest, loading, rows.length, selected]);

    const onSubmit = (e) => {
        e.preventDefault();
        const pnfl = value.trim();
        if (!pnfl) return;
        setSelected("");
        setSearchParams({pnfl});
        setScrollRequest((n) => n + 1);
    };
    const openFirst = () => first && setSelected(first.certificateNumber || "");

    return (
        <div className={styles.root}>
            <section className={styles.stage} aria-labelledby={`${inputId}-title`}>
                <span className={styles.stageGrid} aria-hidden="true"/>
                <div className={styles.artCol}>
                    <CertificateArt name={first?.fullName} number={first?.certificateNumber} course={first?.courseName}
                                    scanning={loading} found={Boolean(first)} onOpen={first ? openFirst : undefined}
                                    openLabel={t("SearchCertificate.openCertificate")}/>
                </div>

                <div className={styles.console}>
                    <p className={styles.eyebrow}>
                        <span className={styles.pulse} aria-hidden="true"/>
                        {t("SearchCertificate.consoleEyebrow")}
                    </p>
                    <h2 id={`${inputId}-title`} className={styles.title}>{t("SearchCertificate.consoleTitle")}</h2>
                    <p className={styles.lead}>{t("SearchCertificate.consoleLead")}</p>

                    <form className={styles.form} role="search" onSubmit={onSubmit}>
                        <label htmlFor={inputId} className={styles.label}>{t("SearchCertificate.pinfi")}</label>
                        <div className={styles.field} data-complete={digits === PNFL_LENGTH || undefined}
                             data-busy={loading || undefined}>
                            <span className={styles.fieldIcon} aria-hidden="true"><IconSearch size={20}/></span>
                            <input id={inputId} type="text" inputMode="numeric" autoComplete="off" required
                                   maxLength={PNFL_LENGTH} aria-describedby={hintId}
                                   className={styles.input} placeholder={t("SearchCertificate.placeholder")}
                                   value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, PNFL_LENGTH))}/>
                            <span className={styles.counter} aria-hidden="true">
                                <span className={styles.counterBar} style={{"--fill": digits / PNFL_LENGTH}}/>
                                {digits}/{PNFL_LENGTH}
                            </span>
                            <button type="submit" className={styles.submit} disabled={loading}>
                                <span>{loading ? t("SearchCertificate.checking") : t("SearchCertificate.check")}</span>
                                <span className={styles.submitIcon} aria-hidden="true"><IconArrowRight size={16}/></span>
                            </button>
                        </div>
                        <p id={hintId} className={styles.hint}>
                            <span className={styles.srOnly}>{t("SearchCertificate.digits", {count: digits})}. </span>
                            {t("SearchCertificate.hint")}
                        </p>
                    </form>

                    {/* Natija darhol maydon ostida: birinchi sertifikat va «Ochish» — pastga tushish shart emas */}
                    {first && (
                        <div key={`${query}-${first.certificateNumber}`} className={styles.foundCard} role="status">
                            <span className={styles.foundIcon} aria-hidden="true"><IconCheck/></span>
                            <div className={styles.foundText}>
                                <p className={styles.foundCount}>{t("SearchCertificate.found", {count: rows.length})}</p>
                                <p className={styles.foundName}>{first.fullName}</p>
                                <p className={styles.foundCourse}>{first.courseName}</p>
                            </div>
                            <div className={styles.foundActions}>
                                <button type="button" className={styles.foundOpen} onClick={openFirst} aria-haspopup="dialog">
                                    <span>{t("SearchCertificate.openCertificate")}</span>
                                    <span className={styles.foundOpenIcon} aria-hidden="true"><IconArrowRight size={16}/></span>
                                </button>
                                {rows.length > 1 && (
                                    <button type="button" className={styles.foundAll} onClick={scrollToResults}>
                                        {t("SearchCertificate.seeAll")} ↓
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    <ol className={styles.steps}>
                        {STEPS.map((step, i) => (
                            <li key={step.title} className={styles.step} style={{"--i": i}}>
                                <span className={styles.stepIcon}><StepIcon name={step.icon}/></span>
                                <span className={styles.stepNum} aria-hidden="true">0{i + 1}</span>
                                <span className={styles.stepTitle}>{t(step.title)}</span>
                                <span className={styles.stepText}>{t(step.text)}</span>
                            </li>
                        ))}
                    </ol>

                    <ul className={styles.trust}>
                        <li><IconCheck/>{t("SearchCertificate.trustCenter")}</li>
                        <li><IconCheck/>{t("SearchCertificate.trustQr")}</li>
                        <li><IconCheck/>{t("SearchCertificate.trustPdf")}</li>
                    </ul>
                </div>
            </section>

            {query && (
                <section ref={resultsRef} className={styles.results} aria-labelledby={resultId} aria-busy={loading}>
                    <div className={styles.resultsHead}>
                        <h2 id={resultId} className={styles.heading}>{t("SearchCertificate.result")}</h2>
                        {!loading && !error && rows.length > 0 && (
                            <p className={styles.found} role="status">{t("SearchCertificate.found", {count: rows.length})}</p>
                        )}
                    </div>

                    {loading && (
                        <ul className={styles.cards} role="status" aria-label={t("SearchCertificate.checking")}>
                            {[0, 1].map((i) => <li key={i} className={styles.cardGhost} style={{"--i": i}} aria-hidden="true"/>)}
                        </ul>
                    )}

                    {!loading && error && (
                        <EmptyState variant="error" title={t("Common.error")} headingAs="h3"
                                    action={<Button variant="secondary" onClick={retry}>{t("Common.retry")}</Button>}/>
                    )}

                    {!loading && !error && rows.length === 0 && (
                        <EmptyState variant="search" title={t("SearchCertificate.notCertificate")} headingAs="h3"
                                    text={t("SearchCertificate.notFoundText")}
                                    action={<Button href={`mailto:${EMAIL}`} variant="secondary">{EMAIL}</Button>}/>
                    )}

                    {!loading && !error && rows.length > 0 && (
                        <ul className={styles.cards}>
                            {rows.map((item, index) => (
                                <li key={item.certificateNumber ?? index} className={styles.card} style={{"--i": index}}>
                                    <span className={styles.cardRibbon} aria-hidden="true"/>
                                    <div className={styles.cardTop}>
                                        <span className={styles.badge}><IconCheck/>{t("SearchCertificate.verified")}</span>
                                        <span className={styles.cardNum}>KMO № {item.certificateNumber}</span>
                                    </div>
                                    <h3 className={styles.cardName}>{item.fullName}</h3>
                                    <p className={styles.cardCourse}>{item.courseName}</p>
                                    <dl className={styles.cardMeta}>
                                        <div>
                                            <dt>{t("SearchCertificate.pinfi")}</dt>
                                            <dd>{maskPnfl(item.pnfl)}</dd>
                                        </div>
                                        <div>
                                            <dt>{t("SearchCertificate.certificate")}</dt>
                                            <dd>{item.certificateNumber}</dd>
                                        </div>
                                    </dl>
                                    <button type="button" className={styles.cardAction} aria-haspopup="dialog"
                                            onClick={() => setSelected(item.certificateNumber || "")}>
                                        <span>{t("SearchCertificate.view")} · PDF</span>
                                        <span className={styles.srOnly}> — {item.certificateNumber}</span>
                                        <span className={styles.cardArrow} aria-hidden="true"><IconArrowRight size={16}/></span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            )}

            <CertificateModal open={Boolean(selected && query)} onClose={() => setSelected("")}
                              certificateNumber={selected} pnfl={query}/>
        </div>
    );
}
