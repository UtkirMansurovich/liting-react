import React, {useContext, useEffect, useState} from "react";
import {AppContext} from "../context";
import {BASE_URL, BASE_URL_PHOTO} from "../utills/constant";
import {useFetch} from "../utills/useFetch";
import {formatDate} from "../utills/dateParts";
import {toNewLatin, fixUzbekWords} from "../utills/newLatin";
import {Badge, Button, Card, Container, Grid, Section, SectionHeading} from "../ui";
import styles from "./UiKit.module.css";

/*
 * Dizayn tizimi namunalari (/ui) — faqat dev serverda ochiladi (App.jsx).
 * Tokenlar va bazaviy komponentlarni haqiqiy ma'lumot bilan ko'rish, kontrast va shrift
 * rejimlarini sinash uchun. Saytning o'zi uchun sahifa emas.
 */

const COLOR_TOKENS = [
    ["--color-text-primary", "Asosiy matn"],
    ["--color-text-secondary", "Ikkinçi darajali matn"],
    ["--color-text-muted", "Yordamçi matn (faqat oq fonda)"],
    ["--color-text-heading", "Sarlavha"],
    ["--color-accent-primary", "Aksent: tugma, havola"],
    ["--color-accent-hover", "Aksent hover"],
    ["--color-accent-secondary", "Ikkinçi aksent (korporativ kök)"],
    ["--color-accent-vivid", "Bezak aksenti (töq fon ustida)"],
    ["--color-bg-inverse", "Töq fon: top-bar, footer"],
    ["--color-text-on-dark", "Töq fondagi matn"],
    ["--color-text-on-dark-muted", "Töq fondagi ikkinçi matn"],
    ["--color-bg-muted", "Kulrang fon"],
    ["--color-border", "Çegara"],
    ["--color-success", "Muvaffaqiyat"],
    ["--color-warning", "Ogohlantiriş"],
    ["--color-danger", "Xato"],
];

const TYPE_TOKENS = [
    ["--text-5xl", "Bosh sahifa banneri", 700],
    ["--text-4xl", "Sahifa sarlavhasi (h1)", 700],
    ["--text-3xl", "Bölim sarlavhasi (h2)", 700],
    ["--text-2xl", "Kiçik sarlavha (h3)", 600],
    ["--text-xl", "Kartoçka sarlavhasi", 600],
    ["--text-lg", "Lead matn", 400],
    ["--text-md", "Asosiy matn", 400],
    ["--text-sm", "Izoh, meta", 400],
    ["--text-xs", "Sana, teg", 600],
];

const SPACE_TOKENS = ["--space-1", "--space-2", "--space-3", "--space-4", "--space-6", "--space-8", "--space-12", "--space-16", "--space-20"];

function parseColor(value) {
    const probe = document.createElement("span");
    probe.style.color = value;
    document.body.appendChild(probe);
    const rgb = getComputedStyle(probe).color.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
    probe.remove();
    return rgb;
}

function luminance([r, g, b]) {
    const f = (c) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrast(a, b) {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
}

function Swatch({token, label, version}) {
    const [info, setInfo] = useState(null);
    useEffect(() => {
        const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
        const rgb = parseColor(value);
        setInfo({value, onWhite: contrast(rgb, [255, 255, 255]), dark: luminance(rgb) < 0.4});
    }, [token, version]);

    return (
        <div className={styles.swatch}>
            <div className={styles.chip} style={{background: `var(${token})`, color: info?.dark ? "#fff" : "#030e27"}}>
                {info && `${info.onWhite.toFixed(2)} : 1`}
            </div>
            <div className={styles.swatchInfo}>
                <code>{token}</code>
                <span>{label}</span>
                {info && <span>{info.value}</span>}
            </div>
        </div>
    );
}

function pick(item, field, lang) {
    if (!item) return "";
    if (lang === "oz") return toNewLatin(item[`${field}_oz`]);
    const l = lang === "en" || lang === "uz" ? lang : "ru";
    return fixUzbekWords(item[`${field}_${l}`], l);
}

const UiKit = () => {
    const {
        getCookie, selectContrast, selectFontSmall, selectFontBig,
        clickStandard, clickContrast, clickFontSmall, clickFontMedium, clickFontBig,
    } = useContext(AppContext);
    const lang = getCookie?.i18next || "ru";
    const {data: newsData} = useFetch(`${BASE_URL}/api/blog/all/9`);
    const news = (newsData?.object || []).slice(0, 3);
    const version = `${selectContrast}-${selectFontSmall}-${selectFontBig}`;
    const fontLevel = selectFontBig ? 3 : selectFontSmall ? 1 : 2;

    useEffect(() => {
        document.title = "Dizayn tizimi — UI kit";
    }, []);

    return (
        <div className={styles.page}>
            <div className={styles.toolbar}>
                <Container className={styles.toolbarInner}>
                    <p className={styles.toolbarTitle}>«ÖZLITINEFTGAZ» AJ · UI kit</p>
                    <div className={styles.toggleGroup} role="group" aria-label="Kontrast">
                        <button className={styles.toggle} aria-pressed={selectContrast} onClick={clickStandard}>Standart</button>
                        <button className={styles.toggle} aria-pressed={!selectContrast} onClick={clickContrast}>Oq-qora</button>
                    </div>
                    <div className={styles.toggleGroup} role="group" aria-label="Şrift kattaligi">
                        <button className={styles.toggle} aria-pressed={fontLevel === 1} onClick={clickFontSmall}>A</button>
                        <button className={styles.toggle} aria-pressed={fontLevel === 2} onClick={clickFontMedium}>A+</button>
                        <button className={styles.toggle} aria-pressed={fontLevel === 3} onClick={clickFontBig}>A++</button>
                    </div>
                </Container>
            </div>

            <Section>
                <SectionHeading
                    as="h1"
                    eyebrow="Dizayn tizimi"
                    title="Tokenlar va bazaviy komponentlar"
                    lead="Yangi sahifalar faqat şu ranglar, shrift ölçamlari va oraliqlardan foydalanadi. Fayllar: src/styles/tokens.css va src/ui."
                />
                <div className={styles.block}>
                    <h2 className={styles.subTitle}>Ranglar (raqam — oq fondagi kontrast)</h2>
                    <div className={styles.swatches}>
                        {COLOR_TOKENS.map(([token, label]) => (
                            <Swatch key={token} token={token} label={label} version={version}/>
                        ))}
                    </div>
                </div>
            </Section>

            <Section tone="muted">
                <div className={styles.block}>
                    <h2 className={styles.subTitle}>Tipografiya — Inter</h2>
                    {TYPE_TOKENS.map(([token, label, weight]) => (
                        <div key={token} className={styles.typeRow}>
                            <span className={styles.typeLabel}>{token}<br/>{label}</span>
                            <p className={styles.typeSample} style={{fontSize: `var(${token})`, fontWeight: weight}}>
                                Neft-gaz konlarini özlaştiriş — «ÖZLITINEFTGAZ» AJ
                            </p>
                        </div>
                    ))}
                    <p className={styles.prose}>
                        Kirill: «ÖZLITINEFTGAZ» АЖ нефт-газ конларини ўзлаштириш, қурилиш ва ғалла ҳамда Ҳ, Ғ, Қ, Ў
                        ҳарфлари. Yangi lotin: Ö ö, Ğ ğ, Ş ş, Ç ç, maʼlumot, taʼlim. Rus: АО «ÖZLITINEFTGAZ» —
                        научно-исследовательский и проектный институт нефти и газа. English: JSC «ÖZLITINEFTGAZ»
                        is an integrated research and design organisation for the oil and gas industry.
                    </p>
                </div>
            </Section>

            <Section>
                <div className={styles.block}>
                    <h2 className={styles.subTitle}>Tugmalar va yorliqlar</h2>
                    <div className={styles.row}>
                        <Button>Batafsil</Button>
                        <Button variant="secondary">Barça yangiliklar</Button>
                        <Button variant="ghost" iconEnd="→">Keyingi</Button>
                        <Button size="lg" iconEnd="→">Sertifikatni yuklab oliş</Button>
                        <Button disabled>Faol emas</Button>
                    </div>
                    <div className={styles.row}>
                        <Badge>25.11.2026</Badge>
                        <Badge tone="brand">Yangiliklar</Badge>
                        <Badge tone="inverse">NEFTGAZ MALAKA</Badge>
                    </div>
                </div>
            </Section>

            <Section tone="muted">
                <SectionHeading
                    eyebrow="Kartoçkalar · API'dan"
                    title="Soʼnggi yangiliklar"
                    lead="Card + Grid: haqiqiy /api/blog/all/9 maʼlumotlari, joriy tilda va newLatin.js orqali."
                    action={<Button variant="secondary" to="/blogs/9">Barçasi</Button>}
                />
                <Grid min="300px">
                    {news.map((item) => (
                        <Card
                            key={item.id}
                            to={`/blogs/${item.category?.id}/${item.id}`}
                            image={item.mainImage?.hashId ? BASE_URL_PHOTO + item.mainImage.hashId : undefined}
                            meta={<>
                                <Badge>{formatDate(item.publishDate, lang)}</Badge>
                                <span>{pick(item.category, "name", lang)}</span>
                            </>}
                            title={pick(item, "title", lang)}
                            excerpt={pick(item, "anons", lang)}
                        />
                    ))}
                </Grid>
            </Section>

            <Section tone="inverse">
                <SectionHeading
                    eyebrow="Töq bölim"
                    title="Section tone=&quot;inverse&quot;"
                    lead="Içidagi komponentlar ranglarni özi töq fonga moslaydi."
                    action={<Button variant="inverse">Boğlaniş</Button>}
                />
                <div className={styles.row}>
                    <Button>Asosiy amal</Button>
                    <Badge tone="brand">Yorliq</Badge>
                </div>
            </Section>

            <Section>
                <div className={styles.block}>
                    <h2 className={styles.subTitle}>Oraliqlar, burçaklar, soyalar</h2>
                    {SPACE_TOKENS.map((token) => (
                        <div key={token} className={styles.spaceRow}>
                            <span style={{width: 96}}>{token}</span>
                            <div className={styles.spaceBar} style={{width: `var(${token})`}}/>
                        </div>
                    ))}
                    <div className={styles.row}>
                        {["--radius-sm", "--radius-md", "--radius-lg"].map((r) => (
                            <div key={r} className={styles.shapeBox} style={{borderRadius: `var(${r})`}}>{r}</div>
                        ))}
                        {["--shadow-sm", "--shadow-md", "--shadow-lg"].map((s) => (
                            <div key={s} className={styles.shapeBox} style={{boxShadow: `var(${s})`, borderColor: "transparent"}}>{s}</div>
                        ))}
                    </div>
                </div>
            </Section>
        </div>
    );
};

export default UiKit;
