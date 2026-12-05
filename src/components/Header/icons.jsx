import React from "react";

// Header uchun inline SVG ikonkalar (template'ning Font Awesome'iga bog'liq emas).
// Hammasi currentColor bilan chiziladi va ekran o'quvchidan yashirilgan — ma'noni tugma/havola nomi beradi.
const Svg = ({children, size = 20, ...rest}) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
        {children}
    </svg>
);

export const IconChevron = (props) => <Svg size={16} {...props}><path d="m6 9 6 6 6-6"/></Svg>;
// Menyu bandlari uchun mikro-chevron: 12px'lik o'z viewBox'i, kengroq ochiq «v», qalinroq yumaloq chiziq
export const IconChevronMini = ({size = 11, ...rest}) => (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.75"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
        <path d="M2.25 4.5 6 8.25 9.75 4.5"/>
    </svg>
);
export const IconMenu = (props) => <Svg {...props}><path d="M4 6h16M4 12h16M4 18h16"/></Svg>;
export const IconClose = (props) => <Svg {...props}><path d="M18 6 6 18M6 6l12 12"/></Svg>;
export const IconSearch = (props) => <Svg {...props}><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></Svg>;
export const IconEye = (props) => (
    <Svg {...props}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></Svg>
);
export const IconMail = (props) => <Svg size={16} {...props}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></Svg>;
export const IconPin = (props) => (
    <Svg size={16} {...props}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></Svg>
);
export const IconGlobe = (props) => (
    <Svg size={16} {...props}><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></Svg>
);

export const IconTelegram = (props) => (
    <Svg size={18} strokeWidth="1.8" {...props}><path d="M21 4 3 11l6 2.2L18 7l-7 7.5V20l3.2-3.6L18 19z"/></Svg>
);
export const IconInstagram = (props) => (
    <Svg size={18} strokeWidth="1.8" {...props}>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/>
        <circle cx="17.2" cy="6.8" r="0.6" fill="currentColor"/>
    </Svg>
);
export const IconFacebook = (props) => (
    <Svg size={18} strokeWidth="1.8" {...props}><path d="M14.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.5V4.4A20 20 0 0 0 15.4 4.3c-2.3 0-3.9 1.4-3.9 4v2.2H9v3h2.5V21"/></Svg>
);
