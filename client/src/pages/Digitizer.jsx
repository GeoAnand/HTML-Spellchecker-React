import React, { useRef, useState, useCallback } from "react";
import * as pdfjsLib from "pdfjs-dist";

import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";

import "../styles/digitizer.css";
import { apiUrl, readJson } from "../api.js";

// ============================================================
// PDF.JS WORKER
// ============================================================
// Vite needs an explicit URL to the worker script. This pattern
// bundles the worker correctly for both dev and production builds.

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
).toString();


// The scale the PDF is rendered at. Higher = sharper but slower.
const RENDER_SCALE = 1.4;

// How close (in PDF point units) two text items' baselines need to
// be to be treated as the same visual line, when we flatten the
// page into lines for the spell checker.
const LINE_GROUPING_THRESHOLD = 3;


function escapeHTML(str) {

    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

}


// ============================================================
// GROUP A PAGE'S TEXT ITEMS INTO READING-ORDER LINES
// ============================================================
// Used only to build plain-text "cells" to send to the existing
// /scan endpoint. The actual on-screen alignment shown to the
// user comes from the canvas render + positioned text layer
// below, not from this flattened text.

function groupIntoLines(items) {

    const rows = [];

    items.forEach(item => {

        const y = item.transform[5];

        let row = rows.find(
            r => Math.abs(r.y - y) < LINE_GROUPING_THRESHOLD
        );

        if (!row) {

            row = { y, items: [] };

            rows.push(row);

        }

        row.items.push(item);

    });

    rows.sort((a, b) => b.y - a.y);

    return rows
        .map(row => {

            const ordered = [...row.items].sort(
                (a, b) => a.transform[4] - b.transform[4]
            );

            return ordered
                .map(i => i.str)
                .join(" ")
                .replace(/\s+/g, " ")
                .trim();

        })
        .filter(Boolean);

}


// ============================================================
// BUILD A HIGHLIGHTED VERSION OF A TEXT-LAYER SPAN'S STRING
// ============================================================

function highlightWords(text, mistakeWordSet) {

    if (mistakeWordSet.size === 0) {

        return escapeHTML(text);

    }

    return escapeHTML(text).replace(
        /[A-Za-z]+(?:['\u2019-][A-Za-z]+)*/g,
        (match) => {

            const normalized = match.toLowerCase();

            if (mistakeWordSet.has(normalized)) {

                return `<mark class="digitizer-mistake">${match}</mark>`;

            }

            return match;

        }
    );

}


export default function Digitizer() {

    const [fileName, setFileName] = useState("");

    // "idle" | "rendering" | "ready" | "scanning" | "error"
    const [status, setStatus] = useState("idle");

    const [errorMessage, setErrorMessage] = useState("");

    const [mistakes, setMistakes] = useState([]);

    const viewerRef = useRef(null);

    // Keeps the raw per-page text items + their rendered spans so
    // we can re-run highlighting whenever the mistake list changes,
    // without re-rendering the PDF itself.
    const pagesRef = useRef([]);


    // ========================================================
    // RENDER THE PDF
    // ========================================================

    async function renderPdf(arrayBuffer) {

        const viewer = viewerRef.current;

        viewer.innerHTML = "";

        pagesRef.current = [];

        const pdf = await pdfjsLib.getDocument({
            data: arrayBuffer
        }).promise;

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {

            const page = await pdf.getPage(pageNum);

            const viewport = page.getViewport({
                scale: RENDER_SCALE
            });

            // ------------------------------------------------
            // PAGE WRAPPER ("sheet of paper")
            // ------------------------------------------------

            const pageWrapper = document.createElement("div");

            pageWrapper.className = "digitizer-page-wrapper";

            pageWrapper.style.width = `${viewport.width}px`;

            pageWrapper.style.height = `${viewport.height}px`;


            // ------------------------------------------------
            // CANVAS — pixel-for-pixel render of the real PDF
            // ------------------------------------------------

            const canvas = document.createElement("canvas");

            canvas.width = viewport.width;

            canvas.height = viewport.height;

            const ctx = canvas.getContext("2d");

            await page.render({
                canvasContext: ctx,
                viewport
            }).promise;

            pageWrapper.appendChild(canvas);


            // ------------------------------------------------
            // TEXT LAYER — positioned at the PDF's real coords
            // ------------------------------------------------

            const textContent = await page.getTextContent();

            const textLayer = document.createElement("div");

            textLayer.className = "digitizer-text-layer";

            textLayer.style.width = `${viewport.width}px`;

            textLayer.style.height = `${viewport.height}px`;

            const spanRecords = [];

            textContent.items.forEach(item => {

                if (!item.str || !item.str.trim()) {

                    return;

                }

                const tx = pdfjsLib.Util.transform(
                    viewport.transform,
                    item.transform
                );

                const fontHeight = Math.hypot(tx[2], tx[3]);

                const angle = Math.atan2(tx[1], tx[0]);

                const span = document.createElement("span");

                span.textContent = item.str;

                span.style.left = `${tx[4]}px`;

                span.style.top = `${tx[5] - fontHeight}px`;

                span.style.fontSize = `${fontHeight}px`;

                span.style.transform = `rotate(${angle}rad)`;

                textLayer.appendChild(span);

                spanRecords.push({
                    el: span,
                    str: item.str
                });

            });

            pageWrapper.appendChild(textLayer);

            viewer.appendChild(pageWrapper);

            pagesRef.current.push({
                pageNum,
                items: textContent.items,
                spans: spanRecords
            });

        }

    }


    // ========================================================
    // FILE SELECT
    // ========================================================

    async function handleFileChange(event) {

        const file = event.target.files[0];

        if (!file) {

            return;

        }

        setFileName(file.name);

        setMistakes([]);

        setStatus("rendering");

        setErrorMessage("");

        try {

            const arrayBuffer = await file.arrayBuffer();

            await renderPdf(arrayBuffer);

            setStatus("ready");

        }
        catch (error) {

            console.error("PDF render error:", error);

            setErrorMessage(
                error.message ||
                "This PDF could not be rendered."
            );

            setStatus("error");

        }

    }


    // ========================================================
    // APPLY / CLEAR HIGHLIGHTS ON THE TEXT LAYER
    // ========================================================

    const applyHighlights = useCallback((mistakeList) => {

        const mistakeWordSet = new Set(
            mistakeList.map(m => m.word.toLowerCase())
        );

        pagesRef.current.forEach(page => {

            page.spans.forEach(record => {

                record.el.innerHTML = highlightWords(
                    record.str,
                    mistakeWordSet
                );

            });

        });

    }, []);


    // ========================================================
    // SCAN FOR SPELLING MISTAKES
    // ========================================================

    async function scan() {

        if (pagesRef.current.length === 0) {

            return;

        }

        setStatus("scanning");

        setErrorMessage("");

        try {

            const cells = pagesRef.current.flatMap(page =>
                groupIntoLines(page.items)
            );

            const tableHTML =
                "<table><tbody>" +
                cells
                    .map(
                        line =>
                            `<tr><td>${escapeHTML(line)}</td></tr>`
                    )
                    .join("") +
                "</tbody></table>";

            const response = await fetch(apiUrl("/scan"), {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    html: tableHTML
                })

            });

            const data = await readJson(response);

            if (!response.ok) {

                throw new Error(
                    data.error ||
                    "The server could not complete the scan."
                );

            }

            if (!Array.isArray(data)) {

                throw new Error(
                    "Invalid response received from server."
                );

            }

            setMistakes(data);

            applyHighlights(data);

            setStatus("ready");

        }
        catch (error) {

            console.error("Scan error:", error);

            setErrorMessage(error.message);

            setStatus("error");

        }

    }


    // ========================================================
    // DICTIONARY ACTIONS
    // ========================================================

    async function ignoreWord(word) {

        await fetch(apiUrl("/dictionary/ignore"), {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({ word })

        });

        scan();

    }

    async function addDictionary(word) {

        await fetch(apiUrl("/dictionary/add"), {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({ word })

        });

        scan();

    }


    // ========================================================
    // CLEAR
    // ========================================================

    function clearAll() {

        setFileName("");

        setMistakes([]);

        setStatus("idle");

        setErrorMessage("");

        pagesRef.current = [];

        if (viewerRef.current) {

            viewerRef.current.innerHTML = "";

        }

    }


    const hasDocument = fileName && status !== "idle";


    // ========================================================
    // RENDER
    // ========================================================

    return (
        <>
            <Navbar />

            <main className="checker-page">

                <div className="checker-heading">

                    <span>
                        DIGITIZER
                    </span>

                    <h1>
                        Digitize and check a PDF
                    </h1>

                    <p>
                        Upload a PDF — it's rendered exactly as it
                        appears in Adobe, with spelling mistakes
                        highlighted directly on the real page.
                    </p>

                </div>

                <div className="checker-toolbar">

                    <label className="scan-button digitizer-upload-btn">
                        <span>📄</span>
                        <span>
                            {fileName || "Choose PDF"}
                        </span>
                        <input
                            type="file"
                            accept=".pdf,application/pdf"
                            hidden
                            onChange={handleFileChange}
                        />
                    </label>

                    <button
                        className="scan-button"
                        onClick={scan}
                        disabled={
                            !hasDocument ||
                            status === "rendering" ||
                            status === "scanning"
                        }
                    >
                        {status === "scanning" ? (
                            <>
                                <span className="loading-spinner"></span>
                                <span>Scanning...</span>
                            </>
                        ) : (
                            <>
                                <span>✓</span>
                                <span>Scan for Spelling</span>
                            </>
                        )}
                    </button>

                    <button
                        className="clear-button"
                        onClick={clearAll}
                    >
                        Clear
                    </button>

                </div>

                <div className="digitizer-layout">

                    <div className="digitizer-viewer-shell">

                        {status === "rendering" && (
                            <div className="scan-loading">

                                <div className="big-spinner"></div>

                                <h3>Rendering your PDF</h3>

                                <p>
                                    Drawing each page exactly as it
                                    appears in the original file...
                                </p>

                            </div>
                        )}

                        {status === "error" && (
                            <div className="scan-error">

                                <div className="error-icon">
                                    ×
                                </div>

                                <h3>
                                    Something went wrong
                                </h3>

                                <p>
                                    {errorMessage}
                                </p>

                            </div>
                        )}

                        {!hasDocument && status === "idle" && (
                            <div className="empty-state">
                                <div className="empty-icon">📄</div>
                                <h3>No PDF loaded</h3>
                                <p>
                                    Choose a PDF above to get started.
                                </p>
                            </div>
                        )}

                        <div
                            id="digitizerViewer"
                            ref={viewerRef}
                            className="digitizer-viewer"
                            style={{
                                display:
                                    hasDocument &&
                                    status !== "rendering" &&
                                    status !== "error"
                                        ? "block"
                                        : "none"
                            }}
                        ></div>

                    </div>

                    <aside className="digitizer-sidebar">

                        <div className="panel-header">

                            <div>

                                <strong>
                                    Spelling Results
                                </strong>

                                <span>
                                    {mistakes.length > 0
                                        ? `${mistakes.length} issue(s) found`
                                        : "Detected spelling issues"}
                                </span>

                            </div>

                        </div>

                        <div className="digitizer-mistake-list">

                            {mistakes.length === 0 && (
                                <p className="digitizer-empty-note">
                                    {status === "ready" &&
                                    fileName
                                        ? "Run a scan to check this document."
                                        : "No results yet."}
                                </p>
                            )}

                            {mistakes.map((item, index) => (
                                <div
                                    className="digitizer-mistake-card"
                                    key={item.word + index}
                                >

                                    <div className="digitizer-mistake-word">
                                        <span className="error">
                                            {item.word}
                                        </span>
                                        <span className="digitizer-mistake-count">
                                            ×{item.count}
                                        </span>
                                    </div>

                                    {item.suggestions.length > 0 && (
                                        <div className="digitizer-mistake-suggestions">
                                            {item.suggestions.join(", ")}
                                        </div>
                                    )}

                                    <div className="action-buttons">

                                        <button
                                            className="btn btn-ignore"
                                            title="Ignore this word for this session"
                                            onClick={() =>
                                                ignoreWord(item.word)
                                            }
                                        >
                                            👁
                                            <span>Ignore</span>
                                        </button>

                                        <button
                                            className="btn btn-add"
                                            title="Add this word to the custom dictionary"
                                            onClick={() =>
                                                addDictionary(item.word)
                                            }
                                        >
                                            ➕
                                            <span>Add</span>
                                        </button>

                                    </div>

                                </div>
                            ))}

                        </div>

                    </aside>

                </div>

            </main>

            <Footer />
        </>
    );
}
