import React, {Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import './i18next';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/motion.css';
import App from './App';
import {AppProvider} from "./context";

// Tarjimalar (i18next-http-backend) kelguncha: useTranslation ishlatmaydigan oddiy ko'rsatkich (base.css .app-boot)
const Boot = () => <div className="app-boot" role="status" aria-label="Loading"><span/></div>;

createRoot(document.getElementById('root')).render(
    <Suspense fallback={<Boot/>}>
        <AppProvider>
            <App/>
        </AppProvider>
    </Suspense>
);
