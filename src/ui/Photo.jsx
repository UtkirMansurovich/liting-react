import React, {useState} from "react";
import {photoSources, photoUrl} from "../utills/photo";
import styles from "./Photo.module.css";

/**
 * API rasmi (mainImage) — o'lchamiga mos nusxa (srcset, /img.php) bilan.
 *   preset — utills/photo.js PHOTO_PRESETS: hero | cover | wide | card
 *   fade   — yuklanguncha skelet rangida turadi, yuklangach yumshoq paydo bo'ladi (faqat lazy rasmlarga:
 *            LCP rasmini kechiktirmaslik uchun; img'ning o'z animatsiyasi bo'lsa ishlatmang — ustidan yozadi)
 * Kichik nusxa ochilmasa (img.php ishlamasa) bir marta asl rasmga o'tadi. Qolgan props (width, height, loading,
 * decoding, fetchpriority, className, alt…) <img> ga o'tadi.
 */
export function Photo({image, preset = "card", fade = false, className = "", alt = "", onLoad, onError, ...rest}) {
    const [failedId, setFailedId] = useState(null);
    const failed = failedId != null && failedId === image?.hashId;
    const sources = failed ? {src: photoUrl(image)} : photoSources(image, preset);
    if (!sources.src) return null;
    return (
        <img {...rest} {...sources} alt={alt}
             className={`${fade ? styles.fade : ""} ${className}`.trim() || undefined}
             onLoad={(e) => {
                 if (fade) e.currentTarget.dataset.loaded = "";
                 onLoad?.(e);
             }}
             onError={(e) => {
                 if (!failed && sources.srcSet) setFailedId(image.hashId);
                 onError?.(e);
             }}/>
    );
}
