import React, {useMemo} from "react";
import {prepareHtmlCached} from "./prepareHtml";
import styles from "./RichText.module.css";

/**
 * API'dan kelgan HTML matn (maqola, sahifa, modal). Matn avval newLatin.js'dan o'tgan bo'lishi kerak
 * (pick() buni qiladi). Jadvallar gorizontal aylanadi, rasm/video ekran kengligiga moslashadi,
 * shrift o'lchami tokenlardan olinadi (maxsus imkoniyatlar rejimi ishlaydi). Tafsilotlar: prepareHtml.js.
 */
export function RichText({html, as: Tag = "div", className = "", ...rest}) {
    const prepared = useMemo(() => prepareHtmlCached(html), [html]);
    if (!prepared) return null;
    return <Tag className={`${styles.prose} ${className}`} dangerouslySetInnerHTML={{__html: prepared}} {...rest}/>;
}
