import React from "react";
import {useParams} from "react-router-dom";
import PageLayout from "../components/Layout/PageLayout";
import Article from "../components/Article/Article";

/** /page/:catId (matnli sahifa) va /blogs/:catId/:blogId (yangilik). */
const Page = () => {
    const {blogId, catId} = useParams();
    return (
        <PageLayout>
            <Article key={`${catId}/${blogId || ""}`} catId={catId} blogId={blogId}/>
        </PageLayout>
    );
};

export default Page;
