import React from "react";
import emblem from "../../images/certificate.jpg";
import {formatLong, formatShort} from "./certificateDate";
import styles from "./CertificatePreview.module.css";

/**
 * Sertifikatning ekrandagi ko'rinishi (PDF bilan bir xil matn). Sertifikat rasmiy hujjat: matn faqat
 * o'zbek (lotin) tilida, sayt tiliga qarab o'zgarmaydi. Shrift — public/fonts dagi DejaVu Serif.
 */
export default function CertificatePreview({data}) {
    return (
        <div className={styles.paper} lang="uz-Latn">
            <div className={styles.border}>
                <div className={styles.inner}>
                    <div className={styles.emblem}>
                        <img src={emblem} alt="" width="350" height="105" decoding="async"/>
                    </div>
                    <p className={styles.title}>ÖZBEKISTON RESPUBLIKASI</p>
                    <p className={styles.subtitle}>Malaka oşiriş haqida</p>
                    <p className={styles.red}>SERTIFIKAT</p>
                    <p className={`${styles.center} ${styles.bold}`}>KMO № {data?.certificateNumber}</p>
                    <p className={styles.line}>{data?.fullName}</p>
                    <p className={styles.dates}>
                        <span>{formatLong(data?.startedAt)}dan</span>
                        <span>{formatLong(data?.endedAt)}gaça</span>
                    </p>
                    <p className={`${styles.center} ${styles.bold}`}>«ÖZLITINEFTGAZ» AJ qoşidagi</p>
                    <p className={`${styles.center} ${styles.bold}`}>“NEFTGAZ-MALAKA” öquv-tadqiqot markazi</p>
                    <p className={styles.center}>jami {data?.hour} soatli</p>
                    <p className={styles.line}>{data?.courseName}</p>
                    <p className={styles.center}>böyiça malaka oşirdi</p>
                    <div className={styles.footer}>
                        <p>Mudir</p>
                        {data?.qrCodeBase64 && (
                            <img className={styles.qr} src={`data:image/png;base64,${data.qrCodeBase64}`}
                                 alt="QR" width="100" height="100"/>
                        )}
                        <p>Azimov S.X.</p>
                    </div>
                    <p className={styles.date}>{formatShort(data?.date)}</p>
                </div>
            </div>
        </div>
    );
}
