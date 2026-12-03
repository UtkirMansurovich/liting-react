import {useEffect, useState} from "react";
import axios from "axios";

/**
 * GET so'rov holati: {data, loading, error}. url o'zgarsa eski so'rov bekor qilinadi
 * (tez almashtirilgan sahifada eski javob yangisining ustiga yozilmaydi). url null bo'lsa so'rov yuborilmaydi.
 * Effekt async emas — React 18 qoidasi (CLAUDE.md).
 */
export function useFetch(url) {
    const [state, setState] = useState({data: null, loading: Boolean(url), error: null, url});

    useEffect(() => {
        if (!url) {
            setState({data: null, loading: false, error: null, url});
            return undefined;
        }
        const controller = new AbortController();
        setState((prev) => ({...prev, loading: true, error: null}));
        axios
            .get(url, {signal: controller.signal})
            .then((res) => setState({data: res.data, loading: false, error: null, url}))
            .catch((error) => {
                if (axios.isCancel(error)) return;
                setState({data: null, loading: false, error, url});
            });
        return () => controller.abort();
    }, [url]);

    // Javob hali kelmagan bo'lsa (url endigina o'zgargan render), eski ma'lumot "yuklanmoqda" deb ko'rsatiladi
    const stale = state.url !== url;
    return {data: state.data, loading: state.loading || stale, error: stale ? null : state.error};
}
