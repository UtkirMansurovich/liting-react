import React from "react";
import {useParams} from "react-router-dom";
import PageLayout from "../components/Layout/PageLayout";
import BlogList from "../components/Blog/BlogList";
import {idFromParam} from "../utills/slug";

/** /blogs/:catId — kategoriya yozuvlari ro'yxati; parametr «id-nom» — faqat id olinadi. */
const BlogPages = () => {
    const catId = idFromParam(useParams().catId);
    return (
        <PageLayout tone="muted">
            <BlogList key={catId} catId={catId}/>
        </PageLayout>
    );
};

export default BlogPages;
