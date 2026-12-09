import React, {useState} from "react";
import styles from "./Picture.module.css";

/** "/assets/images/a.jpg" → "/assets/images/a.webp" (public/ dagi har JPG yonida WebP nusxasi bor). */
export const webpOf = (src) => (typeof src === "string" && /\.jpe?g$/i.test(src) ? src.replace(/\.jpe?g$/i, ".webp") : null);

/**
 * Saytning o'z (statik) rasmi: <picture> — WebP (25–35% kichik), uni bilmaydigan brauzerga JPG.
 * webp — nusxa manzili (Vite import qilingan rasmlar uchun; berilmasa src'dan: a.jpg → a.webp).
 * <picture> display: contents — joylashuvda <img> to'g'ridan-to'g'ri ota elementda turgandek (lekin «> img»
 * selektorlari ishlamaydi, «img» ishlaydi). WebP ochilmasa (fayl yo'q) — bir marta oddiy <img> ga o'tadi.
 * Qolgan props <img> ga o'tadi. Yangi JPG qo'shilsa — yonida .webp yarating (docs: CLAUDE.md, Images).
 */
export function Picture({src, webp, ...rest}) {
    const [plain, setPlain] = useState(false);
    const source = plain ? null : (webp || webpOf(src));
    if (!source) return <img src={src} {...rest}/>;
    return (
        <picture className={styles.picture}>
            <source type="image/webp" srcSet={source}/>
            <img src={src} {...rest} onError={(e) => {
                if (e.currentTarget.currentSrc?.includes(".webp")) setPlain(true);
                rest.onError?.(e);
            }}/>
        </picture>
    );
}
