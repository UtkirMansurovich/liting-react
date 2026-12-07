import React, {lazy, Suspense, useMemo, useRef} from "react";
import {useTranslation} from "react-i18next";
import PageLayout from "../components/Layout/PageLayout";
import {useDocumentMeta} from "../utills/useDocumentMeta";
import {useNearViewport} from "../utills/useNearViewport";
import Hero from "../components/Home/Hero";
import About from "../components/Home/About";
import Departments from "../components/Home/Departments";
import ScienceCouncil from "../components/Home/ScienceCouncil";
import NewsSection from "../components/Home/NewsSection";
import History from "../components/Home/History";
import Laboratory from "../components/Home/Laboratory";
import Training from "../components/Home/Training";
import Partners from "../components/Home/Partners";
import UsefulLinks from "../components/Home/UsefulLinks";
import SectionNav from "../components/Home/SectionNav";
import {BrandLoader} from "../ui/Loader";

// Bosh sahifadagi API kategoriyalari (NewsSection ekranga yaqinlashganda o'zi yuklaydi)
const NEWS_CATEGORY = 9;
const LABORATORY_CATEGORY = 56;

// Bosh muhandislar va murabbiylar: SliderData.js (biografiyalar, ~170 KB) bilan alohida chunk
const PeopleSections = lazy(() => import("../components/Home/People"));

/** Bo'lim kodi ekranga ~800px qolganda yuklanadi; ungacha bo'sh joy (sahifa pastida, ko'rinmaydi). */
function Deferred({children, id, minHeight = "60vh"}) {
    const ref = useRef(null);
    const near = useNearViewport(ref);
    // id — ichidagi birinchi bo'limniki: navigator yuklanmasdan oldin ham joyini topadi
    const placeholder = <div ref={ref} id={id} style={{minHeight}} aria-hidden="true"/>;
    // Kod yuklanayotganda — brend ko'rsatkichi (o'sha balandlikda: sahifa sakramaydi)
    const loading = <div id={id}><BrandLoader size="sm" minHeight={minHeight}/></div>;
    return near ? <Suspense fallback={loading}>{children}</Suspense> : placeholder;
}

const Home = () => {
    const {t} = useTranslation();
    useDocumentMeta({description: t("StartAbout.text")});
    // Suzuvchi navigator: «vitrina» bo'limlari (id'lari komponentlarda); nomlar shu bo'limlar sarlavhalaridan,
    // dark — to'q fonli bo'limlar (navigator to'q variantga o'tadi)
    const sections = useMemo(() => [
        {id: "hero", label: t("BlogPageCom.home"), dark: true},
        {id: "about", label: t("StartAbout.about")},
        {id: "departments", label: t("StartOurCategory.ourCategory")},
        {id: "science-council", label: t("StartFullWidth.eyebrow"), dark: true},
        {id: "news", label: t("StartBlock.ourBlock")},
        {id: "history", label: t("StartHistory.ourHistory"), dark: true},
        {id: "laboratory", label: t("Laboratory.labs")},
        {id: "training", label: t("Training.center"), dark: true},
        {id: "chief-engineers", label: t("People.chiefs")},
        {id: "mentors", label: t("People.mentors"), dark: true},
        {id: "partners", label: t("Partners.nav")},
        {id: "resources", label: t("UsefulResources.title")},
        // Footer (SiteFooter, id="contacts"): «Bog'laning» kartochkasi footer tepasidan 72px chiqib turadi — offset
        {id: "contacts", label: t("StartFooter.contact"), dark: true, offset: 88},
    ], [t]);

    return (
        <PageLayout>
            <Hero/>
            <About/>
            <Departments/>
            <ScienceCouncil/>
            <NewsSection id="home-news-title" anchor="news" title={t("StartBlock.ourBlock")} lead={t("StartBlock.text")}
                         categoryId={NEWS_CATEGORY}/>
            <History/>
            <Laboratory/>
            <Training/>
            <Deferred id="chief-engineers">
                <PeopleSections/>
            </Deferred>
            <Partners/>
            <UsefulLinks/>
            <SectionNav items={sections}/>
        </PageLayout>
    );
};

export default Home;
