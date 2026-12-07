import React, {useCallback, useEffect, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {useTranslation} from "react-i18next";
import {IconArrowLeft, IconArrowRight, IconClose} from "../../ui/icons";
import {usePresence} from "../../ui/motion";
import {EMAIL, SOCIALS} from "../Header/siteInfo";
import {IconMail, IconTelegram} from "../Header/icons";
import {useOpenNow} from "../../utills/workHours";
import styles from "./ChatLauncher.module.css";

const PHONE = {text: "(+998 71) 280-67-00", tel: "+998712806700"};
const TELEGRAM = SOCIALS.find((s) => s.name === "Telegram");
const TEASER_KEY = "chatTeaserSeen";
const FALLBACK_KEY = "chatFallback";
const TEASER_DELAY = 8000;
const TEASER_HIDE = 15000;
const LOAD_TIMEOUT = 15000; // skript yuklana boshlagandan (yoki bosilgandan) beri chat chiqishini kutish
const CLICK_GRACE = 6000; // skript ancha oldin yuklangan bo'lsa ham bosilgandan keyin shuncha kutiladi
const RESEND_EVERY = 2000; // ochish buyrug'ini takrorlash oralig'i (birinchisi auth tugamasdan kelgan bo'lishi mumkin)

/*
 * Chat — MomentCRM/Pavior vidjeti (index.html'da load + idle'dan keyin ulanadi; tugmaga sichqoncha/fokus kelsa yoki
 * panel ochilsa — darhol, window.__loadThirdParty). Uning oynasi boshqa domendagi
 * iframe: ichini sayt bezay olmaydi. Shuning uchun ularning dumaloq tugmasi yashiriladi (<html data-chat="custom">;
 * bosishlarni #moment-bubble-frame emas, uning ota div'i ushlaydi — u bizning tugma ustida turib chatni o'zi ochardi), o'rniga bizning tugma va «bog'lanish markazi» paneli; «Operator bilan chat» kartochkasi
 * Pavior('open') chaqiradi, «Ortga»/✕ — Pavior('close') (ikkalasi brauzerda tekshirilgan; oyna display: none/block
 * bilan almashadi, 400×550, bottom 100px). Chat tayyor bo'lguncha (#moment-chat-frame hali yo'q yoki ko'rinmagan)
 * panel ochiq qoladi, kartochka «yuklanmoqda» holatida. LOAD_TIMEOUT ichida chiqmasa: Pavior umuman yuklanmagan
 * bo'lsa (oyna elementi yo'q — tarmoq, reklama bloklovchi) — kartochkada xato va «qayta urinish», tugma qoladi;
 * yuklangan, lekin 'open' ishlamagan bo'lsa — zaxira rejim: bizning tugma yo'qoladi, Pavior'ning o'z tugmasi qaytadi
 * (sessiya davomida eslab qolinadi).
 */
const loadPavior = () => window.__loadThirdParty?.();
const chatFrameExists = () => Boolean(document.getElementById("moment-chat-frame"));
const pavior = (...args) => {
    const fn = window.Pavior || window.MomentCRM;
    if (typeof fn !== "function") return false;
    fn(...args);
    return true;
};

/** Pavior chat oynasi ekranda ko'rinib turibdimi (o'zi yoki ota-onasi yashirilmagan, o'lchami bor, ekran ichida). */
function chatVisible() {
    const frame = document.getElementById("moment-chat-frame");
    if (!frame) return false;
    const rect = frame.getBoundingClientRect();
    if (rect.width < 80 || rect.height < 80) return false;
    if (rect.bottom <= 0 || rect.right <= 0 || rect.top >= window.innerHeight || rect.left >= window.innerWidth) return false;
    for (let el = frame; el && el !== document.body; el = el.parentElement) {
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden") return false;
        // Oynaning o'z shaffofligi hisobga olinmaydi: bizning ochilish animatsiyasi (chatFrameIn) uni 0 dan boshlaydi
        if (el !== frame && Number(cs.opacity) < 0.05) return false;
    }
    return true;
}

const readFlag = (storage, key) => {
    try {
        return window[storage].getItem(key) === "1";
    } catch {
        return false;
    }
};
const writeFlag = (storage, key) => {
    try {
        window[storage].setItem(key, "1");
    } catch {
        // xususiy rejim — eslab qolinmaydi
    }
};

/** Chat belgisi: xabar pufakchasi, ichida «yozmoqda» kabi vaqti-vaqti bilan to'lqinlanuvchi uchta nuqta (tilga bog'liq emas). */
const ChatGlyph = () => (
    <svg className={styles.glyph} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <path className={styles.glyphBubble}
              d="M16 4C9.1 4 3.5 8.8 3.5 14.7c0 3.3 1.7 6.2 4.4 8.2L6.8 28l5.7-3c1.1.3 2.3.4 3.5.4 6.9 0 12.5-4.8 12.5-10.7S22.9 4 16 4Z"/>
        {[10.6, 16, 21.4].map((cx, i) => (
            <circle key={cx} className={styles.glyphDot} cx={cx} cy="14.8" r="1.9" style={{"--d": i}}/>
        ))}
    </svg>
);

/**
 * Chat oynasi ustidagi «Ortga / ✕» paneli joyi: oyna tepasidan yuqorida. Telefonda Pavior oynani to'liq ekran qiladi
 * (inline height: 100%; bizning tugma ham ostida qoladi) — unda {full: true}: panel ekran tepasida, oyna CSS'da
 * shu panel balandligicha pastga suriladi (html[data-chat-full]). Inline uslubdan aniqlanadi, o'lchamdan emas —
 * aks holda surilgan oyna keyingi tekshiruvda «to'liq ekran emas» bo'lib qolardi.
 */
function barPosition() {
    const frame = document.getElementById("moment-chat-frame");
    if (!frame) return null;
    if (frame.style.height === "100%") return {full: true};
    const r = frame.getBoundingClientRect();
    if (r.width < 80 || r.top < 60) return null;
    // position: fixed right/bottom scroll panelisiz viewportdan hisoblanadi — innerWidth unga scroll panelni ham qo'shadi
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    return {right: Math.round(vw - r.right), bottom: Math.round(vh - r.top + 8), width: Math.round(r.width)};
}

const sameBar = (a, b) => (!a && !b) || (a && b && a.full === b.full && a.right === b.right && a.bottom === b.bottom
    && a.width === b.width);

const IconChat = (props) => (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>
        <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/>
        <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" strokeWidth="2.4"/>
    </svg>
);
const IconPhone = (props) => (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>
        <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>
    </svg>
);

/**
 * Sayt bo'ylab o'ng pastki burchakdagi chat tugmasi (3D shisha «shar», aylanuvchi nur halqasi; ochilganda tanga kabi
 * aylanib ✕ ga o'tadi), 8 s dan keyin bir marta chiqadigan salomlashuv pufakchasi (avval «yozmoqda» nuqtalari)
 * va «bog'lanish markazi» paneli: salomlashuv, «hozir ochiq/yopiq», operator bilan chat / Telegram / qo'ng'iroq /
 * e-mail. document.body'ga portal (.all-contrast filtri ichida fixed ekranga nisbatan bo'lmaydi).
 */
export default function ChatLauncher() {
    const {t} = useTranslation();
    const [fallback, setFallback] = useState(() => readFlag("sessionStorage", FALLBACK_KEY));
    const [panel, setPanel] = useState(false);
    const [chat, setChat] = useState(false); // Pavior oynasi ochiq (yoki ochilmoqda)
    const [teaser, setTeaser] = useState(false);
    const [typing, setTyping] = useState(true);
    const [bar, setBar] = useState(null); // chat oynasi ustidagi panel joyi
    const [status, setStatus] = useState("idle"); // «Operator bilan chat»: idle | loading | error
    const [ready, setReady] = useState(chatFrameExists); // Pavior oynasi yaratilgan (chat ochishga tayyor)
    const open = useOpenNow(panel || teaser);
    const {mounted, closing} = usePresence(panel);
    const launcherRef = useRef(null);
    const panelRef = useRef(null);
    const pollRef = useRef(0);

    // Pavior'ning o'z tugmasini yashirish (zaxira rejimda qaytadi)
    useEffect(() => {
        if (fallback) return undefined;
        const root = document.documentElement;
        root.dataset.chat = "custom";
        return () => {
            delete root.dataset.chat;
        };
    }, [fallback]);

    useEffect(() => {
        const root = document.documentElement;
        if (chat && bar?.full) root.dataset.chatFull = "";
        else delete root.dataset.chatFull;
        return () => {
            delete root.dataset.chatFull;
        };
    }, [chat, bar]);

    useEffect(() => {
        const root = document.documentElement;
        if (chat) root.dataset.chatOpen = "";
        else delete root.dataset.chatOpen;
        return () => {
            delete root.dataset.chatOpen;
        };
    }, [chat]);

    const stopPoll = () => {
        window.clearInterval(pollRef.current);
        pollRef.current = 0;
    };
    useEffect(() => stopPoll, []);

    // Salomlashuv pufakchasi: bir marta, 8 s dan keyin; 15 s da o'zi yopiladi
    useEffect(() => {
        if (fallback || readFlag("localStorage", TEASER_KEY)) return undefined;
        const show = window.setTimeout(() => {
            setTyping(true);
            setTeaser(true);
        }, TEASER_DELAY);
        return () => window.clearTimeout(show);
    }, [fallback]);

    useEffect(() => {
        if (!teaser) return undefined;
        const type = window.setTimeout(() => setTyping(false), 1400);
        const hide = window.setTimeout(() => {
            setTeaser(false);
            writeFlag("localStorage", TEASER_KEY);
        }, TEASER_HIDE);
        return () => {
            window.clearTimeout(type);
            window.clearTimeout(hide);
        };
    }, [teaser]);

    const dismissTeaser = useCallback(() => {
        setTeaser(false);
        writeFlag("localStorage", TEASER_KEY);
    }, []);

    const closePanel = useCallback((restoreFocus = true) => {
        setPanel(false);
        // yuklanish kutilayotgan bo'lsa — bekor (chat keyin kutilmaganda ochilib qolmasin)
        if (pollRef.current) {
            window.clearInterval(pollRef.current);
            pollRef.current = 0;
        }
        setStatus((v) => (v === "loading" ? "idle" : v));
        if (restoreFocus) launcherRef.current?.focus();
    }, []);

    // Panel: Escape, tashqariga bosish; ochilganda birinchi amalga fokus
    useEffect(() => {
        if (!panel) return undefined;
        panelRef.current?.querySelector("[data-action]")?.focus();
        const onKey = (e) => {
            if (e.key === "Escape") closePanel();
        };
        const onDown = (e) => {
            if (!panelRef.current?.contains(e.target) && !launcherRef.current?.contains(e.target)) closePanel(false);
        };
        document.addEventListener("keydown", onKey);
        document.addEventListener("pointerdown", onDown);
        return () => {
            document.removeEventListener("keydown", onKey);
            document.removeEventListener("pointerdown", onDown);
        };
    }, [panel, closePanel]);

    // Panel ochiq turganda Pavior tayyorligini kuzatish («Ulanmoqda…» → oddiy izoh)
    useEffect(() => {
        if (!panel || ready) return undefined;
        loadPavior();
        const id = window.setInterval(() => {
            if (chatFrameExists()) setReady(true);
        }, 400);
        return () => window.clearInterval(id);
    }, [panel, ready]);

    const enterFallback = useCallback(() => {
        stopPoll();
        writeFlag("sessionStorage", FALLBACK_KEY);
        setChat(false);
        setBar(null);
        setPanel(false);
        setFallback(true);
    }, []);

    /** Ochiq chat oynasini kuzatish: «Ortga/✕» paneli joyi; oyna boshqa yo'l bilan yopilsa — holatni qaytarish. */
    const watchChat = useCallback(() => {
        stopPoll();
        pollRef.current = window.setInterval(() => {
            if (!chatVisible()) {
                stopPoll();
                setChat(false);
                setBar(null);
                return;
            }
            setBar((prev) => {
                const next = barPosition();
                return sameBar(prev, next) ? prev : next;
            });
        }, 250);
    }, []);

    /**
     * «Operator bilan chat»: Pavior tayyor bo'lmasa — yuklaydi va panel ochiq holda kutadi («yuklanmoqda»);
     * oyna ko'ringach panel yopilib, chat rejimiga o'tadi.
     */
    const openChat = useCallback(() => {
        stopPoll();
        loadPavior();
        setStatus("loading");
        const clicked = Date.now();
        let lastSent = 0;
        pollRef.current = window.setInterval(() => {
            const now = Date.now();
            const exists = chatFrameExists();
            if (exists) setReady(true);
            if (chatVisible()) {
                setStatus("idle");
                setPanel(false);
                setChat(true);
                watchChat();
                return;
            }
            // Buyruq oyna yaratilgach yuboriladi va javob bo'lmasa takrorlanadi
            if (exists && now - lastSent > RESEND_EVERY && pavior("open")) lastSent = now;
            // Kutish skript yuklana boshlagandan hisoblanadi, lekin bosilgandan kamida CLICK_GRACE beriladi
            const deadline = Math.max((window.__chatLoadStarted ?? clicked) + LOAD_TIMEOUT, clicked + CLICK_GRACE);
            if (now <= deadline) return;
            stopPoll();
            if (exists) enterFallback();
            else setStatus("error");
        }, 250);
    }, [enterFallback, watchChat]);

    const closeChat = useCallback(() => {
        stopPoll();
        pavior("close");
        setChat(false);
        setBar(null);
    }, []);

    // «Ortga»: chatni yopib, bog'lanish markaziga qaytish
    const backToHub = useCallback(() => {
        closeChat();
        setPanel(true);
    }, [closeChat]);

    const onLauncher = () => {
        dismissTeaser();
        if (chat) closeChat();
        else if (panel) closePanel(false);
        else setPanel(true);
    };

    if (fallback) return null;

    const active = panel || chat;
    const label = chat ? t("Chat.closeChat") : panel ? t("Chat.close") : t("Chat.open");

    return createPortal(
        <div className={styles.root}>
            {teaser && !active && (
                <div className={styles.teaser} role="status">
                    <button type="button" className={styles.teaserBody} onClick={() => {
                        dismissTeaser();
                        setPanel(true);
                    }}>
                        <span className={styles.teaserMark} aria-hidden="true"><ChatGlyph/></span>
                        {typing
                            ? <span className={styles.typing} aria-hidden="true"><span/><span/><span/></span>
                            : <span className={styles.teaserText}>{t("Chat.teaser")}</span>}
                    </button>
                    <button type="button" className={styles.teaserClose} onClick={dismissTeaser}
                            aria-label={t("Chat.close")}>
                        <IconClose size={12}/>
                    </button>
                </div>
            )}

            {mounted && (
                <div ref={panelRef} id="chat-hub" className={styles.panel} role="dialog" aria-labelledby="chat-hub-title"
                     data-closing={closing || undefined}>
                    <span className={styles.panelGlow} aria-hidden="true"/>
                    <header className={styles.head}>
                        <span className={styles.avatar}>
                            <ChatGlyph/>
                            <span className={styles.avatarDot} data-open={open || undefined} aria-hidden="true"/>
                        </span>
                        <div className={styles.headText}>
                            <p className={styles.eyebrow}>{t("Title")}</p>
                            <h2 id="chat-hub-title" className={styles.title}>{t("Chat.greeting")}</h2>
                        </div>
                        <button type="button" className={styles.close} onClick={() => closePanel()}
                                aria-label={t("Chat.close")}>
                            <IconClose size={16}/>
                        </button>
                    </header>
                    <p className={styles.lead}>{t("Chat.lead")}</p>
                    <p className={styles.status} data-open={open || undefined}>
                        <span className={styles.statusDot} aria-hidden="true"/>
                        {open ? t("Footer.openNow") : t("Footer.closedNow")}
                        <span className={styles.statusHours}>· {t("StartFooter.workTime")}, 8:00 – 17:00</span>
                    </p>
                    <ul className={styles.actions}>
                        <li style={{"--i": 0}}>
                            <button type="button" className={styles.action} data-primary="" data-action=""
                                    data-status={status} onClick={status === "loading" ? undefined : openChat}
                                    aria-busy={status === "loading" || undefined}>
                                <span className={styles.actionIcon}>
                                    {status === "loading" ? <span className={styles.spinner} aria-hidden="true"/> : <IconChat/>}
                                </span>
                                <span className={styles.actionText}>
                                    <strong>{t("Chat.operator")}</strong>
                                    <span>
                                        {status === "loading" ? t("Chat.loading")
                                            : status === "error" ? t("Chat.retry")
                                                : ready ? t("Chat.operatorHint") : t("Chat.connecting")}
                                    </span>
                                </span>
                                <span className={styles.actionGo} aria-hidden="true"><IconArrowRight size={14}/></span>
                            </button>
                            {status === "error" && <p className={styles.actionError} role="alert">{t("Chat.error")}</p>}
                            <span className={styles.srOnly} aria-live="polite">
                                {status === "loading" ? t("Chat.loading") : ""}
                            </span>
                        </li>
                        {TELEGRAM && (
                            <li style={{"--i": 1}}>
                                <a href={TELEGRAM.href} className={styles.action} data-action="" data-kind="telegram"
                                   target="_blank" rel="noopener noreferrer">
                                    <span className={styles.actionIcon}><IconTelegram/></span>
                                    <span className={styles.actionText}>
                                        <strong>Telegram</strong>
                                        <span>@{TELEGRAM.href.split("/").pop()}</span>
                                    </span>
                                    <span className={styles.actionGo} aria-hidden="true"><IconArrowRight size={14}/></span>
                                </a>
                            </li>
                        )}
                        <li style={{"--i": 2}}>
                            <a href={`tel:${PHONE.tel}`} className={styles.action} data-action="">
                                <span className={styles.actionIcon}><IconPhone/></span>
                                <span className={styles.actionText}>
                                    <strong>{t("Footer.call")}</strong>
                                    <span className={styles.numeric}>{PHONE.text}</span>
                                </span>
                                <span className={styles.actionGo} aria-hidden="true"><IconArrowRight size={14}/></span>
                            </a>
                        </li>
                        <li style={{"--i": 3}}>
                            <a href={`mailto:${EMAIL}`} className={styles.action} data-action="">
                                <span className={styles.actionIcon}><IconMail size={20}/></span>
                                <span className={styles.actionText}>
                                    <strong>{t("Footer.write")}</strong>
                                    <span>{EMAIL}</span>
                                </span>
                                <span className={styles.actionGo} aria-hidden="true"><IconArrowRight size={14}/></span>
                            </a>
                        </li>
                    </ul>
                </div>
            )}

            {chat && bar && (
                <div className={styles.chatBar} data-full={bar.full || undefined}
                     style={bar.full ? undefined : {right: bar.right, bottom: bar.bottom, width: bar.width}}>
                    <button type="button" className={styles.chatBarBtn} onClick={backToHub}>
                        <IconArrowLeft size={16}/> {t("Chat.back")}
                    </button>
                    <span className={styles.chatBarTitle}><ChatGlyph/> {t("Chat.operator")}</span>
                    <button type="button" className={styles.chatBarClose} onClick={() => {
                        closeChat();
                        launcherRef.current?.focus();
                    }} aria-label={t("Chat.closeChat")}>
                        <IconClose size={16}/>
                    </button>
                </div>
            )}

            <button ref={launcherRef} type="button" className={styles.launcher} onClick={onLauncher}
                    onPointerEnter={loadPavior} onFocus={loadPavior} onTouchStart={loadPavior}
                    data-active={active || undefined} data-loading={status === "loading" || undefined} aria-label={label} title={label}
                    aria-expanded={panel} aria-controls={panel ? "chat-hub" : undefined}>
                <span className={styles.ring} aria-hidden="true"/>
                <span className={styles.glow} aria-hidden="true"/>
                <span className={styles.coin} aria-hidden="true">
                    <span className={styles.face}><ChatGlyph/></span>
                    <span className={styles.faceBack}><IconClose size={22}/></span>
                </span>
            </button>
        </div>,
        document.body
    );
}
