import {useEffect, useState} from "react";

/** Ish vaqti: Du–Ju, 8:00–17:00, Toshkent vaqti (bayramlar hisobga olinmaydi). Footer va chat paneli ishlatadi. */
export function isOpenNow(date = new Date()) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Tashkent", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(date).map((p) => [p.type, p.value]));
    const minutes = Number(parts.hour) * 60 + Number(parts.minute);
    return !["Sat", "Sun"].includes(parts.weekday) && minutes >= 8 * 60 && minutes < 17 * 60;
}

/** «Hozir ochiq» holati; active bo'lganda har daqiqa yangilanadi. */
export function useOpenNow(active) {
    const [open, setOpen] = useState(() => isOpenNow());
    useEffect(() => {
        if (!active) return undefined;
        setOpen(isOpenNow());
        const id = window.setInterval(() => setOpen(isOpenNow()), 60000);
        return () => window.clearInterval(id);
    }, [active]);
    return open;
}
