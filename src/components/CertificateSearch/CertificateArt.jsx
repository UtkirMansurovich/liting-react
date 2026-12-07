import React, {useMemo} from "react";
import {useCardTilt} from "../../ui/motion";
import {LOGO_SRC} from "../Header/siteInfo";
import styles from "./CertificateArt.module.css";

/*
 * Sertifikat sahifasidagi «tirik» sertifikat (bezak, aria-hidden): haqiqiy sertifikatimiz ko'rinishidagi qog'oz —
 * gilosh naqsh (banknotdagi kabi chiziqlar), «SERTIFIKAT», KMO raqami, aylanuvchi oltin muhr, QR va imzo.
 * Kursorga qarab 3D egiladi (useCardTilt), ustidan yorug'lik va golografik chiziq o'tadi; scanning — tekshirish
 * paytida skaner chizig'i. Natija topilsa, birinchi sertifikat ismi va raqami qog'ozga yoziladi.
 * onOpen — natija topilganda: sertifikatni bosish va pastdagi «Ochish» tugmasi birinchi sertifikat oynasini ochadi.
 * Hujjat matni rasmiy: o'zbek lotinida, sayt tiliga qarab o'zgarmaydi.
 */

// Gilosh: markaz atrofida burilgan ellipslar (statik, bir marta hisoblanadi)
const GUILLOCHE = Array.from({length: 18}, (_, i) => i * 10);

/** Raqamdan bir xil chiqadigan «QR» (bezak): 21×21, burchaklarida uchta topish kvadrati. */
function qrCells(seed) {
    let h = 2166136261;
    for (const ch of String(seed || "OZLITINEFTGAZ")) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const rand = () => {
        h ^= h << 13;
        h ^= h >>> 17;
        h ^= h << 5;
        return ((h >>> 0) % 1000) / 1000;
    };
    const finder = (x, y) => [[0, 0], [14, 0], [0, 14]].some(([fx, fy]) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7);
    const cells = [];
    for (let y = 0; y < 21; y++) {
        for (let x = 0; x < 21; x++) {
            if (finder(x, y)) continue;
            if (rand() > 0.52) cells.push([x, y]);
        }
    }
    return cells;
}

const Finder = ({x, y}) => (
    <>
        <rect x={x + 0.5} y={y + 0.5} width="6" height="6" fill="none" stroke="currentColor"/>
        <rect x={x + 2} y={y + 2} width="3" height="3"/>
    </>
);

export default function CertificateArt({name, number, course, scanning = false, found = false, onOpen, openLabel}) {
    const tilt = useCardTilt();
    const cells = useMemo(() => qrCells(number), [number]);

    return (
        <div className={styles.scene} data-openable={onOpen ? "" : undefined}>
            <span className={styles.halo} aria-hidden="true"/>
            {/* Sichqoncha bilan sertifikatni bosish ham oynani ochadi; klaviatura va ekran o'quvchi uchun — «Ochish» tugmasi */}
            <div className={styles.tilt} {...tilt} aria-hidden="true" onClick={onOpen}
                 data-scanning={scanning || undefined} data-found={found || undefined}>
                <div className={styles.paper}>
                    <svg className={styles.guilloche} viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice">
                        {GUILLOCHE.map((a) => (
                            <ellipse key={a} rx="92" ry="34" transform={`rotate(${a})`}/>
                        ))}
                        {GUILLOCHE.map((a) => (
                            <ellipse key={`s${a}`} rx="52" ry="18" transform={`rotate(${a + 5})`}/>
                        ))}
                    </svg>
                    <span className={styles.frame}/>

                    <div className={styles.content}>
                        <img className={styles.logo} src={LOGO_SRC} alt="" width="168" height="145" decoding="async"/>
                        <p className={styles.republic}>ÖZBEKISTON RESPUBLIKASI</p>
                        <p className={styles.kicker}>Malaka oşiriş haqida</p>
                        <p className={styles.title}>SERTIFIKAT</p>
                        <p className={styles.number}>KMO № <b>{number || "0000"}</b></p>

                        <p className={styles.name} data-empty={!name || undefined}>
                            {name ? <span key={name} className={styles.ink}>{name}</span> : <span className={styles.blank}/>}
                        </p>
                        <p className={styles.center}>«NEFTGAZ-MALAKA» öquv-tadqiqot markazi</p>
                        <p className={styles.course} data-empty={!course || undefined}>
                            {course ? <span key={course} className={styles.ink}>{course}</span> : <span className={styles.blank}/>}
                        </p>

                        <div className={styles.footer}>
                            <svg className={styles.signature} viewBox="0 0 120 40">
                                <path d="M4 30c10-18 18-24 22-16s-6 18 2 14 14-24 20-18-4 20 4 16 10-14 16-12 2 10 8 8 14-8 20-10 12-2 18-4"/>
                            </svg>

                            <span className={styles.seal}>
                                <svg viewBox="0 0 100 100" className={styles.sealText}>
                                    <defs>
                                        <path id="cert-seal-path" d="M50 50m-37 0a37 37 0 1 1 74 0a37 37 0 1 1 -74 0"/>
                                    </defs>
                                    <text>
                                        <textPath href="#cert-seal-path">ÖZLITINEFTGAZ • NEFTGAZ-MALAKA • ÖZLITINEFTGAZ •</textPath>
                                    </text>
                                </svg>
                                <span className={styles.sealCore}>
                                    <svg viewBox="0 0 24 24">
                                        <path d="M5 12.5l4.2 4.2L19 7"/>
                                    </svg>
                                </span>
                            </span>

                            <svg className={styles.qr} viewBox="0 0 21 21" shapeRendering="crispEdges">
                                <Finder x={0} y={0}/>
                                <Finder x={14} y={0}/>
                                <Finder x={0} y={14}/>
                                {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1"/>)}
                            </svg>
                        </div>
                    </div>

                    <span className={styles.foil}/>
                    <span className={styles.glare}/>
                    <span className={styles.scan}/>
                </div>
                <span className={styles.stamp}>TASDIQLANDI</span>
            </div>
            <span className={styles.shadow} aria-hidden="true"/>
            {onOpen && (
                <button type="button" className={styles.open} onClick={onOpen} aria-haspopup="dialog">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/>
                        <circle cx="12" cy="12" r="3"/>
                    </svg>
                    {openLabel}
                </button>
            )}
        </div>
    );
}
