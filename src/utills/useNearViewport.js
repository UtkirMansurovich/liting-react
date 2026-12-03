import {useEffect, useState} from "react";

/**
 * Element ekranga yaqinlashganda (margin oldindan) bir marta true bo'ladi — pastdagi bo'limlar ma'lumotini
 * sahifa ochilishi bilan emas, kerak bo'lganda yuklash uchun. Harakat sozlamalariga bog'liq emas
 * (ui/motion.js useInViewOnce'dan farqi). IntersectionObserver yo'q bo'lsa darhol true.
 */
export function useNearViewport(ref, margin = "800px") {
    const [near, setNear] = useState(() => typeof IntersectionObserver === "undefined");
    useEffect(() => {
        const el = ref.current;
        if (near || !el) return undefined;
        const observer = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                setNear(true);
                observer.disconnect();
            }
        }, {rootMargin: `${margin} 0px`});
        observer.observe(el);
        return () => observer.disconnect();
    }, [near, ref, margin]);
    return near;
}
