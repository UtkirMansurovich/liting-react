import React, {Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import './i18next';
import '@fontsource-variable/inter';
import './styles/tokens.css';
import './styles/motion.css';
import './index.css';
import App from './App';
import {AppProvider} from "./context";

createRoot(document.getElementById('root')).render(
    <Suspense fallback={
                    <div className="preloader">
                        <img src="/assets/images/pre-loader-1.svg" alt="img"/>
                    </div>
                }>
        <AppProvider>
            <App />
        </AppProvider>
    </Suspense>
);
