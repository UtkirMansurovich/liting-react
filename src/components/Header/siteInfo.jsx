import React from "react";
import {useTranslation} from "react-i18next";
import {IconFacebook, IconInstagram, IconMail, IconPin, IconTelegram} from "./icons";

export const LOGO_SRC = "/assets/images/login-logo1.png";
// Faqat belgi (tomchi + UNG), 163×114. Nomsiz tomchi + UNG «Oʻzbekneftgaz» belgisidek ko'rinadi, shuning uchun
// faqat yonida «ÖZLITINEFTGAZ» matni bilan (header menyu kartochkasi, maqola oxiridagi ajratgich); boshqa joylarda nomli to'liq LOGO_SRC.
export const LOGO_MARK_SRC = "/assets/images/logo-mark.png";
export const EMAIL = "liting@liting.uz";
export const MAP_URL = "https://www.google.com/maps/place/2+%D1%83%D0%BB%D0%B8%D1%86%D0%B0+%D0%A2%D0%B0%D1%80%D0%B0%D1%81%D0%B0+%D0%A8%D0%B5%D0%B2%D1%87%D0%B5%D0%BD%D0%BA%D0%BE,+%D0%A2%D0%B0%D1%88%D0%BA%D0%B5%D0%BD%D1%82+100029,+%D0%A3%D0%B7%D0%B1%D0%B5%D0%BA%D0%B8%D1%81%D1%82%D0%B0%D0%BD/@41.3070099,69.2718756,17z/data=!3m1!4b1!4m5!3m4!1s0x38ae8b27be08195b:0x22e39ddd8fab137e!8m2!3d41.3070059!4d69.2740643";

export const SOCIALS = [
    {name: "Telegram", href: "https://t.me/litinguz", Icon: IconTelegram},
    {name: "Instagram", href: "https://instagram.com/uzliti.neftgaz?igshid=YmMyMTA2M2Y=", Icon: IconInstagram},
    {name: "Facebook", href: "https://www.facebook.com/uzlitineftgaz/", Icon: IconFacebook},
];

/** E-mail va manzil havolalari (yuqori qator va drawer'da). */
export function ContactLinks({className, linkClassName}) {
    const {t} = useTranslation();
    return (
        <ul className={className}>
            <li>
                <a href={`mailto:${EMAIL}`} className={linkClassName}>
                    <IconMail/>
                    <span>{EMAIL}</span>
                </a>
            </li>
            <li>
                <a href={MAP_URL} className={linkClassName} target="_blank" rel="noopener noreferrer">
                    <IconPin/>
                    <span>{t("TopBar.address")}</span>
                </a>
            </li>
        </ul>
    );
}

/** Ijtimoiy tarmoqlar ikonkalari; nomi ekran o'quvchi uchun aria-label'da. */
export function SocialLinks({className, linkClassName}) {
    const {t} = useTranslation();
    return (
        <ul className={className} aria-label={t("Header.social")}>
            {SOCIALS.map(({name, href, Icon}) => (
                <li key={name}>
                    <a href={href} className={linkClassName} target="_blank" rel="noopener noreferrer" aria-label={name}
                       title={name}>
                        <Icon/>
                    </a>
                </li>
            ))}
        </ul>
    );
}
