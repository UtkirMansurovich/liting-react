import React, {useState} from "react";
import PageLayout from "../components/Layout/PageLayout";
import {Spinner} from "../ui";
import {useDocumentMeta} from "../utills/useDocumentMeta";
import styles from "./QuizPage.module.css";

/**
 * /quiz — Jotform anketasi. Forma o'zi o'zgartirilmaydi, faqat yangi sahifa karkasiga o'raladi
 * (avvalgi App.jsx'dagi QuizRedirect: iframe balandligi 2500px va pastdagi Jotform yozuvini yopuvchi qatlam).
 */
export default function QuizPage() {
    const [loading, setLoading] = useState(true);
    useDocumentMeta({});
    return (
        <PageLayout>
            {loading && <Spinner minHeight="50vh"/>}
            <div className={styles.frame}>
                <iframe
                    title="Jotform"
                    onLoad={() => setLoading(false)}
                    src="https://form.jotform.com/242628953144461"
                    className={styles.iframe}
                />
                <div className={styles.cover}/>
            </div>
        </PageLayout>
    );
}
