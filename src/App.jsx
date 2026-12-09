import React, {lazy, Suspense, useContext, useEffect} from 'react';
import {BrowserRouter as Router, Route, Routes, useLocation} from "react-router-dom";
import {useA11yAttributes} from "./ui/useA11yAttributes";
import {useTranslation} from "react-i18next";
import {AppContext} from "./context";
import PageLayout from "./components/Layout/PageLayout";
import {hideBoot} from "./ui/Loader";
import {SkeletonPage} from "./ui/SkeletonPage";
import {loaders, skeletonVariant, startRoutePrefetch} from "./routes";
import {BASE_URL} from "./utills/constant";
import {fetchJson} from "./utills/useFetch";
import {stripLang, useUrlLang} from "./utills/locale";

/*
 * Har bir sahifa alohida chunk (React.lazy): ichki sahifaga kirgan foydalanuvchi bosh sahifa kodini
 * (SliderData biografiyalari va h.k.) yuklamaydi, sertifikat/PDF kodi faqat /page/74 da kerak bo'ladi.
 * Asosiy bundle'da faqat karkas: router, i18n, context, Header, Footer, ui.
 */
const Home = lazy(loaders.home);
const Page = lazy(loaders.page);
const BlogPages = lazy(loaders.blogs);
const SearchPage = lazy(loaders.search);
const QuizPage = lazy(loaders.quiz);
const NotFound = lazy(loaders.notFound);
// Chat tugmasi va «bog'lanish markazi» (Pavior vidjeti ustidan) — alohida kichik chunk, sahifa bilan talashmaydi
const ChatLauncher = lazy(() => import("./components/Chat/ChatLauncher"));

// Bosh sahifadan kirilganda: sahifa chunk'i va banner ma'lumoti tarjimalar bilan parallel yuklana boshlaydi
// (useFetch keshi so'rovni Hero bilan ulashadi — ikkinchi marta yuborilmaydi).
if (typeof window !== "undefined" && stripLang(window.location.pathname) === "/") {
    loaders.home();
    fetchJson(`${BASE_URL}/api/blog/all/main_slider`).catch(() => {});
}

// Dizayn tizimi namunalari sahifasi (/ui) — faqat dev serverda; production bundle'ga kirmaydi.
const UiKit = import.meta.env.DEV ? lazy(() => import("./Pages/UiKit")) : null;

// Sahifa chunk'i yuklanguncha header va footer joyida qoladi, o'rtada — ochilayotgan sahifa shaklidagi skelet
// (150ms kechikib chiqadi; kod odatda oldindan yuklangan bo'ladi — routes.js startRoutePrefetch)
function PageFallback() {
    const {pathname} = useLocation();
    return (
        <PageLayout>
            <SkeletonPage variant={skeletonVariant(pathname)}/>
        </PageLayout>
    );
}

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
    useEffect(startRoutePrefetch, []);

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
