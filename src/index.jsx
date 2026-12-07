import React, {Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import './i18next';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/motion.css';
import App from './App';
import {AppProvider} from "./context";

// Tarjimalar (i18next-http-backend) kelguncha #root bo'sh: uni index.html'dagi #boot ekrani yopib turadi,
// sahifa tayyor bo'lganda App.jsx BootDone uni olib tashlaydi

createRoot(document.getElementById('root')).render(
    <Suspense fallback={null}>
        <AppProvider>
            <App/>
        </AppProvider>
    </Suspense>
);
