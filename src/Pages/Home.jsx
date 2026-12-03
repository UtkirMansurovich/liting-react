import React, {useContext} from "react";
import {useTranslation} from "react-i18next";
import {AppContext} from "../context";
import PageLayout from "../components/Layout/PageLayout";
import Hero from "../components/Home/Hero";
import About from "../components/Home/About";
import Departments from "../components/Home/Departments";
import ScienceCouncil from "../components/Home/ScienceCouncil";
import NewsSection from "../components/Home/NewsSection";
import History from "../components/Home/History";
import Training from "../components/Home/Training";
import {ChiefEngineers, Mentors} from "../components/Home/People";
import Partners from "../components/Home/Partners";
import UsefulLinks from "../components/Home/UsefulLinks";
import Visitors from "../components/Home/Visitors";

// Bosh sahifadagi API kategoriyalari (ma'lumot context.jsx'da yuklanadi)
const NEWS_CATEGORY = 9;
const LABORATORY_CATEGORY = 56;

const Home = () => {
    const {t} = useTranslation();
    const {allBlogs, labor} = useContext(AppContext);

    return (
        <PageLayout>
            <Hero/>
            <About/>
            <Departments/>
            <ScienceCouncil/>
            <NewsSection id="home-news-title" title={t("StartBlock.ourBlock")} lead={t("StartBlock.text")}
                         items={allBlogs} categoryId={NEWS_CATEGORY}/>
            <History/>
            <NewsSection id="home-lab-title" title={t("Laboratory.Title")}
                         lead={[t("Laboratory.Text"), t("Laboratory.Text-2")]}
                         items={labor} categoryId={LABORATORY_CATEGORY} tone="muted"/>
            <Training/>
            <ChiefEngineers/>
            <Mentors/>
            <Partners/>
            <UsefulLinks/>
            <Visitors/>
        </PageLayout>
    );
};

export default Home;
