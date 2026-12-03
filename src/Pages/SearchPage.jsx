import React from "react";
import PageLayout from "../components/Layout/PageLayout";
import SearchResults from "../components/Search/SearchResults";

/** /search?page=N&keyword=… */
function SearchPage() {
    return (
        <PageLayout tone="muted">
            <SearchResults/>
        </PageLayout>
    );
}

export default SearchPage;
