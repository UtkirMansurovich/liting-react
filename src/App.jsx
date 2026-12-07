import React, {lazy, Suspense, useContext, useEffect} from 'react';
import {BrowserRouter as Router, Route, Routes} from "react-router-dom";
import {useA11yAttributes} from "./ui/useA11yAttributes";
import {useTranslation} from "react-i18next";
import {AppContext} from "./context";
import PageLayout from "./components/Layout/PageLayout";
import {BrandLoader, hideBoot} from "./ui/Loader";
import {BASE_URL} from "./utills/constant";
import {fetchJson} from "./utills/useFetch";
import {stripLang, useUrlLang} from "./utills/locale";

/*
 * Har bir sahifa alohida chunk (React.lazy): ichki sahifaga kirgan foydalanuvchi bosh sahifa kodini
 * (SliderData biografiyalari va h.k.) yuklamaydi, sertifikat/PDF kodi faqat /page/74 da kerak bo'ladi.
 * Asosiy bundle'da faqat karkas: router, i18n, context, Header, Footer, ui.
 */
const loadHome = () => import("./Pages/Home");
const Home = lazy(loadHome);
const Page = lazy(() => import("./Pages/Page"));
const BlogPages = lazy(() => import("./Pages/BlogPages"));
const SearchPage = lazy(() => import("./Pages/SearchPage"));
const QuizPage = lazy(() => import("./Pages/QuizPage"));
const NotFound = lazy(() => import("./Pages/NotFound"));
// Chat tugmasi va «bog'lanish markazi» (Pavior vidjeti ustidan) — alohida kichik chunk, sahifa bilan talashmaydi
const ChatLauncher = lazy(() => import("./components/Chat/ChatLauncher"));

// Bosh sahifadan kirilganda: sahifa chunk'i va banner ma'lumoti tarjimalar bilan parallel yuklana boshlaydi
// (useFetch keshi so'rovni Hero bilan ulashadi — ikkinchi marta yuborilmaydi).
if (typeof window !== "undefined" && stripLang(window.location.pathname) === "/") {
    loadHome();
    fetchJson(`${BASE_URL}/api/blog/all/main_slider`).catch(() => {});
}

// Dizayn tizimi namunalari sahifasi (/ui) — faqat dev serverda; production bundle'ga kirmaydi.
const UiKit = import.meta.env.DEV ? lazy(() => import("./Pages/UiKit")) : null;

// Sahifa chunk'i yuklanguncha header va footer joyida qoladi
const PageFallback = () => (
    <PageLayout>
        <BrandLoader page/>
    </PageLayout>
);

/**
 * Sahifa Suspense'i ichida, marshrutlar yonida: sahifa chunk'i yuklanib, birinchi marta chizilganda effekt ishlaydi
 * (to'xtab turgan Suspense ichidagi komponentlarning effekti birinchi o'rnatishda bajarilmaydi) — shunda
 * birinchi ochilish ekrani (#boot) yo'qoladi.
 */
function BootDone() {
    useEffect(hideBoot, []);
    return null;
}

function App() {
    const {selectContrast, selectFontSmall, selectFontBig} = useContext(AppContext);
    useA11yAttributes({selectContrast, selectFontSmall, selectFontBig});

    // Til manzilda (/en/…): router basename shu prefiks, shuning uchun ichkaridagi havolalar prefikssiz yoziladi.
    // Til almashganda (yoki «Orqaga» boshqa tilli sahifaga qaytganda) router yangi basename bilan qayta o'rnatiladi.
    const urlLang = useUrlLang();
    const {i18n} = useTranslation();
    useEffect(() => {
        if (i18n.resolvedLanguage !== urlLang) i18n.changeLanguage(urlLang);
    }, [urlLang, i18n]);

    return (
        <div className={!selectContrast ? "all-contrast" : undefined}>
            <Router basename={`/${urlLang}`} key={urlLang}>
                <Suspense fallback={<PageFallback/>}>
                    <BootDone/>
                    <Routes>
                        <Route path='/' element={<Home/>}/>
                        <Route path='/page/:catId' element={<Page/>}/>
                        <Route path='/blogs/:catId' element={<BlogPages/>}/>
                        <Route path='/blogs/:catId/:blogId' element={<Page/>}/>
                        <Route path='/search' element={<SearchPage/>}/>
                        <Route path='/quiz' element={<QuizPage/>}/>
                        {UiKit && <Route path='/ui' element={<UiKit/>}/>}
                        <Route path='*' element={<NotFound/>}/>
                    </Routes>
                </Suspense>
            </Router>
            <Suspense fallback={null}>
                <ChatLauncher/>
            </Suspense>
        </div>
    );
}

export default App;
