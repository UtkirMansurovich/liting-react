import jsPDF from "jspdf";
import emblemUrl from "../../images/certificate.jpg";
import {formatLong, formatShort} from "./certificateDate";

/*
 * Sertifikat PDF'i (alohida chunk: CertificateModal dinamik import qiladi, jsPDF asosiy bundle'ga kirmaydi).
 * Joylashuv va matnlar avvalgi modal_of_certificate/index.jsx dagi bilan aynan bir xil.
 * O'zbekcha harflar (Ö Ğ Ş Ç) chiqishi uchun public/fonts dagi DejaVu Serif PDF ichiga joylanadi.
 */

async function fetchBase64(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    // Bo'laklab: katta faylda String.fromCharCode(...bytes) stekni to'ldiradi, reduce esa juda sekin
    let binary = "";
    const CHUNK = 0x8000;
    for (let i = 0; i < bytes.length; i += CHUNK) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
    }
    return btoa(binary);
}

/** Sertifikat PDF hujjati (jsPDF) — yuklab olish va chop etish uchun umumiy. */
async function buildCertificatePdf(data) {
    const [regular, bold, emblem] = await Promise.all([
        fetchBase64("/fonts/DejaVuSerif.ttf"),
        fetchBase64("/fonts/DejaVuSerif-Bold.ttf"),
        fetchBase64(emblemUrl),
    ]);

    const doc = new jsPDF({orientation: "portrait", unit: "mm", format: "a4"});
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const centerX = pageWidth / 2;

    doc.addFileToVFS("DejaVuSerif.ttf", regular);
    doc.addFont("DejaVuSerif.ttf", "DejaVu", "normal");
    doc.addFileToVFS("DejaVuSerif-Bold.ttf", bold);
    doc.addFont("DejaVuSerif-Bold.ttf", "DejaVu", "bold");

    // Ramka
    doc.setDrawColor(59, 130, 246);
    doc.setLineWidth(0.2);
    doc.rect(11, 11, pageWidth - 22, pageHeight - 22);
    doc.rect(12, 12, pageWidth - 24, pageHeight - 24);

    // Gerb
    doc.addImage(`data:image/jpeg;base64,${emblem}`, "JPEG", centerX - 50, 15, 100, 30);

    doc.setFontSize(24);
    doc.setCharSpace(-0.2);
    doc.setFont("DejaVu", "bold");
    doc.text("ÖZBEKISTON RESPUBLIKASI", centerX, 57, {align: "center"});

    doc.setFontSize(20);
    doc.text("Malaka oşiriş haqida", centerX, 80, {align: "center"});

    doc.setFontSize(48);
    doc.setTextColor(239, 68, 68);
    doc.text("SERTIFIKAT", centerX, 107, {align: "center"});

    doc.setTextColor(0);
    doc.setFontSize(16);
    doc.text(`KMO № ${data?.certificateNumber}`, centerX, 125, {align: "center"});

    doc.setFont("DejaVu", "normal");
    doc.text(String(data?.fullName ?? ""), centerX, 143, {align: "center"});

    doc.setFontSize(14);
    doc.text(`${formatLong(data?.startedAt)}dan`, centerX - 15, 155, {align: "right"});
    doc.text(`${formatLong(data?.endedAt)}gaça`, centerX + 15, 155, {align: "left"});

    doc.text("«ÖZLITINEFTGAZ» AJ qoşidagi", centerX, 167, {align: "center"});
    doc.text("“NEFTGAZ-MALAKA” öquv-tadqiqot markazi", centerX, 179, {align: "center"});
    doc.text(`jami ${data?.hour} soatli`, centerX, 191, {align: "center"});
    doc.text(String(data?.courseName ?? ""), centerX, 203, {align: "center"});
    doc.text("böyiça malaka oşirdi", centerX, 215, {align: "center"});

    if (data?.qrCodeBase64) {
        doc.addImage(`data:image/png;base64,${data.qrCodeBase64}`, "PNG", centerX - 15, 235, 30, 30);
    }

    doc.text("Mudir", 35, 250);
    doc.text("Azimov S.X.", 145, 250);

    doc.setFontSize(12);
    doc.text(formatShort(data?.date), 150, 260);

    return doc;
}

export async function downloadCertificatePdf(data, fileName) {
    const doc = await buildCertificatePdf(data);
    doc.save(fileName);
}

/**
 * Chop etish: PDF oldindan ochilgan oynada (win — bosish paytida window.open bilan ochiladi, aks holda brauzer
 * bloklaydi) chop etish oynasi bilan ochiladi. Oyna ochilmagan bo'lsa — yuklab olinadi.
 */
export async function printCertificatePdf(data, fileName, win) {
    const doc = await buildCertificatePdf(data);
    if (!win || win.closed) {
        doc.save(fileName);
        return;
    }
    doc.autoPrint();
    win.location.href = doc.output("bloburl");
}
