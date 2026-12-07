import React, {createContext, useEffect, useState} from "react";
import i18next from "i18next";
import Cookie from "js-cookie";
import {useTranslation} from "react-i18next";
import {BASE_URL} from "./utills/constant";
import {fetchJson, isAbortError} from "./utills/useFetch";
import {switchUrlLang} from "./utills/locale";

/*
 * Butun sayt uchun umumiy holat: menyu (har sahifada header va breadcrumbs uchun kerak), til va maxsus
 * imkoniyatlar. Bosh sahifa ma'lumotlari (slider, yangiliklar, laboratoriya, o'quv markazi, hamkorlar)
 * bu yerda emas — har bo'lim o'zi useFetch bilan yuklaydi, ichki sahifalarda ular so'ralmaydi.
 */

const AppContext = createContext();

// <html lang> uchun BCP 47 teglari: uz — kirill, oz — lotin yozuvi
const HTML_LANG = {ru: "ru", en: "en", uz: "uz-Cyrl", oz: "uz-Latn"};

const AppProvider = ({children}) => {
  const [navParent, setNavParent] = useState([]);
  const [selectContrast, setSelectContrast] = useState(() => !localStorage.getItem("selectCont"));
  const [selectFontSmall, setSelectFontSmall] = useState(true);
  const [selectFontBig, setSelectFrontBig] = useState(false);

  // Til o'zgarganda provider qayta chiziladi va cookie yangidan o'qiladi
  const {i18n} = useTranslation();
  const getCookie = Cookie.get();
  const lang = getCookie.i18next || i18n.resolvedLanguage || "ru";

  useEffect(() => {
    document.documentElement.lang = HTML_LANG[lang] || "ru";
  }, [lang]);

  // Menyu bir marta yuklanadi (effekt async emas — CLAUDE.md)
  useEffect(() => {
    const controller = new AbortController();
    fetchJson(`${BASE_URL}/api/category/all/sort`, {signal: controller.signal})
      .then((res) => setNavParent(Array.isArray(res?.object) ? res.object : []))
      .catch((err) => {
        if (!isAbortError(err)) console.warn("Menu:", err);
      });
    return () => controller.abort();
  }, []);

  // Til manzil prefiksi bilan birga almashadi (/ru/page/1 → /en/page/1) — havola ulashilsa shu tilda ochiladi
  const handlerSelect = (e) => {
    switchUrlLang(e.target.value);
    i18next.changeLanguage(e.target.value);
  };

  const clickStandard = () => {
    setSelectContrast(true);
    localStorage.removeItem("selectCont");
  };
  const clickContrast = () => {
    setSelectContrast(false);
    localStorage.setItem("selectCont", "c");
  };

  // Shrift o'lchami tokenlar orqali ishlaydi (useA11yAttributes → <html data-font-scale>); API matnidagi
  // inline font-size'larni RichText (ui/prepareHtml.js) o'zi olib tashlaydi.
  const clickFontSmall = () => {
    setSelectFontSmall(true);
    setSelectFrontBig(false);
  };
  const clickFontMedium = () => {
    setSelectFontSmall(false);
    setSelectFrontBig(false);
  };
  const clickFontBig = () => {
    setSelectFontSmall(false);
    setSelectFrontBig(true);
  };

  const value = {
    navParent,
    handlerSelect,
    getCookie,
    clickContrast,
    clickStandard,
    selectContrast,
    clickFontSmall,
    clickFontMedium,
    clickFontBig,
    selectFontSmall,
    selectFontBig,
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export {AppProvider, AppContext};
