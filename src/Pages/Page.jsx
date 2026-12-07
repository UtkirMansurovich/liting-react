import React from "react";
import {useParams} from "react-router-dom";
import PageLayout from "../components/Layout/PageLayout";
import Article from "../components/Article/Article";
import {idFromParam} from "../utills/slug";

/** /page/:catId (matnli sahifa) va /blogs/:catId/:blogId (yangilik); parametrlar «id-nom» — faqat id olinadi. */
const Page = () => {
    const params = useParams();
    const catId = idFromParam(params.catId);
    const blogId = params.blogId ? idFromParam(params.blogId) : undefined;
    return (
        <PageLayout>
            <Article key={`${catId}/${blogId || ""}`} catId={catId} blogId={blogId}/>
        </PageLayout>
    );
};

export default Page;
