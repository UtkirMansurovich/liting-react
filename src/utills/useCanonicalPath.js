import {useEffect} from "react";
import {useLocation, useNavigate} from "react-router-dom";

/**
 * Manzildagi nom joriy nomdan farq qilsa (eski havola, faqat id: /page/74, sarlavha adminkada o'zgargan yoki
 * til almashgan) — manzil joyida to'g'rilanadi (replace, tarixga yozuv qo'shilmaydi); ?query va #hash saqlanadi
 * (sertifikat QR havolasidagi ?pnfl= ham). expected — basename'siz yo'l ("/page/28-o-kompanii"), hali
 * noma'lum bo'lsa null.
 */
export function useCanonicalPath(expected) {
    const {pathname, search, hash} = useLocation();
    const navigate = useNavigate();
    useEffect(() => {
        if (!expected || pathname === expected) return;
        navigate(`${expected}${search}${hash}`, {replace: true, preventScrollReset: true});
    }, [expected, pathname, search, hash, navigate]);
}
