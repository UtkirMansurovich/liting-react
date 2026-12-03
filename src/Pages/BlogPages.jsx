import React from "react";
import {useParams} from "react-router-dom";
import PageLayout from "../components/Layout/PageLayout";
import BlogList from "../components/Blog/BlogList";

/** /blogs/:catId — kategoriya yozuvlari ro'yxati. */
const BlogPages = () => {
    const {catId} = useParams();
    return (
        <PageLayout tone="muted">
            <BlogList key={catId} catId={catId}/>
        </PageLayout>
    );
};

export default BlogPages;
