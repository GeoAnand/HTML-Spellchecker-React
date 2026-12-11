import React, { useState } from "react";

import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import { apiUrl, readJson } from "../api.js";

// ============================================================
// HELPERS
// (ported as-is from public/script.js)
// ============================================================

function escapeHTML(str) {

    return str
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

}

function highlightError(html, word) {

    const escapedWord = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const regex = new RegExp(`\\b(${escapedWord})\\b`, "gi");

    return escapeHTML(html).replace(
        regex,
        '<span class="highlight-error">$1</span>'
    );

}

export default function HtmlChecker() {

    const [htmlInput, setHtmlInput] = useState("");

    // "idle" | "empty" | "loading" | "error" | "results"
    const [view, setView] = useState("idle");

    const [results, setResults] = useState([]);

    const [scanning, setScanning] = useState(false);

    const [errorMessage, setErrorMessage] = useState("");

    const [popupItem, setPopupItem] = useState(null);

    const [popupOpen, setPopupOpen] = useState(false);


    // ========================================================
    // SCAN
    // (ported from public/js/script.js + public/script.js)
    // ========================================================

    async function scan() {

        const html = htmlInput.trim();

        // Don't scan empty input

        if (!html) {

            setView("empty");

            return;

        }

        // ====================================================
        // LOADING STATE
        // ====================================================

        setScanning(true);

        setView("loading");

        try {

            const response = await fetch(apiUrl("/scan"), {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    html
                })

            });

            const data = await readJson(response);

            // ================================================
            // SERVER ERROR
            // ================================================

            if (!response.ok) {

                throw new Error(
                    data.error ||
                    "The server could not complete the scan."
                );

            }

            // Make sure the response is actually an array

            if (!Array.isArray(data)) {

                throw new Error(
                    data.error ||
                    "Invalid response received from server."
                );

            }

            // Display results

            setResults(data);

            setView("results");

        }
        catch (error) {

            console.error("Scan error:", error);

            setErrorMessage(error.message);

            setView("error");

        }
        finally {

            // ================================================
            // RESTORE BUTTON
            // ================================================

            setScanning(false);

        }

    }


    // ========================================================
    // CLEAR ALL
    // ========================================================

    function clearAll() {

        setHtmlInput("");

        setResults([]);

        setView("idle");

        setPopupOpen(false);

        setPopupItem(null);

    }


    // ========================================================
    // POPUP
    // ========================================================

    function openPopup(index) {

        const item = results[index];

        console.log(item);

        if (!item.locations) {

            alert("No source locations found");

            return;

        }

        setPopupItem(item);

        setPopupOpen(true);

    }

    function closePopup() {

        setPopupOpen(false);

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

            body: JSON.stringify({
                word: word
            })

        });

        alert(word + " ignored for this session");

        scan();

    }

    async function addDictionary(word) {

        await fetch(apiUrl("/dictionary/add"), {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                word: word
            })

        });

        alert(word + " added to dictionary");

        scan();

    }


    // ========================================================
    // RENDER
    // ========================================================

    return (
        <>
            <Navbar />

            <main className="checker-page">

                <div className="checker-heading">

                    <span>
                        HTML CHECKER
                    </span>

                    <h1>
                        Check your HTML document
                    </h1>

                    <p>
                        Paste your complete Inner HTML source below and
                        scan it for spelling mistakes.
                    </p>

                </div>

                <div className="checker-toolbar">

                    <button
                        className="scan-button"
                        onClick={scan}
                        disabled={scanning}
                    >
                        {scanning ? (
                            <>
                                <span className="loading-spinner"></span>
                                <span>Scanning...</span>
                            </>
                        ) : (
                            <>
                                <span>✓</span>
                                <span>Start Scan</span>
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

                <div className="checker-grid">

                    <section className="checker-panel">

                        <div className="panel-header">

                            <div>

                                <strong>
                                    HTML Source
                                </strong>

                                <span>
                                    Paste your HTML here
                                </span>

                            </div>

                        </div>

                        <textarea
                            id="htmlInput"
                            className="html-input"
                            placeholder="Paste your complete HTML code here..."
                            spellCheck="false"
                            value={htmlInput}
                            onChange={(e) => setHtmlInput(e.target.value)}
                        ></textarea>

                    </section>

                    <section className="checker-panel">

                        <div className="panel-header">

                            <div>

                                <strong>
                                    Spelling Results
                                </strong>

                                <span>
                                    Detected spelling issues
                                </span>

                            </div>

                        </div>

                        <div
                            id="results"
                            className="results-area"
                        >

                            {view === "idle" && (
                                "No scan yet."
                            )}

                            {view === "empty" && (
                                <div className="empty-state">
                                    <div className="empty-icon">!</div>
                                    <h3>No HTML provided</h3>
                                    <p>
                                        Please paste your HTML code before
                                        starting the scan.
                                    </p>
                                </div>
                            )}

                            {view === "loading" && (
                                <div className="scan-loading">

                                    <div className="big-spinner"></div>

                                    <h3>Scanning your HTML</h3>

                                    <p>
                                        Checking spelling, dictionary terms
                                        and document locations...
                                    </p>

                                </div>
                            )}

                            {view === "error" && (
                                <div className="scan-error">

                                    <div className="error-icon">
                                        ×
                                    </div>

                                    <h3>
                                        Scan failed
                                    </h3>

                                    <p>
                                        {errorMessage}
                                    </p>

                                    <button
                                        className="retry-button"
                                        onClick={scan}
                                    >
                                        Try Again
                                    </button>

                                </div>
                            )}

                            {view === "results" && results.length === 0 && (
                                <h2>No spelling mistakes found ✅</h2>
                            )}

                            {view === "results" && results.length > 0 && (
                                <table>
                                    <tbody>
                                        <tr>
                                            <th>Word</th>
                                            <th>Count</th>
                                            <th>Suggestion</th>
                                            <th>Action</th>
                                        </tr>

                                        {results.map((item, index) => (
                                            <tr key={item.word + index}>

                                                <td className="error">
                                                    {item.word}
                                                </td>

                                                <td>
                                                    <button
                                                        className="count-btn"
                                                        onClick={() =>
                                                            openPopup(index)
                                                        }
                                                    >
                                                        {item.count}
                                                    </button>
                                                </td>

                                                <td>
                                                    {item.suggestions.join(", ")}
                                                </td>

                                                <td>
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
                                                </td>

                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}

                        </div>

                    </section>

                </div>

            </main>

            {/* POPUP */}

            <div
                id="popup"
                className="popup-overlay"
                style={{ display: popupOpen ? "flex" : "none" }}
            >

                <div className="popup-container">

                    <div className="popup-header">

                        <div>

                            <div
                                id="popupTitle"
                                className="popup-title"
                            >
                                {popupItem && (
                                    <span className="error">
                                        {popupItem.word}
                                    </span>
                                )}
                            </div>

                            <div
                                id="popupSubtitle"
                                className="popup-subtitle"
                            >
                                {popupItem && (
                                    `Found in ${popupItem.count} locations`
                                )}
                            </div>

                        </div>

                        <button
                            className="popup-close"
                            onClick={closePopup}
                        >
                            ×
                        </button>

                    </div>

                    <div
                        id="popupBody"
                        className="popup-body"
                    >
                        {popupItem &&
                            popupItem.locations.map((location, i) => (
                                <div className="location" key={i}>

                                    <h3>
                                        Occurrence {i + 1}
                                    </h3>

                                    <pre
                                        dangerouslySetInnerHTML={{
                                            __html: highlightError(
                                                location.html,
                                                popupItem.word
                                            )
                                        }}
                                    ></pre>

                                    <p>
                                        {location.text}
                                    </p>

                                </div>
                            ))}
                    </div>

                </div>

            </div>

            <Footer />
        </>
    );
}
