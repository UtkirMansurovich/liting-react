import React, {useEffect, useId, useState} from "react";
import {useTranslation} from "react-i18next";
import {useSearchParams} from "react-router-dom";
import {Button, EmptyState, Spinner} from "../../ui";
import {IconSearch} from "../../ui/icons";
import {BASE_URL} from "../../utills/constant";
import {useFetch} from "../../utills/useFetch";
import CertificateModal from "./CertificateModal";
import styles from "./CertificateSearch.module.css";

/**
 * /page/74 — malaka oshirish sertifikatini JShShIR (PINFL) bo'yicha qidirish.
 * Manzil holati (avvalgi formadagi kabi, sertifikatdagi QR havolalari shunga tayanadi):
 *   ?pnfl=…                      → shu JShShIR bo'yicha ro'yxat
 *   ?pnfl=…&certificateNumber=…  → ro'yxat + sertifikat oynasi darhol ochiladi
 * Yangi qidiruv faqat ?pnfl= ni qoldiradi.
 */
export default function CertificateSearch() {
    const {t} = useTranslation();
    const inputId = useId();
    const [searchParams, setSearchParams] = useSearchParams();
    const query = (searchParams.get("pnfl") || "").trim();
    const [value, setValue] = useState(query);
    const [selected, setSelected] = useState(searchParams.get("certificateNumber") || "");

    useEffect(() => setValue(query), [query]);

    const {data, loading, error, retry} = useFetch(query ? `${BASE_URL}/api/certificate/pnfl/${encodeURIComponent(query)}` : null);
    const rows = data?.success && Array.isArray(data.object) ? data.object : [];

    const onSubmit = (e) => {
        e.preventDefault();
        const pnfl = value.trim();
        if (!pnfl) return;
        setSelected("");
        setSearchParams({pnfl});
    };

    return (
        <div className={styles.root}>
            <form className={styles.form} role="search" onSubmit={onSubmit}>
                <label htmlFor={inputId} className={styles.label}>{t("SearchCertificate.pinfi")}</label>
                <div className={styles.row}>
                    <input id={inputId} type="search" inputMode="numeric" autoComplete="off" required
                           className={styles.input} placeholder={t("SearchCertificate.placeholder")}
                           value={value} onChange={(e) => setValue(e.target.value)}/>
                    <Button type="submit" className={styles.submit} iconEnd={<IconSearch size={18}/>}>
                        {t("Search.search")}
                    </Button>
                </div>
            </form>

            {query && (
                <section className={styles.results} aria-labelledby={`${inputId}-result`} aria-busy={loading}>
                    <h2 id={`${inputId}-result`} className={styles.heading}>{t("SearchCertificate.result")}</h2>

                    {loading && <Spinner label={t("SearchCertificate.loading")} minHeight="8rem"/>}

                    {!loading && error && (
                        <EmptyState variant="error" title={t("Common.error")}
                                    action={<Button variant="secondary" onClick={retry}>{t("Common.retry")}</Button>}/>
                    )}

                    {!loading && !error && rows.length === 0 && (
                        <EmptyState variant="search" title={t("SearchCertificate.notCertificate")}/>
                    )}

                    {!loading && !error && rows.length > 0 && (
                        <div className={styles.tableWrap} role="region" aria-labelledby={`${inputId}-result`} tabIndex={0}>
                            <table className={styles.table}>
                                <thead>
                                <tr>
                                    <th scope="col">№</th>
                                    <th scope="col">{t("SearchCertificate.fullName")}</th>
                                    <th scope="col">{t("SearchCertificate.pinfi")}</th>
                                    <th scope="col">{t("SearchCertificate.certificate")}</th>
                                    <th scope="col">{t("SearchCertificate.course")}</th>
                                    <th scope="col">{t("SearchCertificate.action")}</th>
                                </tr>
                                </thead>
                                <tbody>
                                {rows.map((item, index) => (
                                    <tr key={item?.certificateNumber ?? index}>
                                        <td>{index + 1}</td>
                                        <td>{item?.fullName}</td>
                                        <td className={styles.num}>{item?.pnfl}</td>
                                        <td className={styles.num}>{item?.certificateNumber}</td>
                                        <td>{item?.courseName}</td>
                                        <td>
                                            <button type="button" className={styles.pdf} aria-haspopup="dialog"
                                                    onClick={() => setSelected(item?.certificateNumber || "")}>
                                                PDF
                                                <span className={styles.srOnly}> — {item?.certificateNumber}</span>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}

            <CertificateModal open={Boolean(selected && query)} onClose={() => setSelected("")}
                              certificateNumber={selected} pnfl={query}/>
        </div>
    );
}
