import React, {lazy, Suspense, useRef} from "react";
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
import Training from "../components/Home/Training";
import Partners from "../components/Home/Partners";
import UsefulLinks from "../components/Home/UsefulLinks";
import Visitors from "../components/Home/Visitors";

// Bosh sahifadagi API kategoriyalari (NewsSection ekranga yaqinlashganda o'zi yuklaydi)
const NEWS_CATEGORY = 9;
const LABORATORY_CATEGORY = 56;

// Bosh muhandislar va murabbiylar: SliderData.js (biografiyalar, ~170 KB) bilan alohida chunk
const PeopleSections = lazy(() => import("../components/Home/People"));

/** Bo'lim kodi ekranga ~800px qolganda yuklanadi; ungacha bo'sh joy (sahifa pastida, ko'rinmaydi). */
function Deferred({children, minHeight = "60vh"}) {
    const ref = useRef(null);
    const near = useNearViewport(ref);
    const placeholder = <div ref={ref} style={{minHeight}} aria-hidden="true"/>;
    return near ? <Suspense fallback={placeholder}>{children}</Suspense> : placeholder;
}

const Home = () => {
    const {t} = useTranslation();
    useDocumentMeta({description: t("StartAbout.text")});

    return (
        <PageLayout>
            <Hero/>
            <About/>
            <Departments/>
            <ScienceCouncil/>
            <NewsSection id="home-news-title" title={t("StartBlock.ourBlock")} lead={t("StartBlock.text")}
                         categoryId={NEWS_CATEGORY}/>
            <History/>
            <NewsSection id="home-lab-title" title={t("Laboratory.Title")}
                         lead={[t("Laboratory.Text"), t("Laboratory.Text-2")]}
                         categoryId={LABORATORY_CATEGORY} tone="muted"/>
            <Training/>
            <Deferred>
                <PeopleSections/>
            </Deferred>
            <Partners/>
            <UsefulLinks/>
            <Visitors/>
        </PageLayout>
    );
};

export default Home;
