import React, {useEffect, useState} from "react";
import {useTranslation} from "react-i18next";
import {EmptyState, Button, Modal, Spinner} from "../../ui";
import {useCardTilt} from "../../ui/motion";
import {BASE_URL} from "../../utills/constant";
import {fullDate, isoDate} from "../../utills/dateParts";
import {useLang} from "../../utills/lang";
import {useFetch} from "../../utills/useFetch";
import CertificatePreview from "./CertificatePreview";
import styles from "./CertificateModal.module.css";

/*
 * Sertifikat oynasi: to'q bosh qism (muhr ikonkasi, «NEFTGAZ-MALAKA», sarlavha — egasining ismi, meta — KMO № va kurs),
 * chapda 3D sahna (qog'oz pastdan burilib ko'tariladi, «TASDIQLANDI» shtampi uriladi, birinchi ochilishda konfetti;
 * kursorga egiladi, golografik chiziq va yorug'lik; bosilsa kattalashadi), o'ngda ma'lumot paneli (tasdiq, kurs,
 * muddat vaqt chizig'i bilan, soat, berilgan sana, QR). Pastda doimiy harakatlar qatori: PDF (progress halqasi,
 * tayyor bo'lsa ✓), chop etish, havolani nusxalash, ulashish (navigator.share bo'lsa).
 * Qog'oz (CertificatePreview) rasmiy hujjat — PDF bilan bir xil, unga tegilmaydi. jsPDF faqat tugma bosilganda yuklanadi.
 */

// Konfetti bo'laklari (statik jadval: x — gorizontal siljish %, r — burilish, d — kechikish ms, c — rang varianti)
const CONFETTI = Array.from({length: 26}, (_, i) => ({
    x: ((i * 37) % 100) - 50,
    r: (i * 53) % 360,
    d: (i * 47) % 420,
    c: i % 4,
}));

// Konfetti faqat sahifa ochilgandan keyin har sertifikatning birinchi ochilishida
const celebrated = new Set();

const Check = ({size = 16}) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 12.5l4.2 4.2L19 7"/>
    </svg>
);

const Icon = ({children}) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

/** Bosh qismdagi muhr: aylanuvchi tishli halqa, o'rtada tasdiq belgisi. */
const SealIcon = () => (
    <span className={styles.headSeal}>
        <svg viewBox="0 0 64 64" className={styles.headSealRing} aria-hidden="true">
            <path d="M32 2l4.6 5.4 6.9-1.7 2.2 6.8 6.9 1.6-.8 7 5.7 4.3-3.6 6.1 3.6 6.1-5.7 4.3.8 7-6.9 1.6-2.2 6.8-6.9-1.7L32 62l-4.6-5.4-6.9 1.7-2.2-6.8-6.9-1.6.8-7-5.7-4.3 3.6-6.1-3.6-6.1 5.7-4.3-.8-7 6.9-1.6 2.2-6.8 6.9 1.7z"/>
        </svg>
        <span className={styles.headSealCore}><Check size={22}/></span>
    </span>
);

/** Kalendar kunlari orasidagi farq (ikkala kun ham kiradi): 3–7 avgust → 5. */
function daysBetween(start, end) {
    const a = isoDate(start), b = isoDate(end);
    if (!a || !b) return 0;
    const toUtc = (s) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
    const days = Math.round((toUtc(b) - toUtc(a)) / 86400000) + 1;
    return days > 0 ? days : 0;
}

export default function CertificateModal({open, onClose, certificateNumber, pnfl}) {
    const {t} = useTranslation();
    const lang = useLang();
    const tilt = useCardTilt();
    const [pdf, setPdf] = useState("idle"); // idle | saving | done
    const [printing, setPrinting] = useState(false);
    const [copied, setCopied] = useState(false);
    const [zoomed, setZoomed] = useState(false);
    const [confetti, setConfetti] = useState(false);
    const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

    const url = open && certificateNumber && pnfl
        ? `${BASE_URL}/api/certificate/detail?certificateNumber=${encodeURIComponent(certificateNumber)}&pnfl=${encodeURIComponent(pnfl)}`
        : null;
    const {data, loading, error, retry} = useFetch(url);
    const certificate = data?.success ? data.object : null;
    const fileName = certificate ? `${certificate.fullName} ${t("SearchCertificate.saveCertificate")}.pdf` : "";

    // Har ochilishda holatlar boshidan
    useEffect(() => {
        if (!open) return;
        setZoomed(false);
        setPdf("idle");
        setCopied(false);
    }, [open, certificateNumber]);

    useEffect(() => {
        if (!certificate || celebrated.has(certificate.certificateNumber)) return undefined;
        celebrated.add(certificate.certificateNumber);
        setConfetti(true);
        const id = setTimeout(() => setConfetti(false), 3200);
        return () => clearTimeout(id);
    }, [certificate]);

    useEffect(() => {
        if (!copied) return undefined;
        const id = setTimeout(() => setCopied(false), 2000);
        return () => clearTimeout(id);
    }, [copied]);

    useEffect(() => {
        if (pdf !== "done") return undefined;
        const id = setTimeout(() => setPdf("idle"), 2200);
        return () => clearTimeout(id);
    }, [pdf]);

    const link = () => {
        const href = new URL(window.location.href);
        href.search = new URLSearchParams({pnfl, certificateNumber}).toString();
        href.hash = "";
        return href.toString();
    };

    const download = async () => {
        if (!certificate || pdf === "saving") return;
        setPdf("saving");
        try {
            const {downloadCertificatePdf} = await import("./certificatePdf");
            await downloadCertificatePdf(certificate, fileName);
            setPdf("done");
        } catch (e) {
            console.error("PDF generation error:", e);
            setPdf("idle");
            window.alert(t("SearchCertificate.errorOccurred"));
        }
    };

    const print = async () => {
        if (!certificate || printing) return;
        // Oyna bosish paytida ochiladi (keyin ochilsa brauzer bloklaydi), PDF tayyor bo'lgach unga yuklanadi
        const win = window.open("", "_blank");
        setPrinting(true);
        try {
            const {printCertificatePdf} = await import("./certificatePdf");
            await printCertificatePdf(certificate, fileName, win);
        } catch (e) {
            console.error("PDF generation error:", e);
            win?.close();
            window.alert(t("SearchCertificate.errorOccurred"));
        } finally {
            setPrinting(false);
        }
    };

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(link());
            setCopied(true);
        } catch {
            window.prompt(t("SearchCertificate.copyLink"), link());
        }
    };

    const share = async () => {
        try {
            await navigator.share({title: `${t("SearchCertificate.textCertificate")} KMO № ${certificateNumber}`, url: link()});
        } catch {
            // foydalanuvchi bekor qildi
        }
    };

    const days = certificate ? daysBetween(certificate.startedAt, certificate.endedAt) : 0;
    const title = certificate?.fullName || `${t("SearchCertificate.certificate")} ${certificateNumber || ""}`;
    const meta = certificate ? `KMO № ${certificate.certificateNumber}` : undefined;

    const footer = certificate && (
        <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={download} data-state={pdf}
                    aria-busy={pdf === "saving" || undefined}>
                <span className={styles.primaryIcon} aria-hidden="true">
                    {pdf === "done" ? <Check size={16}/> : (
                        <Icon><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 16.5v1.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-1.5"/></Icon>
                    )}
                    <span className={styles.ring}/>
                </span>
                <span>
                    {pdf === "saving" ? t("SearchCertificate.loading")
                        : pdf === "done" ? t("SearchCertificate.downloaded")
                            : `${t("SearchCertificate.download")} PDF`}
                </span>
            </button>
            <button type="button" className={styles.ghost} onClick={print} disabled={printing}>
                <Icon><path d="M7 8V3.5h10V8M7 17H4.5V10a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7H17"/><path d="M7 14h10v6.5H7z"/></Icon>
                <span>{t("SearchCertificate.print")}</span>
            </button>
            <button type="button" className={styles.ghost} onClick={copyLink} data-done={copied || undefined}>
                {copied ? <Check size={18}/> : (
                    <Icon><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></Icon>
                )}
                <span>{copied ? t("SearchCertificate.copied") : t("SearchCertificate.copyLink")}</span>
            </button>
            {canShare && (
                <button type="button" className={styles.ghost} onClick={share}>
                    <Icon><circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4M8.2 13.2l7.6 4"/></Icon>
                    <span>{t("SearchCertificate.share")}</span>
                </button>
            )}
            <span className={styles.srOnly} role="status">
                {copied ? t("SearchCertificate.copied") : pdf === "done" ? t("SearchCertificate.downloaded") : ""}
            </span>
        </div>
    );

    return (
        <Modal open={open} onClose={onClose} size="xl" tone="dark" contentKey={certificateNumber}
               icon={<SealIcon/>} eyebrow={t("SearchCertificate.trustCenter")} title={title} meta={meta} footer={footer}>
            {loading && <Spinner label={t("SearchCertificate.loading")} minHeight="16rem"/>}
            {!loading && (error || !certificate) && (
                <EmptyState variant="error" title={t("Common.error")}
                            action={error && <Button variant="secondary" onClick={retry}>{t("Common.retry")}</Button>}/>
            )}
            {!loading && certificate && (
                <div className={styles.layout} data-zoomed={zoomed || undefined}>
                    <div className={styles.stage}>
                        <span className={styles.spotlight} aria-hidden="true"/>
                        <div className={styles.tilt} {...tilt}>
                            <div className={styles.paperRise}>
                                {/* Sichqoncha bilan qog'ozni bosish ham kattalashtiradi; klaviatura uchun — pastdagi tugma */}
                                <div className={styles.paperFrame} onClick={() => setZoomed((z) => !z)}>
                                    <CertificatePreview data={certificate}/>
                                    <span className={styles.holo} aria-hidden="true"/>
                                    <span className={styles.glare} aria-hidden="true"/>
                                </div>
                                <span className={styles.stamp} aria-hidden="true">
                                    <Check size={18}/> TASDIQLANDI
                                </span>
                            </div>
                        </div>
                        <span className={styles.floor} aria-hidden="true"/>
                        <button type="button" className={styles.zoomHint} onClick={() => setZoomed((z) => !z)}
                                aria-pressed={zoomed}>
                            <Icon>
                                {zoomed
                                    ? <><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></>
                                    : <><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></>}
                            </Icon>
                            {zoomed ? t("SearchCertificate.zoomOut") : t("SearchCertificate.zoomIn")}
                        </button>
                        {confetti && (
                            <span className={styles.confetti} aria-hidden="true">
                                {CONFETTI.map((p, i) => (
                                    <i key={i} data-c={p.c}
                                       style={{"--x": `${p.x}%`, "--r": `${p.r}deg`, "--d": `${p.d}ms`, "--n": i}}/>
                                ))}
                            </span>
                        )}
                    </div>

                    <aside className={styles.side}>
                        <div className={styles.verified}>
                            <span className={styles.verifiedIcon}><Check size={20}/><span className={styles.verifiedPulse}/></span>
                            <div>
                                <p className={styles.verifiedTitle}>{t("SearchCertificate.verifiedTitle")}</p>
                                <p className={styles.verifiedText}>{t("SearchCertificate.verifiedText")}</p>
                                <p className={styles.checked}>{t("SearchCertificate.checkedAt", {date: fullDate(new Date(), lang)})}</p>
                            </div>
                        </div>

                        <dl className={styles.facts}>
                            <div className={`${styles.fact} ${styles.factWide}`} style={{"--i": 0}}>
                                <dt><Icon><path d="M4 6.5 12 3l8 3.5-8 3.5z"/><path d="M7 8v5c0 1.7 2.2 3 5 3s5-1.3 5-3V8M20 6.5V12"/></Icon>{t("SearchCertificate.infoCourse")}</dt>
                                <dd>{certificate.courseName}</dd>
                            </div>
                            <div className={`${styles.fact} ${styles.factWide}`} style={{"--i": 1}}>
                                <dt><Icon><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></Icon>{t("SearchCertificate.infoPeriod")}</dt>
                                <dd>
                                    <span className={styles.timeline}>
                                        <span className={styles.timelineEnd}>
                                            <time dateTime={isoDate(certificate.startedAt)}>{fullDate(certificate.startedAt, lang)}</time>
                                        </span>
                                        <span className={styles.timelineTrack} aria-hidden="true">
                                            <span className={styles.timelineFill}/>
                                        </span>
                                        <span className={styles.timelineEnd}>
                                            <time dateTime={isoDate(certificate.endedAt)}>{fullDate(certificate.endedAt, lang)}</time>
                                        </span>
                                    </span>
                                    {days > 0 && <span className={styles.daysChip}>{t("SearchCertificate.days", {count: days})}</span>}
                                </dd>
                            </div>
                            {certificate.hour != null && certificate.hour !== "" && (
                                <div className={styles.fact} style={{"--i": 2}}>
                                    <dt><Icon><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></Icon>{t("SearchCertificate.infoHours")}</dt>
                                    <dd className={styles.big}>{t("SearchCertificate.hoursValue", {count: certificate.hour})}</dd>
                                </div>
                            )}
                            {certificate.date && (
                                <div className={styles.fact} style={{"--i": 3}}>
                                    <dt><Icon><path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4M10 13l2 2 3.5-3.5"/></Icon>{t("SearchCertificate.infoIssued")}</dt>
                                    <dd className={styles.big}>
                                        <time dateTime={isoDate(certificate.date)}>{fullDate(certificate.date, lang)}</time>
                                    </dd>
                                </div>
                            )}
                        </dl>

                        {certificate.qrCodeBase64 && (
                            <div className={styles.qrBlock}>
                                <span className={styles.qrFrame}>
                                    <img src={`data:image/png;base64,${certificate.qrCodeBase64}`} alt="" width="104" height="104"/>
                                    <span className={styles.qrScan} aria-hidden="true"/>
                                    <span className={styles.qrCorners} aria-hidden="true"/>
                                </span>
                                <div>
                                    <p className={styles.qrTitle}>{t("SearchCertificate.qrTitle")}</p>
                                    <p className={styles.qrText}>{t("SearchCertificate.qrText")}</p>
                                </div>
                            </div>
                        )}
                    </aside>
                </div>
            )}
        </Modal>
    );
}
