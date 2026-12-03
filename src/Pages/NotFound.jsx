import React from "react";
import {useTranslation} from "react-i18next";
import PageLayout from "../components/Layout/PageLayout";
import {Button, Container, EmptyState} from "../ui";

/** Noma'lum manzil (*). */
export default function NotFound() {
    const {t} = useTranslation();
    return (
        <PageLayout tone="muted">
            <Container>
                <EmptyState headingAs="h1" title={t("Common.notFound")} text={t("Common.notFoundText")}
                            action={<Button to="/">{t("Common.toHome")}</Button>}/>
            </Container>
        </PageLayout>
    );
}
