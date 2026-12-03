import React from "react";

// Sahifalar uchun inline SVG ikonkalar (template'ning Font Awesome'iga bog'liq emas).
// currentColor bilan chiziladi va ekran o'quvchidan yashirilgan — ma'noni yonidagi matn yoki aria-label beradi.
const Svg = ({children, size = 20, ...rest}) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
        {children}
    </svg>
);

export const IconArrowLeft = (props) => <Svg {...props}><path d="M19 12H5M11 18l-6-6 6-6"/></Svg>;
export const IconArrowRight = (props) => <Svg {...props}><path d="M5 12h14M13 6l6 6-6 6"/></Svg>;
export const IconChevronLeft = (props) => <Svg {...props}><path d="m15 18-6-6 6-6"/></Svg>;
export const IconChevronRight = (props) => <Svg {...props}><path d="m9 18 6-6-6-6"/></Svg>;
export const IconClose = (props) => <Svg {...props}><path d="M18 6 6 18M6 6l12 12"/></Svg>;
export const IconEye = (props) => (
    <Svg size={16} {...props}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></Svg>
);
export const IconCalendar = (props) => (
    <Svg size={16} {...props}><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></Svg>
);
export const IconPlay = (props) => <Svg {...props}><path d="M7 4v16l13-8z" fill="currentColor"/></Svg>;
export const IconPause = (props) => <Svg {...props}><path d="M8 5v14M16 5v14" strokeWidth="3"/></Svg>;
export const IconSearch = (props) => <Svg {...props}><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></Svg>;
export const IconAlert = (props) => (
    <Svg {...props}><path d="M12 3 2 21h20L12 3z"/><path d="M12 10v5M12 18h.01"/></Svg>
);
export const IconInbox = (props) => (
    <Svg {...props}><path d="M3 13h5l1.5 3h5L16 13h5"/><path d="M5 5h14l2 8v6H3v-6l2-8z"/></Svg>
);
export const IconExternal = (props) => (
    <Svg size={16} {...props}><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/></Svg>
);
export const IconQuote = (props) => (
    <Svg {...props}><path d="M9 7H5v6h4v4l-4 0M19 7h-4v6h4v4h-4" strokeWidth="2.2"/></Svg>
);
