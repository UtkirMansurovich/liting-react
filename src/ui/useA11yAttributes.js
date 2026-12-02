import {useEffect} from "react";

/**
 * Maxsus imkoniyatlar holatini (context'dagi kontrast va shrift o'lchami) <html> atributlariga
 * ko'chiradi, shunda dizayn tokenlari (src/styles/tokens.css) ularga javob beradi:
 *   data-contrast="bw"     — oq-qora rejim
 *   data-font-scale="1|2|3" — shrift kattaligi (kichik / o'rta / katta)
 */
export function useA11yAttributes({selectContrast, selectFontSmall, selectFontBig}) {
    useEffect(() => {
        const root = document.documentElement;
        if (selectContrast) delete root.dataset.contrast;
        else root.dataset.contrast = "bw";
    }, [selectContrast]);

    useEffect(() => {
        const scale = selectFontBig ? "3" : selectFontSmall ? "1" : "2";
        document.documentElement.dataset.fontScale = scale;
    }, [selectFontSmall, selectFontBig]);
}
