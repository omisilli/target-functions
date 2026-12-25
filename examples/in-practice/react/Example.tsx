"use client";

import { type ReactNode, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ReactLenis, useLenis } from "lenis/react";
import { initAnchor, setAnchorScroller } from "@plusguard/anchor";
import { initLoadingProgress, startLoading } from "@plusguard/loading-progress";
import { initScrollbar } from "@plusguard/scrollbar";
import { initSidebar } from "@plusguard/sidebar";
import { initTargetFunctions } from "@plusguard/target-functions";
import "lenis/dist/lenis.css";
import "@plusguard/target-functions/index.css";
import "@plusguard/sidebar/index.css";
import "@plusguard/anchor/index.css";
import "@plusguard/skeleton/index.css";
import "@plusguard/loading-progress/index.css";
import "@plusguard/image/index.css";
import "@plusguard/scrollbar/index.css";
import "../example.css";
// Demo only: the box at the top left. On a site, leave both out.
import { DemoWait, readWait } from "./DemoWait";
import "../demo.css";

/*
 * target-functions, in practice: the same page as examples/react, the way we
 * would build it on a site — with our other packages doing their part.
 *
 *   sidebar            the menu and the search: the panels themselves
 *   anchor             the tabs' address, the question that stays put
 *   skeleton           what stands in for content still on its way
 *   loading-progress   the line along the top until all of it is there
 *   image              the box every picture and icon sits in
 *   scrollbar, Lenis   Plus Scroll: the page's scroll and its bar — what we
 *                      recommend; the page works the same without them
 *
 * On the skeleton every site of ours has: .pg-body > .pg-bodyUp +
 * .pg-bodyDown.
 *
 * Next (App Router). Mount once, high in the tree — the root layout:
 *
 *   <body>
 *       <LoadingLine />
 *       <PlusGuard />
 *       <SmoothScroll />
 *       <PageBar />
 *       <div className="pg-body">…</div>
 *   </body>
 *
 * They listen on the page, so buttons and targets rendered later — a route
 * change, a list that arrives — work too. On Next, loading-progress wants to
 * hear of a route change as well: doneLoading(), in its README.
 *
 * JSX writes only the starting state (data-pg-target-active="false") and
 * must not change it afterwards: from then on targetFunctions owns it. A
 * re-render that writes a different value wins, and the state is lost.
 */
export function PlusGuard() {
    useEffect(() => {
        // sidebar before targetFunctions: a panel is on its side by the time
        // one opens.
        const stops = [initLoadingProgress(), initSidebar(), initTargetFunctions(), initAnchor(), initScrollbar()];
        return () => stops.reverse().forEach((stop) => stop());
    }, []);
    return null;
}

/* Written "loading": it runs from the first paint, and fills once the page has
   loaded and nothing on it is aria-busy any more. */
export function LoadingLine() {
    return <div data-pg-loading-progress="" data-pg-loading-progress-state="loading" suppressHydrationWarning />;
}

/* Plus Scroll, recommended: Lenis and our own bar. Either works without the
   other. autoToggle stops Lenis while the menu or the search locks the page;
   anchor hands it the glides. */
export function SmoothScroll() {
    return (
        <ReactLenis root options={{ autoToggle: true }}>
            <LenisHands />
        </ReactLenis>
    );
}

/* Left out, the browser's own bar shows. */
export function PageBar() {
    return (
        <div data-pg-scrollbar="">
            <div data-pg-scrollbar-grip="">
                <div data-pg-scrollbar-thumb="" />
            </div>
        </div>
    );
}

function LenisHands() {
    const lenis = useLenis();
    useEffect(() => {
        if (!lenis) return;
        setAnchorScroller((top, ms, easing) =>
            lenis.scrollTo(top, ms ? { duration: ms / 1000, easing } : { immediate: true }),
        );
        // The bar taken hold of: a glide still running stops there.
        const onPress = (e: PointerEvent) => {
            if ((e.target as Element).closest('[data-pg-scrollbar=""]')) lenis.scrollTo(lenis.scroll, { immediate: true });
        };
        addEventListener("pointerdown", onPress, true);
        return () => {
            removeEventListener("pointerdown", onPress, true);
            setAnchorScroller(null);
        };
    }, [lenis]);
    return null;
}

/* The server, played by a timer: on a site, a fetch — or, on Next, a server
   component in a <Suspense>, with the same skeleton as its fallback. It takes
   as long as the box at the top left says. */
const later = () => new Promise<void>((done) => setTimeout(done, readWait()));

/*
 * 1 · The bar at the top, a drawer with its backdrop, and a search that
 * drops from the top. The drawer and the backdrop share the name "menu":
 * one command reaches both. sidebar brings them in and out; its floors: up
 * stays, main scrolls. Both lock the page while open — Lenis too — and
 * data-lenis-prevent leaves the panel its own scroll.
 */
export function Bar() {
    return (
        <header className="bar">
            <button type="button" className="btn" data-pg-target-functions="toggle-menu" aria-controls="menu">
                ☰ Menu
            </button>
            <span className="brand">targetFunctions</span>
            <button type="button" className="btn" data-pg-target-functions="toggle-search" aria-controls="search">
                Search
            </button>
        </header>
    );
}

export function Drawer() {
    return (
        <>
            <aside
                id="menu"
                className="drawer"
                data-pg-target="menu"
                data-pg-target-active="false"
                data-pg-target-scroll-lock="true"
                data-pg-sidebar=""
                data-lenis-prevent=""
                role="dialog"
                aria-label="Menu"
            >
                <header data-pg-sidebar-up="">
                    <span className="brand">Menu</span>
                    <button type="button" className="btn" data-pg-target-functions="close-menu">
                        Close
                    </button>
                </header>
                <nav data-pg-sidebar-main="">
                    {["Home", "Collections", "About", "Contact"].map((l) => (
                        <a key={l} href="#">
                            {l}
                        </a>
                    ))}
                </nav>
            </aside>
            <div
                className="backdrop"
                data-pg-target="menu"
                data-pg-target-active="false"
                data-pg-target-functions="close-menu"
                data-pg-sidebar-backdrop=""
            />
        </>
    );
}

export function Search() {
    return (
        <aside
            id="search"
            className="search"
            data-pg-target="search"
            data-pg-target-active="false"
            data-pg-target-scroll-lock="true"
            data-pg-sidebar=""
            data-lenis-prevent=""
            role="dialog"
            aria-label="Search"
        >
            <div data-pg-sidebar-main="">
                <input type="search" placeholder="Search…" aria-label="Search" />
                <button type="button" className="btn" data-pg-target-functions="close-search">
                    Cancel
                </button>
            </div>
        </aside>
    );
}

/* A row of the command lists: the command, what it does, and a button that
   runs it. */
export type Command = { run: string; text: string };

export function Commands({ items, className = "demo" }: { items: Command[]; className?: string }) {
    return (
        <ul className={className}>
            {items.map(({ run, text }) => (
                <li key={run}>
                    <div>
                        <code>{run}</code>
                        <p>{text}</p>
                    </div>
                    <button type="button" className="btn" data-pg-target-functions={run}>
                        Run
                    </button>
                </li>
            ))}
        </ul>
    );
}

/* 2 · Every command: one or several, left to right, and the conditional ones. */
export const COMMANDS: Command[] = [
    { run: "toggle-menu", text: "Opens the drawer, or closes it if open." },
    { run: "toggle-search", text: "Drops the search bar from the top." },
    { run: "open-menu if-opened-search-close-search", text: "Opens the menu and closes search, if search was open." },
    { run: "close-menu open-search", text: "Two commands, left to right." },
    { run: "if-closed-menu-open-search", text: "Opens search — but only while the menu is closed." },
];

/*
 * The list comes after the page. Until then, skeleton's grey rows; aria-busy
 * tells screen readers, and holds the line at the top. Its buttons work the
 * moment they are here: targetFunctions listens on the page.
 */
export function LaterCommands({ items }: { items: Command[] }) {
    const [here, setHere] = useState(false);
    useEffect(() => {
        let gone = false;
        later().then(() => gone || setHere(true));
        return () => {
            gone = true;
        };
    }, []);
    if (here) return <Commands items={items} className="demo fetched" />;
    return (
        <ul className="demo fetched" aria-busy="true" aria-label="Commands">
            {items.map(({ run }) => (
                <li key={run} className="wait">
                    <div>
                        <div className="wait-run" data-pg-skeleton="text" />
                        <p className="wait-text" data-pg-skeleton="text" />
                    </div>
                    <div className="wait-btn" data-pg-skeleton="" />
                </li>
            ))}
        </ul>
    );
}

/*
 * 3 · Several names, no scroll lock. Each answer is its own (faq1, faq2)
 * and both are "answers", so one command reaches them all. They lock
 * nothing: Escape and the focus moves are kept for dialog-like targets.
 */
export function Answers() {
    return (
        <div className="faq">
            <button type="button" className="btn faq-q" data-pg-target-functions="toggle-faq1" aria-controls="faq1">
                What is a target?
            </button>
            <div className="faq-a" id="faq1" data-pg-target="faq1 answers" data-pg-target-active="false">
                Any element with <code>data-pg-target</code>. Commands open, close and toggle it by name.
            </div>
            <button type="button" className="btn faq-q" data-pg-target-functions="toggle-faq2" aria-controls="faq2">
                Can two targets share a name?
            </button>
            <div className="faq-a" id="faq2" data-pg-target="faq2 answers" data-pg-target-active="false">
                Yes — the drawer and its backdrop are both <code>menu</code>. A command reaches every target with that
                name.
            </div>
            <button type="button" className="btn" data-pg-target-functions="open-answers">
                Open all
            </button>
            <button type="button" className="btn" data-pg-target-functions="close-answers">
                Close all
            </button>
        </div>
    );
}

/*
 * 4 · An accordion: each question closes every answer but its own, then
 * flips its own — "close-faq-except-s1 toggle-s1". On a phone, any number
 * stay open: the CSS leaves the close out there.
 *
 *   .single { --pg-target-skip: close-faq; }
 *   @media (width >= 48rem) {
 *       .single { --pg-target-skip: none; }
 *   }
 *
 * The opening is CSS, nothing measured: the body is a one-row grid that
 * grows from 0fr to 1fr; the inner div is what the browser sizes.
 *
 *   .acc-body { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.5s ease; }
 *   .acc-body > div { overflow: hidden; }
 *   .acc-body[data-pg-target-active="true"] { grid-template-rows: 1fr; }
 *
 * The switch above it is a target too, "staymode": open, the question
 * pressed stays; closed, the page's CSS turns the stay off —
 *
 *   body:has(.switch[data-pg-target="staymode"][data-pg-target-active="false"]) .acc.single {
 *       --pg-anchor-stay: none;
 *   }
 */
export type Question = { id: string; q: string; a: ReactNode; className?: string };

function Item({ group, id, q, a, className, controls = true }: Question & { group: string; controls?: boolean }) {
    return (
        <div className={className}>
            <button
                type="button"
                className="btn acc-head"
                data-pg-target-functions={`close-${group}-except-${id} toggle-${id}`}
                aria-controls={controls ? id : undefined}
            >
                {q}
            </button>
            <div className="acc-body" id={controls ? id : undefined} data-pg-target={`${id} ${group}`} data-pg-target-active="false">
                <div>
                    <p>{a}</p>
                </div>
            </div>
        </div>
    );
}

export const QUESTIONS: Question[] = [
    {
        id: "s1",
        q: "What is a target?",
        a: (
            <>
                Any element with <code>data-pg-target</code>. Commands open, close and toggle it by name; its state is
                written in <code>data-pg-target-active</code>, and your CSS decides what open and closed look like — a
                drawer sliding in, a search dropping from the top, or an answer like this one, growing from nothing to
                its full height.
            </>
        ),
    },
    {
        id: "s2",
        q: "Can two targets share a name?",
        a: (
            <>
                Yes — every one of them is reached. The drawer and its backdrop are both <code>menu</code>, so one
                command opens both; these answers are all <code>faq</code> too, besides their own names, so one command
                can close them all. A target may carry as many names as it needs, space separated.
            </>
        ),
    },
    {
        id: "s3",
        q: "What does except do?",
        a: (
            <>
                It leaves names out of a command: <code>close-faq-except-s3</code> closes every answer but this one,
                and the <code>toggle-s3</code> after it opens or closes this one. Any command may end in it — open,
                close, toggle, or a conditional — with one name or several.
            </>
        ),
    },
    {
        id: "s4",
        q: "Why open more than one on a phone?",
        a: (
            <>
                On a narrow screen a closing answer above moves the one you tapped. Here{" "}
                <code>--pg-target-skip: close-faq</code>, in a media query, leaves the close out on a phone, so the
                answers stay as they are and any number can be open — while on a computer it is still one at a time.
            </>
        ),
    },
];

export function StaySwitch() {
    return (
        <div className="switch" data-pg-target="staymode" data-pg-target-active="true">
            The question pressed
            <button type="button" className="btn on" data-pg-target-functions="open-staymode">
                stays
            </button>
            <button type="button" className="btn off" data-pg-target-functions="close-staymode">
                rides up
            </button>
        </div>
    );
}

export function Accordion({ questions = QUESTIONS }: { questions?: Question[] }) {
    return (
        <div className="acc single" data-pg-anchor-stay="">
            {questions.map((item) => (
                <Item key={item.id} group="faq" {...item} />
            ))}
        </div>
    );
}

/*
 * 5 · Two columns on a computer, one on a phone. The left column holds
 * every question; the right one, the even ones again. CSS shows the halves
 * on a computer and the whole left column on a phone. The copies share
 * their names, so they open and close together. The copies carry no id or
 * aria-controls: an id is the page's once.
 *
 *   .cols { display: grid; gap: 0.5rem 1rem; align-items: start; }
 *   .cols .right { display: none; }
 *   @media (width >= 48rem) {
 *       .cols { grid-template-columns: 1fr 1fr; }
 *       .cols .left > .even { display: none; }
 *       .cols .right { display: grid; }
 *   }
 */
export const PAIRS: Question[] = [
    { id: "c1", q: "Is it one script?", a: "One file, no dependencies, with a small stylesheet for the scroll lock.", className: "odd" },
    { id: "c2", q: "Does it work with React?", a: "Yes — call it once in an effect; it returns its own cleanup.", className: "even" },
    {
        id: "c3",
        q: "Where does the state live?",
        a: (
            <>
                In <code>data-pg-target-active</code>, on the target itself.
            </>
        ),
        className: "odd",
    },
    {
        id: "c4",
        q: "Can a command wait for a condition?",
        a: (
            <>
                <code>if-opened-A-close-B</code> runs only while an A is open.
            </>
        ),
        className: "even",
    },
];

export function Columns({ questions = PAIRS }: { questions?: Question[] }) {
    return (
        <div className="cols" data-pg-anchor-stay="">
            <div className="acc left">
                {questions.map((item) => (
                    <Item key={item.id} group="cols" {...item} />
                ))}
            </div>
            {/* The even ones again — hidden on a phone, so not read out twice. */}
            <div className="acc right">
                {questions
                    .filter((item) => item.className === "even")
                    .map((item) => (
                        <Item key={item.id} group="cols" {...item} className={undefined} controls={false} />
                    ))}
            </div>
        </div>
    );
}

/*
 * 6 · Tabs: one panel at a time — close-tab-except-t2 open-t2. Open, not
 * toggle: a tab pressed twice stays open. The first panel is written open,
 * so an address without a # shows it; with #procedures that panel opens
 * instead, through its tab's own commands, and the page goes to it.
 *
 * Each tab is a link with anchor on it: the address follows the tab. The
 * second and third panels are fetched the first time they open.
 */
export type Tab = { id: string; name: string; title: string; text: ReactNode; later?: boolean };

export const TABS: Tab[] = [
    {
        id: "policies",
        name: "t1",
        title: "Policies",
        text: (
            <>
                <p>
                    The first tab — open in the markup, so it is what an address without a <code>#</code> shows.
                </p>
                <p>
                    Its panel&apos;s id is <code>policies</code>: <code>#policies</code> in the address opens it again,
                    wherever the reader left off.
                </p>
            </>
        ),
    },
    {
        id: "procedures",
        name: "t2",
        title: "Procedures",
        later: true,
        text: (
            <p>
                The second tab. Reached by <code>#procedures</code> — try the link below, or open the page with it in a
                new tab.
            </p>
        ),
    },
    {
        id: "notices",
        name: "t3",
        title: "Notices",
        later: true,
        text: (
            <p>
                The third tab, <code>#notices</code>.
            </p>
        ),
    },
];

/* What is in a panel, fetched the first time its panel opens — by a press, a
   link or the address: watching the panel's state covers all three. */
function Later({ children }: { children: ReactNode }) {
    const box = useRef<HTMLDivElement>(null);
    const [state, setState] = useState<"closed" | "coming" | "here">("closed");
    useEffect(() => {
        const panel = box.current?.closest("[data-pg-target]");
        if (!panel) return;
        let gone = false;
        let done: (() => void) | undefined;
        const look = () => {
            if (done || panel.getAttribute("data-pg-target-active") !== "true") return;
            opened.disconnect();
            done = startLoading();
            setState("coming");
            later().then(() => {
                if (gone) return;
                setState("here");
                done?.();
            });
        };
        const opened = new MutationObserver(look);
        opened.observe(panel, { attributeFilter: ["data-pg-target-active"] });
        look();
        return () => {
            gone = true;
            opened.disconnect();
            done?.();
        };
    }, []);
    return (
        <div ref={box} aria-busy={state === "coming"}>
            {state === "here" ? children : <p data-pg-skeleton="text" />}
        </div>
    );
}

export function Tabs({ tabs = TABS }: { tabs?: Tab[] }) {
    return (
        <>
            <div className="tabs" data-pg-anchor-hash="replace">
                <div className="tab-list" data-pg-anchor-strip="">
                    {tabs.map(({ id, name, title }) => (
                        <a
                            key={id}
                            href={`#${id}`}
                            className="tab"
                            data-pg-anchor=""
                            data-pg-target-functions={`close-tab-except-${name} open-${name}`}
                            aria-controls={id}
                        >
                            {title}
                        </a>
                    ))}
                </div>
                {tabs.map(({ id, name, text, later }, i) => (
                    <div key={id} className="tab-panel" id={id} data-pg-target={`${name} tab`} data-pg-target-active={i === 0 ? "true" : "false"}>
                        {later ? <Later>{text}</Later> : text}
                    </div>
                ))}
            </div>
            <div className="links">
                <a className="btn" href="#procedures">
                    Link to #procedures
                </a>
                <a className="btn" href="#notices">
                    Link to #notices
                </a>
                <a className="btn" href="#notices" target="_blank" rel="noopener">
                    This page with #notices, in a new tab
                </a>
            </div>
        </>
    );
}

/*
 * 7 · A site's footer: five open columns on a computer, an accordion below
 * 64rem — one at a time. The CSS:
 *
 *   .sf-body { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.5s ease; }
 *   .sf-body > div { overflow: hidden; }
 *   .sf-body[data-pg-target-active="true"] { grid-template-rows: 1fr; }
 *   .sf-head[aria-expanded="true"] .pg-imageGroup { rotate: 90deg; }
 *   @media (width >= 64rem) {
 *       .sf-head { pointer-events: none; }   titles, not buttons
 *       .sf-head .pg-imageGroup { display: none; }
 *       .sf-body { grid-template-rows: 1fr; transition: none; }
 *   }
 */
export type FootColumn = { id: string; title: string; links: string[] };

export const FOOT: FootColumn[] = [
    { id: "f1", title: "Corporate", links: ["About us", "Mission", "Vision", "Contact"] },
    { id: "f2", title: "Products", links: ["All products", "White goods", "Built-in", "Kitchenware"] },
    {
        id: "f3",
        title: "Orders",
        links: ["Delivery terms", "Sales agreement", "Prepayment", "Payment options", "Packing and shipping", "Returns"],
    },
    { id: "f4", title: "FAQ", links: ["General", "Orders", "Shipping", "Payment"] },
    { id: "f5", title: "Contact", links: ["Head office", "Factory", "Purchasing", "Human resources"] },
];

export function SiteFooter({ columns = FOOT }: { columns?: FootColumn[] }) {
    return (
        <footer className="site-foot">
            <div className="sf-cols" data-pg-anchor-stay="">
                {columns.map(({ id, title, links }) => (
                    <div key={id}>
                        <h3>
                            <button
                                type="button"
                                className="sf-head"
                                data-pg-target-functions={`close-foot-except-${id} toggle-${id}`}
                                aria-controls={id}
                            >
                                {title}
                                <span className="pg-imageGroup">
                                    <svg viewBox="0 0 16 16" aria-hidden="true">
                                        <path
                                            d="M6 3l5 5-5 5"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                    </svg>
                                </span>
                            </button>
                        </h3>
                        <div className="sf-body" id={id} data-pg-target={`${id} foot`} data-pg-target-active="false">
                            <div>
                                <ul>
                                    {links.map((l) => (
                                        <li key={l}>
                                            <a href="#">{l}</a>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </footer>
    );
}

/* 8 · Except, beyond accordions: three chips, each its own name and all of
   them "chip". Any command may leave some out. */
export const CHIP_COMMANDS: Command[] = [
    { run: "toggle-chip", text: "Flip all three." },
    { run: "toggle-chip-except-a", text: "Flip B and C; A is left as it is." },
    { run: "open-chip-except-b-c", text: "Open A only." },
    { run: "close-chip", text: "Close them all." },
];

export function Chips() {
    return (
        <>
            <div className="chips">
                {["a", "b", "c"].map((n) => (
                    <span key={n} className="chip" data-pg-target={`${n} chip`} data-pg-target-active="false">
                        {n.toUpperCase()}
                    </span>
                ))}
            </div>
            <Commands items={CHIP_COMMANDS} />
        </>
    );
}

/* The example page, as the static one: the same sections, in the same
   order, the footer at the bottom and the layers after it. */
export default function InPractice() {
    // A site has both on: the switches are the example's.
    const [lenis, setLenis] = useState(true);
    const [bar, setBar] = useState(true);
    return (
        <>
            {/* Demo only: how long the made-up server takes. */}
            <DemoWait />
            <LoadingLine />
            <PlusGuard />
            {lenis && <SmoothScroll />}
            {bar && <PageBar />}
            {/* The skeleton. What is fixed over the page stands outside it. */}
            <div className="pg-body">
                <div className="pg-bodyUp">
                    <Bar />
                    <main>
                        <h1>Open, close and toggle by name.</h1>
                        <p className="lead">
                            Every button on this page is plain HTML. The behaviour lives in one attribute:{" "}
                            <code>data-pg-target-functions</code>.
                        </p>
                        <p className="lead small">
                            The same page as the example, with our other packages at work: sidebar, anchor, skeleton,
                            loading-progress, image and scrollbar.
                        </p>
                        <div className="switches">
                            <SchemeSwitch />
                            <Switch label="Smooth scroll" on="Lenis" off="Without" value={lenis} set={setLenis} />
                            <Switch label="Scrollbar" on="Our scrollbar" off="Browser's" value={bar} set={setBar} />
                        </div>

                        <h2>Try the commands</h2>
                        <LaterCommands items={COMMANDS} />

                        <h2>Several names, no scroll lock</h2>
                        <p className="lead small">
                            A target may carry more than one name. These two answers are each their own <code>faq1</code> /{" "}
                            <code>faq2</code>, and both are also <code>answers</code> — so one command closes them all.
                        </p>
                        <Answers />

                        <h2>An accordion — one at a time, any number on a phone</h2>
                        <p className="lead small">
                            Each question: <code>close-faq-except-s1 toggle-s1</code>. On a phone,{" "}
                            <code>--pg-target-skip: close-faq</code> leaves the close out, so any number stay open.{" "}
                            <code>data-pg-anchor-stay</code> keeps the question you pressed where it is.
                        </p>
                        <StaySwitch />
                        <Accordion />

                        <h2>Two columns on a computer, one on a phone</h2>
                        <p className="lead small">
                            The copies share their names, so they open and close together. One at a time, in their own group:{" "}
                            <code>close-cols-except-c1 toggle-c1</code>.
                        </p>
                        <Columns />

                        <h2>Tabs — and an address that opens one</h2>
                        <p className="lead small">
                            Each tab: <code>close-tab-except-t2 open-t2</code>. <code>#procedures</code> in the address opens
                            that panel, through its own tab&apos;s commands.
                        </p>
                        <Tabs />
                        <p className="lead small">
                            Here each tab is a link with <code>data-pg-anchor</code> on it (the anchor package), so the address
                            follows the tab and can be shared. The second and third are fetched the first time they open:
                            skeleton keeps their place, and the line at the top runs until they are in.
                        </p>

                        <h2>A footer — open on a computer, an accordion on a phone</h2>
                        <p className="lead small">
                            At the bottom of this page. Below 64rem the columns stack into an accordion, one at a time —{" "}
                            <code>close-foot-except-f1 toggle-f1</code>.
                        </p>

                        <h2>Except — not only for accordions</h2>
                        <p className="lead small">
                            Three chips, each its own name and all of them <code>chip</code>. Any command may leave some out.
                        </p>
                        <Chips />

                        <h2>Things to notice</h2>
                        <ul className="tips">
                            <li>
                                <kbd>Esc</kbd> closes whatever was opened last.
                            </li>
                            <li>Focus moves into the drawer, and back to your button when it closes.</li>
                            <li>While anything is open, the page behind it does not scroll.</li>
                            <li>
                                The two top-bar buttons light up while their target is open (<code>aria-expanded</code>).
                            </li>
                        </ul>

                        <div className="filler">Scroll space — try scrolling with the menu open.</div>
                    </main>
                </div>
                <div className="pg-bodyDown">
                    <SiteFooter />
                </div>
            </div>
            <Drawer />
            <Search />
        </>
    );
}

/* ---------- The example's own: its switches ---------- */

type SwitchProps = { label: string; on: string; off: string; value: boolean; set: (value: boolean) => void };

function Switch({ label, on, off, value, set }: SwitchProps) {
    return (
        <div className="scheme" role="group" aria-label={label}>
            <button type="button" aria-pressed={value} onClick={() => set(true)}>
                {on}
            </button>
            <button type="button" aria-pressed={!value} onClick={() => set(false)}>
                {off}
            </button>
        </div>
    );
}

/* ---------- The example's own: the colour scheme, one for every example ---- */

function useScheme() {
    const value = useSyncExternalStore(
        listen,
        () => localStorage.getItem("pg-example-scheme") || "system",
        () => "system",
    );
    const set = (next: string) => {
        localStorage.setItem("pg-example-scheme", next);
        dispatchEvent(new Event("pg-example:kept"));
    };
    return [value, set] as const;
}
function listen(changed: () => void) {
    addEventListener("storage", changed);
    addEventListener("pg-example:kept", changed);
    return () => {
        removeEventListener("storage", changed);
        removeEventListener("pg-example:kept", changed);
    };
}

function SchemeSwitch() {
    const [choice, setChoice] = useScheme();
    // Before the paint, not after it: no flash of the other one.
    useLayoutEffect(() => {
        const system = matchMedia("(prefers-color-scheme: dark)");
        const apply = () => {
            const dark = choice === "dark" || (choice === "system" && system.matches);
            document.documentElement.dataset.scheme = dark ? "dark" : "light";
        };
        apply();
        system.addEventListener("change", apply);
        return () => system.removeEventListener("change", apply);
    }, [choice]);
    return (
        <div className="scheme" role="group" aria-label="Colour scheme">
            {["system", "light", "dark"].map((c) => (
                <button key={c} type="button" aria-pressed={c === choice} onClick={() => setChoice(c)}>
                    {c[0].toUpperCase() + c.slice(1)}
                </button>
            ))}
        </div>
    );
}
