import React from "react";
import {useReveal} from "./motion";

/**
 * Scroll'da yumshoq paydo bo'ladigan o'ram (useReveal). as — teg ("div", "li", "figure" ...).
 * Ichidagi kartochka o'zining hover transform'ini saqlaydi: reveal o'ramga qo'llanadi.
 */
export function Reveal({as: Tag = "div", children, ...rest}) {
    const ref = useReveal();
    return <Tag ref={ref} {...rest}>{children}</Tag>;
}
