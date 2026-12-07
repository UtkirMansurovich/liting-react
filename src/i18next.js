import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from 'i18next-browser-languagedetector';
import HttpApi from 'i18next-http-backend';
import {ensureLocaleUrl, LANGS} from './utills/locale';

// Manzilda til bo'lmasa (/page/74 → /ru/page/74) — init'dan oldin, detector til prefiksidan o'qishi uchun
ensureLocaleUrl();

i18n
    .use(initReactI18next) // passes i18n down to react-i18next
    .use(LanguageDetector)
    .use(HttpApi)
    .init({
        supportedLngs: LANGS,
        // the translations
        // (tip move them in a JSON file and import them,
        // or even better, manage them via a UI: https://react.i18next.com/guides/multiple-translation-files#manage-your-translations-with-a-management-gui)
        fallbackLng: "en",
        detection: {
            // path — /en/… dagi birinchi segment (ensureLocaleUrl'dan keyin har doim bor)
            order: [ 'path', 'cookie', 'htmlTag', 'localStorage', 'subdomain'],
            lookupFromPathIndex: 0,
            caches: ['cookie'],
        },
        backend: {
            loadPath: '/assets/locales/{{lng}}/translation.json',
        }
    });