import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {RichText} from "../../ui";
import {IconExternal, IconSearch} from "../../ui/icons";
import {motionDisabled} from "../../ui/motion";
import {prepareHtmlCached} from "../../ui/prepareHtml";
import {EMAIL} from "../Header/siteInfo";
import {parseProgram} from "./trainingParse";
import styles from "./TrainingProgram.module.css";

const PHONE = {text: "(+998 71) 280-67-00", tel: "+998712806700"};

const Svg = ({children, size = 16}) => (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.75"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>
);
const IconPhone = (p) => <Svg {...p}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></Svg>;
const IconMail = (p) => <Svg {...p}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></Svg>;
const IconCopy = (p) => <Svg {...p}><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></Svg>;
const IconCheck = (p) => <Svg {...p}><path d="m5 12 4.5 4.5L19 7"/></Svg>;
const IconDrive = (p) => <Svg {...p}><path d="M8.5 3h7l6 10.5-3.5 6h-12L2.5 13.5z"/><path d="M8.5 3 15 14.5h6.5M2.5 13.5h12.5L18 19.5"/></Svg>;
const IconFile = (p) => <Svg {...p}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></Svg>;
const IconClock = (p) => <Svg {...p}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></Svg>;
const IconHourglass = (p) => <Svg {...p}><path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9"/></Svg>;

const initials = (name) => name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const telHref = (phone) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/** Ma'lumot ruscha, sayt tili boshqa bo'lsa — ekran o'quvchi uchun lang="ru". */
function dataLang(lang, sample) {
    return lang !== "ru" && lang !== "uz" && /[а-яё]{3}/i.test(sample || "") ? "ru" : undefined;
}

function useCopy() {
    const [copied, setCopied] = useState(null);
    const copy = useCallback(async (text) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(text);
        } catch {
            setCopied(null);
        }
    }, []);
    useEffect(() => {
        if (!copied) return undefined;
        const id = window.setTimeout(() => setCopied(null), 2000);
        return () => window.clearTimeout(id);
    }, [copied]);
    return [copied, copy];
}

// ---------- O'qituvchilar ----------
function Staff({people, lang}) {
    const {t} = useTranslation();
    const [query, setQuery] = useState("");
    const [copied, copy] = useCopy();
    const q = query.trim().toLowerCase();
    const shown = q ? people.filter((p) => `${p.name} ${p.role}`.toLowerCase().includes(q)) : people;
    const ruLang = dataLang(lang, people[0]?.name);

    return (
        <div className={styles.staff}>
            <div className={styles.toolbar}>
                <label className={styles.search}>
                    <IconSearch size={16}/>
                    <span className={styles.srOnly}>{t("Training.searchStaff")}</span>
                    <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
                           placeholder={t("Training.searchStaff")}/>
                </label>
                <p className={styles.count} aria-live="polite">
                    {q ? `${shown.length} / ${people.length}` : people.length} <span>{t("Training.staffLabel")}</span>
                </p>
            </div>

            {shown.length ? (
                <ul className={styles.people} lang={ruLang}>
                    {shown.map((p, i) => (
                        <li key={p.name} className={styles.person} style={{"--i": Math.min(i, 8)}}>
                            <span className={styles.photo}>
                                {p.photo
                                    ? <img src={p.photo} alt="" width={p.width || 160} height={p.height || 200}
                                           loading="lazy" decoding="async"/>
                                    : <span className={styles.initials} aria-hidden="true">{initials(p.name)}</span>}
                            </span>
                            <div className={styles.personBody}>
                                <h3 className={styles.personName}>{p.name}</h3>
                                {p.role && <p className={styles.personRole}>{p.role}</p>}
                                <ul className={styles.contacts}>
                                    {p.phones.map((phone) => (
                                        <li key={phone} className={styles.phoneRow}>
                                            <a href={telHref(phone)} className={styles.contact}>
                                                <IconPhone size={14}/>{phone}
                                            </a>
                                            <button type="button" className={styles.copy} onClick={() => copy(phone)}
                                                    data-copied={copied === phone || undefined}
                                                    aria-label={`${t("Footer.copy")}: ${phone}`}>
                                                {copied === phone ? <IconCheck size={14}/> : <IconCopy size={14}/>}
                                            </button>
                                        </li>
                                    ))}
                                    {p.ext && (
                                        <li><span className={styles.ext}>{t("Training.ext")} <b>{p.ext}</b></span></li>
                                    )}
                                    {p.email && (
                                        <li>
                                            <a href={`mailto:${p.email}`} className={styles.contact}>
                                                <IconMail size={14}/>{p.email}
                                            </a>
                                        </li>
                                    )}
                                </ul>
                            </div>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className={styles.noResults} role="status">{t("Training.noResults")}</p>
            )}
            <p className={styles.srOnly} aria-live="polite">{copied ? t("Footer.copied") : ""}</p>
        </div>
    );
}

// ---------- Dastur fayllari ----------
function Files({items, lang}) {
    const {t} = useTranslation();
    return (
        <ol className={styles.files} lang={dataLang(lang, items[0]?.title)}>
            {items.map((item, i) => (
                <li key={item.href} style={{"--i": Math.min(i, 9)}}>
                    <a href={item.href} target="_blank" rel="noopener noreferrer" className={styles.file}>
                        <span className={styles.fileIcon} aria-hidden="true">
                            <IconFile size={20}/>
                            <span className={styles.fileNum}>{String(i + 1).padStart(2, "0")}</span>
                        </span>
                        <span className={styles.fileText}>
                            <span className={styles.fileTitle}>{item.title}</span>
                            {item.host && (
                                <span className={styles.fileHost}><IconDrive size={13}/>{item.host}</span>
                            )}
                        </span>
                        <span className={styles.fileGo} aria-hidden="true"><IconExternal size={16}/></span>
                        <span className={styles.srOnly}>({t("Training.opensNewTab")})</span>
                    </a>
                </li>
            ))}
        </ol>
    );
}

// ---------- Yo'nalishlar ----------
function scrollParent(el) {
    for (let node = el?.parentElement; node; node = node.parentElement) {
        const {overflowY} = getComputedStyle(node);
        if (overflowY === "auto" || overflowY === "scroll") return node;
    }
    return null;
}

function Directions({sections, lang}) {
    const {t} = useTranslation();
    const rootRef = useRef(null);
    const navRef = useRef(null);
    const [active, setActive] = useState(sections[0]?.id);
    const sectionId = (id) => `training-dir-${id}`;

    // Qaysi bo'lim o'qilmoqda: modal tanasi (scroll konteyner) bo'yicha
    useEffect(() => {
        const root = rootRef.current;
        const body = scrollParent(root);
        if (!root || !body) return undefined;
        let frame = 0;
        const update = () => {
            frame = 0;
            const top = body.getBoundingClientRect().top + (navRef.current?.offsetHeight || 0) + 24;
            let current = sections[0]?.id;
            sections.forEach((s) => {
                const el = document.getElementById(sectionId(s.id));
                if (el && el.getBoundingClientRect().top <= top) current = s.id;
            });
            if (body.scrollTop + body.clientHeight >= body.scrollHeight - 4) current = sections[sections.length - 1]?.id;
            setActive(current);
        };
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
        body.addEventListener("scroll", onScroll, {passive: true});
        update();
        return () => {
            body.removeEventListener("scroll", onScroll);
            cancelAnimationFrame(frame);
        };
    }, [sections]);

    // Faol chip navigatsiya qatorida ko'rinib tursin
    useEffect(() => {
        const nav = navRef.current;
        const chip = nav?.querySelector(`[data-id="${active}"]`);
        if (!nav || !chip) return;
        const left = chip.offsetLeft - (nav.clientWidth - chip.offsetWidth) / 2;
        nav.scrollTo({left, behavior: motionDisabled() ? "auto" : "smooth"});
    }, [active]);

    const goTo = (id) => {
        const target = document.getElementById(sectionId(id));
        const body = scrollParent(rootRef.current);
        if (!target || !body) return;
        const offset = (navRef.current?.offsetHeight || 0) + 12;
        const top = target.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - offset;
        body.scrollTo({top, behavior: motionDisabled() ? "auto" : "smooth"});
        target.focus({preventScroll: true});
    };

    const ruLang = dataLang(lang, sections[0]?.title);

    return (
        <div ref={rootRef} className={styles.directions} lang={ruLang}>
            <nav ref={navRef} className={styles.dirNav} aria-label={t("Training.contents")}>
                {sections.map((s) => (
                    <button key={s.id} type="button" data-id={s.id} className={styles.dirChip}
                            aria-current={active === s.id || undefined} onClick={() => goTo(s.id)} title={s.title}>
                        <span className={styles.dirChipNum}>{s.num}</span>
                        <span className={styles.dirChipText}>{s.title}</span>
                    </button>
                ))}
            </nav>

            {sections.map((s) => (
                <section key={s.id} id={sectionId(s.id)} className={styles.dir} tabIndex={-1}
                         aria-labelledby={`${sectionId(s.id)}-title`}>
                    <header className={styles.dirHead}>
                        <span className={styles.dirNum} aria-hidden="true">{s.num}</span>
                        <div className={styles.dirHeadText}>
                            <h3 id={`${sectionId(s.id)}-title`} className={styles.dirTitle}>{s.title}</h3>
                            {s.meta.length > 0 && (
                                <ul className={styles.dirMeta}>
                                    {s.meta.map((m) => (
                                        <li key={m.label}>
                                            {/час|soat|hour/i.test(m.label) ? <IconClock size={14}/> : <IconHourglass size={14}/>}
                                            <span>{m.label}:</span> <b>{m.value}</b>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </header>
                    {s.notes.map((n, k) => <p key={k} className={styles.dirNote}>{n}</p>)}
                    <ol className={styles.topics}>
                        {s.topics.map((topic) => (
                            <li key={`${topic.n}-${topic.title}`} className={styles.topic}>
                                <span className={styles.topicNum} aria-hidden="true">{topic.n}</span>
                                <div className={styles.topicBody}>
                                    <p className={styles.topicTitle}>
                                        {topic.title}
                                        {topic.note && <span className={styles.topicNote}> {topic.note}</span>}
                                    </p>
                                    {topic.items.length > 0 && (
                                        <ul className={styles.topicItems}>
                                            {topic.items.map((item, k) => <li key={k}>{item}</li>)}
                                        </ul>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ol>
                </section>
            ))}
        </div>
    );
}

// ---------- Ma'lumot hali yo'q ----------
function Soon() {
    const {t} = useTranslation();
    return (
        <div className={styles.soon}>
            <span className={styles.soonIcon} aria-hidden="true"><IconHourglass size={28}/></span>
            <h3 className={styles.soonTitle}>{t("Training.soonTitle")}</h3>
            <p className={styles.soonText}>{t("Training.soonText")}</p>
            <div className={styles.soonActions}>
                <a href={`mailto:${EMAIL}`} className={styles.soonPrimary}><IconMail size={16}/>{EMAIL}</a>
                <a href={`tel:${PHONE.tel}`} className={styles.soonSecondary}><IconPhone size={16}/>{PHONE.text}</a>
            </div>
        </div>
    );
}

/**
 * Dastur matni: tuzilmasi taniladigan bo'lsa — o'z ko'rinishi (o'qituvchilar kartochkalari va qidiruv,
 * fayl kartochkalari, yo'nalishlar mundarijasi bilan), bo'sh bo'lsa — «tez orada» bloki, aks holda RichText.
 */
export default function TrainingProgram({html, lang}) {
    const prepared = useMemo(() => prepareHtmlCached(html), [html]);
    const parsed = useMemo(() => parseProgram(prepared), [prepared]);

    if (parsed.kind === "staff") return <Staff people={parsed.people} lang={lang}/>;
    if (parsed.kind === "files") return <Files items={parsed.items} lang={lang}/>;
    if (parsed.kind === "directions") return <Directions sections={parsed.sections} lang={lang}/>;
    if (parsed.kind === "empty") return <Soon/>;
    return <RichText html={html}/>;
}
