import React, {useState} from "react";
import {useTranslation} from "react-i18next";
import {Button, EmptyState, Modal, Spinner} from "../../ui";
import {BASE_URL} from "../../utills/constant";
import {useFetch} from "../../utills/useFetch";
import CertificatePreview from "./CertificatePreview";
import styles from "./CertificateSearch.module.css";

/** Sertifikat ko'rinishi va PDF yuklab olish. jsPDF va DejaVu shriftlari faqat tugma bosilganda yuklanadi. */
export default function CertificateModal({open, onClose, certificateNumber, pnfl}) {
    const {t} = useTranslation();
    const [saving, setSaving] = useState(false);

    const url = open && certificateNumber && pnfl
        ? `${BASE_URL}/api/certificate/detail?certificateNumber=${encodeURIComponent(certificateNumber)}&pnfl=${encodeURIComponent(pnfl)}`
        : null;
    const {data, loading, error, retry} = useFetch(url);
    const certificate = data?.success ? data.object : null;

    const download = async () => {
        if (!certificate) return;
        setSaving(true);
        try {
            const {downloadCertificatePdf} = await import("./certificatePdf");
            await downloadCertificatePdf(certificate, `${certificate.fullName} ${t("SearchCertificate.saveCertificate")}.pdf`);
        } catch (e) {
            console.error("PDF generation error:", e);
            window.alert(t("SearchCertificate.errorOccurred"));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal open={open} onClose={onClose} title={`${t("SearchCertificate.certificate")} ${certificateNumber || ""}`}>
            {loading && <Spinner label={t("SearchCertificate.loading")} minHeight="12rem"/>}
            {!loading && (error || !certificate) && (
                <EmptyState variant="error" title={t("Common.error")}
                            action={error && <Button variant="secondary" onClick={retry}>{t("Common.retry")}</Button>}/>
            )}
            {!loading && certificate && (
                <>
                    <div className={styles.modalActions}>
                        <Button onClick={download} disabled={saving} aria-busy={saving}>
                            {saving ? t("SearchCertificate.loading") : t("SearchCertificate.download")}
                        </Button>
                    </div>
                    <CertificatePreview data={certificate}/>
                </>
            )}
        </Modal>
    );
}
