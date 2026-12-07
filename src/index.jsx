import React, {Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import './i18next';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/motion.css';
import App from './App';
import {AppProvider} from "./context";
import {BOOT_TEXT, BrandMark} from "./ui/Loader";
import {langFromPath} from "./utills/locale";

// Tarjimalar (i18next-http-backend) kelguncha: index.html'dagi bilan bir xil brend ko'rsatkichi (useTranslation'siz —
// u shu Suspense'ni o'zi to'xtatib qo'yardi); matnlar manzildagi til bo'yicha
const Boot = () => {
    const [label, slow] = BOOT_TEXT[langFromPath(window.location.pathname)] || BOOT_TEXT.ru;
    return <div className="app-boot" role="status"><BrandMark label={label} slow={slow}/></div>;
};

createRoot(document.getElementById('root')).render(
    <Suspense fallback={<Boot/>}>
        <AppProvider>
            <App/>
        </AppProvider>
    </Suspense>
);
