import React, {
    useEffect,
    useRef,
    useState
} from "react";

import * as pdfjsLib from "pdfjs-dist";

import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";

import "../styles/pdf-checker.css";
import { apiUrl, readJson } from "../api.js";


// ============================================================
// PDF.JS WORKER
// ============================================================

pdfjsLib.GlobalWorkerOptions.workerSrc =
    new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url
    ).toString();


// ============================================================
// CONSTANTS
// ============================================================

const ALIGNMENT_TOLERANCE = 5;


// ============================================================
// PDF CHECKER
// ============================================================

export default function PdfChecker() {

    const [originalPdf, setOriginalPdf] =
        useState(null);

    const [exportedPdf, setExportedPdf] =
        useState(null);

    const [originalUrl, setOriginalUrl] =
        useState("");

    const [exportedUrl, setExportedUrl] =
        useState("");


    const [draggingOriginal, setDraggingOriginal] =
        useState(false);

    const [draggingExported, setDraggingExported] =
        useState(false);


    const [status, setStatus] =
        useState("idle");

    const [errorMessage, setErrorMessage] =
        useState("");


    const [results, setResults] =
        useState(null);


    const originalInput =
        useRef(null);

    const exportedInput =
        useRef(null);


    // ========================================================
    // CREATE / CLEAN OBJECT URLS
    // ========================================================

    useEffect(() => {

        if (!originalPdf) {

            setOriginalUrl("");

            return;

        }

        const url =
            URL.createObjectURL(
                originalPdf
            );

        setOriginalUrl(url);


        return () => {

            URL.revokeObjectURL(url);

        };

    }, [originalPdf]);


    useEffect(() => {

        if (!exportedPdf) {

            setExportedUrl("");

            return;

        }

        const url =
            URL.createObjectURL(
                exportedPdf
            );

        setExportedUrl(url);


        return () => {

            URL.revokeObjectURL(url);

        };

    }, [exportedPdf]);


    // ========================================================
    // FILE VALIDATION
    // ========================================================

    function isPdf(file) {

        if (!file) {
            return false;
        }

        return (
            file.type === "application/pdf" ||
            file.name.toLowerCase().endsWith(".pdf")
        );

    }


    // ========================================================
    // FILE SELECTION
    // ========================================================

    function handleFile(file, side) {

        if (!file) {
            return;
        }


        if (!isPdf(file)) {

            setErrorMessage(
                "Please select a valid PDF file."
            );

            setStatus("error");

            return;

        }


        setErrorMessage("");

        setResults(null);

        setStatus("idle");


        if (side === "original") {

            setOriginalPdf(file);

        }
        else {

            setExportedPdf(file);

        }

    }


    // ========================================================
    // FILE INPUT
    // ========================================================

    function handleOriginalChange(event) {

        const file =
            event.target.files?.[0];

        handleFile(
            file,
            "original"
        );

    }


    function handleExportedChange(event) {

        const file =
            event.target.files?.[0];

        handleFile(
            file,
            "exported"
        );

    }


    // ========================================================
    // DRAG & DROP
    // ========================================================

    function handleDrop(event, side) {

        event.preventDefault();


        if (side === "original") {

            setDraggingOriginal(false);

        }
        else {

            setDraggingExported(false);

        }


        const file =
            event.dataTransfer.files?.[0];


        handleFile(
            file,
            side
        );

    }


    // ========================================================
    // REMOVE PDF
    // ========================================================

    function removePdf(side) {

        if (side === "original") {

            setOriginalPdf(null);

        }
        else {

            setExportedPdf(null);

        }

        setResults(null);

    }


    // ========================================================
    // FORMAT FILE SIZE
    // ========================================================

    function formatFileSize(bytes) {

        if (bytes < 1024) {

            return `${bytes} B`;

        }


        if (bytes < 1024 * 1024) {

            return `${(
                bytes / 1024
            ).toFixed(1)} KB`;

        }


        return `${(
            bytes / (
                1024 * 1024
            )
        ).toFixed(1)} MB`;

    }


    // ========================================================
    // EXTRACT PDF INFORMATION
    // ========================================================

    async function extractPdfData(file) {

        const arrayBuffer =
            await file.arrayBuffer();


        const pdf =
            await pdfjsLib
                .getDocument({
                    data: arrayBuffer
                })
                .promise;


        const pages = [];


        for (
            let pageNumber = 1;
            pageNumber <= pdf.numPages;
            pageNumber++
        ) {

            const page =
                await pdf.getPage(
                    pageNumber
                );


            const viewport =
                page.getViewport({
                    scale: 1
                });


            const textContent =
                await page.getTextContent();


            const items =
                textContent.items
                    .filter(
                        item =>
                            item.str &&
                            item.str.trim()
                    )
                    .map(item => ({

                        text:
                            item.str.trim(),

                        x:
                            item.transform[4],

                        y:
                            item.transform[5],

                        width:
                            item.width || 0,

                        height:
                            item.height || 0,

                        fontName:
                            item.fontName || ""

                    }));


            pages.push({

                pageNumber,

                width:
                    viewport.width,

                height:
                    viewport.height,

                items

            });

        }


        return {

            pageCount:
                pdf.numPages,

            pages

        };

    }


    // ========================================================
    // COMPARE TEXT POSITIONS
    // ========================================================

    function comparePositions(
        originalPage,
        exportedPage
    ) {

        const issues = [];


        const originalItems =
            originalPage.items;


        const exportedItems =
            exportedPage.items;


        const count =
            Math.min(
                originalItems.length,
                exportedItems.length
            );


        for (
            let i = 0;
            i < count;
            i++
        ) {

            const original =
                originalItems[i];


            const exported =
                exportedItems[i];


            const xDifference =
                Math.abs(
                    original.x -
                    exported.x
                );


            const yDifference =
                Math.abs(
                    original.y -
                    exported.y
                );


            if (
                xDifference >
                    ALIGNMENT_TOLERANCE ||
                yDifference >
                    ALIGNMENT_TOLERANCE
            ) {

                issues.push({

                    originalText:
                        original.text,

                    exportedText:
                        exported.text,

                    originalX:
                        original.x,

                    originalY:
                        original.y,

                    exportedX:
                        exported.x,

                    exportedY:
                        exported.y,

                    xDifference,

                    yDifference

                });

            }

        }


        return issues;

    }


    // ========================================================
    // COMPARE FONTS
    // ========================================================

    function compareFonts(
        originalPage,
        exportedPage
    ) {

        const issues = [];


        const count =
            Math.min(
                originalPage.items.length,
                exportedPage.items.length
            );


        for (
            let i = 0;
            i < count;
            i++
        ) {

            const original =
                originalPage.items[i];


            const exported =
                exportedPage.items[i];


            if (
                original.fontName &&
                exported.fontName &&
                original.fontName !==
                    exported.fontName
            ) {

                issues.push({

                    text:
                        exported.text,

                    originalFont:
                        original.fontName,

                    exportedFont:
                        exported.fontName

                });

            }

        }


        return issues;

    }


    // ========================================================
    // SPELLING CHECK
    // ========================================================

    async function checkSpelling(
        pdfData
    ) {

        const cells = [];


        pdfData.pages.forEach(
            page => {

                page.items.forEach(
                    item => {

                        cells.push({

                            id:
                                cells.length,

                            html:
                                `<td>${escapeHtml(
                                    item.text
                                )}</td>`,

                            text:
                                item.text

                        });

                    }
                );

            }
        );


        const html =
            `<table><tbody>` +
            cells
                .map(
                    cell =>
                        `<tr>${cell.html}</tr>`
                )
                .join("") +
            `</tbody></table>`;


        const response =
            await fetch(
                apiUrl("/scan"),
                {

                    method:
                        "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify({
                            html
                        })

                }
            );


        const data =
            await readJson(response);


        if (!response.ok) {

            throw new Error(
                data.error ||
                "Spelling scan failed."
            );

        }


        if (!Array.isArray(data)) {

            throw new Error(
                "Invalid spelling result."
            );

        }


        return data;

    }


    // ========================================================
    // START SCAN
    // ========================================================

    async function startScan() {

        if (
            !originalPdf ||
            !exportedPdf
        ) {

            setErrorMessage(
                "Please upload both PDFs before starting the scan."
            );

            setStatus("error");

            return;

        }


        setStatus("scanning");

        setErrorMessage("");

        setResults(null);


        try {

            // -----------------------------------------------
            // EXTRACT BOTH PDFS
            // -----------------------------------------------

            const [
                originalData,
                exportedData
            ] = await Promise.all([

                extractPdfData(
                    originalPdf
                ),

                extractPdfData(
                    exportedPdf
                )

            ]);


            // -----------------------------------------------
            // SPELLING
            // -----------------------------------------------

            const [
                originalSpelling,
                exportedSpelling
            ] = await Promise.all([

                checkSpelling(
                    originalData
                ),

                checkSpelling(
                    exportedData
                )

            ]);


            // -----------------------------------------------
            // ALIGNMENT + FONT
            // -----------------------------------------------

            const alignmentIssues = [];

            const fontIssues = [];


            const pageCount =
                Math.min(
                    originalData.pageCount,
                    exportedData.pageCount
                );


            for (
                let i = 0;
                i < pageCount;
                i++
            ) {

                const originalPage =
                    originalData.pages[i];


                const exportedPage =
                    exportedData.pages[i];


                alignmentIssues.push(
                    ...comparePositions(
                        originalPage,
                        exportedPage
                    )
                );


                fontIssues.push(
                    ...compareFonts(
                        originalPage,
                        exportedPage
                    )
                );

            }


            // -----------------------------------------------
            // BUILD RESULT
            // -----------------------------------------------

            setResults({

                original: {

                    fileName:
                        originalPdf.name,

                    pages:
                        originalData.pageCount,

                    spelling:
                        originalSpelling

                },

                exported: {

                    fileName:
                        exportedPdf.name,

                    pages:
                        exportedData.pageCount,

                    spelling:
                        exportedSpelling

                },

                alignment:
                    alignmentIssues,

                fonts:
                    fontIssues

            });


            setStatus("complete");

        }
        catch (error) {

            console.error(
                "PDF comparison error:",
                error
            );


            setErrorMessage(
                error.message ||
                "PDF comparison failed."
            );


            setStatus("error");

        }

    }


    // ========================================================
    // CLEAR
    // ========================================================

    function clearAll() {

        setOriginalPdf(null);

        setExportedPdf(null);

        setResults(null);

        setErrorMessage("");

        setStatus("idle");

    }


    // ========================================================
    // ESCAPE HTML
    // ========================================================

    function escapeHtml(text) {

        return String(text)
            .replace(
                /&/g,
                "&amp;"
            )
            .replace(
                /</g,
                "&lt;"
            )
            .replace(
                />/g,
                "&gt;"
            )
            .replace(
                /"/g,
                "&quot;"
            )
            .replace(
                /'/g,
                "&#039;"
            );

    }


    // ========================================================
    // RESULT COUNTS
    // ========================================================

    const originalErrors =
        results?.original?.spelling
            ?.reduce(
                (sum, item) =>
                    sum + item.count,
                0
            ) || 0;


    const exportedErrors =
        results?.exported?.spelling
            ?.reduce(
                (sum, item) =>
                    sum + item.count,
                0
            ) || 0;


    const alignmentErrors =
        results?.alignment?.length || 0;


    const fontErrors =
        results?.fonts?.length || 0;


    // ========================================================
    // RENDER
    // ========================================================

    return (
        <>

            <Navbar />


            <main className="pdf-checker-page">


                {/* ==================================================
                     HERO
                ================================================== */}

                <section className="pdf-hero">

                    <span className="pdf-badge">
                        PDF COMPARISON
                    </span>


                    <h1>
                        Compare your original
                        <span> and exported PDF</span>
                    </h1>


                    <p>
                        Upload both versions of your document.
                        We'll check spelling, alignment and font
                        differences between them.
                    </p>

                </section>


                {/* ==================================================
                     PDF COMPARISON AREA
                ================================================== */}

                <section className="pdf-comparison">


                    {/* ================= ORIGINAL ================= */}

                    <PdfUploadPanel

                        title="Original PDF"

                        label="DOCUMENT A"

                        file={
                            originalPdf
                        }

                        fileUrl={
                            originalUrl
                        }

                        inputRef={
                            originalInput
                        }

                        dragging={
                            draggingOriginal
                        }

                        setDragging={
                            setDraggingOriginal
                        }

                        onFile={
                            handleOriginalChange
                        }

                        onDrop={
                            event =>
                                handleDrop(
                                    event,
                                    "original"
                                )
                        }

                        onRemove={() =>
                            removePdf(
                                "original"
                            )
                        }

                        formatFileSize={
                            formatFileSize
                        }

                    />


                    {/* ================= VS ================= */}

                    <div className="pdf-vs">

                        <span>
                            VS
                        </span>

                    </div>


                    {/* ================= EXPORTED ================= */}

                    <PdfUploadPanel

                        title="Exported PDF"

                        label="DOCUMENT B"

                        file={
                            exportedPdf
                        }

                        fileUrl={
                            exportedUrl
                        }

                        inputRef={
                            exportedInput
                        }

                        dragging={
                            draggingExported
                        }

                        setDragging={
                            setDraggingExported
                        }

                        onFile={
                            handleExportedChange
                        }

                        onDrop={
                            event =>
                                handleDrop(
                                    event,
                                    "exported"
                                )
                        }

                        onRemove={() =>
                            removePdf(
                                "exported"
                            )
                        }

                        formatFileSize={
                            formatFileSize
                        }

                    />

                </section>


                {/* ==================================================
                     SCAN CONTROLS
                ================================================== */}

                <section className="pdf-scan-controls">

                    <button
                        className="pdf-scan-button"
                        onClick={
                            startScan
                        }
                        disabled={
                            !originalPdf ||
                            !exportedPdf ||
                            status ===
                                "scanning"
                        }
                    >

                        {status ===
                        "scanning" ? (

                            <>
                                <span className="pdf-spinner"></span>

                                Scanning PDFs...
                            </>

                        ) : (

                            <>
                                <span>✓</span>

                                Start Scan
                            </>

                        )}

                    </button>


                    <button
                        className="pdf-clear-button"
                        onClick={
                            clearAll
                        }
                    >
                        Clear
                    </button>


                    <p>
                        The scan compares spelling,
                        text position and font information.
                    </p>

                </section>


                {/* ==================================================
                     ERROR
                ================================================== */}

                {status === "error" && (

                    <section className="pdf-error-box">

                        <div className="pdf-error-icon">
                            !
                        </div>

                        <div>

                            <strong>
                                Scan could not be completed
                            </strong>

                            <p>
                                {errorMessage}
                            </p>

                        </div>

                    </section>

                )}


                {/* ==================================================
                     RESULTS
                ================================================== */}

                {results && (

                    <section className="pdf-results">


                        <div className="pdf-results-header">

                            <div>

                                <span>
                                    ANALYSIS COMPLETE
                                </span>

                                <h2>
                                    Comparison Results
                                </h2>

                            </div>

                            <div className="pdf-result-status">
                                ✓ Scan complete
                            </div>

                        </div>


                        {/* SUMMARY CARDS */}

                        <div className="pdf-summary-grid">

                            <ResultCard
                                number={
                                    originalErrors
                                }
                                label="Original spelling errors"
                            />

                            <ResultCard
                                number={
                                    exportedErrors
                                }
                                label="Exported spelling errors"
                            />

                            <ResultCard
                                number={
                                    alignmentErrors
                                }
                                label="Alignment differences"
                            />

                            <ResultCard
                                number={
                                    fontErrors
                                }
                                label="Font differences"
                            />

                        </div>


                        {/* SPELLING */}

                        <ResultSection
                            title="Spelling Differences"
                            count={
                                originalErrors +
                                exportedErrors
                            }
                        >

                            <div className="pdf-spelling-grid">

                                <SpellingList
                                    title="Original PDF"
                                    results={
                                        results.original.spelling
                                    }
                                />

                                <SpellingList
                                    title="Exported PDF"
                                    results={
                                        results.exported.spelling
                                    }
                                />

                            </div>

                        </ResultSection>


                        {/* ALIGNMENT */}

                        <ResultSection
                            title="Alignment Differences"
                            count={
                                alignmentErrors
                            }
                        >

                            {alignmentErrors === 0 ? (

                                <div className="no-issues">
                                    ✓ No significant alignment
                                    differences detected.
                                </div>

                            ) : (

                                <div className="issue-list">

                                    {results.alignment
                                        .slice(0, 50)
                                        .map(
                                            (
                                                issue,
                                                index
                                            ) => (

                                                <div
                                                    className="issue-card"
                                                    key={
                                                        index
                                                    }
                                                >

                                                    <strong>
                                                        {issue.exportedText}
                                                    </strong>

                                                    <span>
                                                        Page comparison
                                                    </span>

                                                    <p>
                                                        Original:
                                                        X{" "}
                                                        {issue.originalX.toFixed(1)}
                                                        ,
                                                        Y{" "}
                                                        {issue.originalY.toFixed(1)}
                                                        <br />

                                                        Exported:
                                                        X{" "}
                                                        {issue.exportedX.toFixed(1)}
                                                        ,
                                                        Y{" "}
                                                        {issue.exportedY.toFixed(1)}
                                                    </p>

                                                    <small>
                                                        Shift:
                                                        X{" "}
                                                        {issue.xDifference.toFixed(1)}
                                                        pt
                                                        {" "}
                                                        / Y{" "}
                                                        {issue.yDifference.toFixed(1)}
                                                        pt
                                                    </small>

                                                </div>

                                            )
                                        )}

                                </div>

                            )}

                        </ResultSection>


                        {/* FONTS */}

                        <ResultSection
                            title="Font Differences"
                            count={
                                fontErrors
                            }
                        >

                            {fontErrors === 0 ? (

                                <div className="no-issues">
                                    ✓ No font differences detected.
                                </div>

                            ) : (

                                <div className="issue-list">

                                    {results.fonts
                                        .slice(0, 50)
                                        .map(
                                            (
                                                issue,
                                                index
                                            ) => (

                                                <div
                                                    className="issue-card"
                                                    key={
                                                        index
                                                    }
                                                >

                                                    <strong>
                                                        {issue.text}
                                                    </strong>

                                                    <p>
                                                        Original font:
                                                        <b>
                                                            {" "}
                                                            {issue.originalFont}
                                                        </b>
                                                        <br />

                                                        Exported font:
                                                        <b>
                                                            {" "}
                                                            {issue.exportedFont}
                                                        </b>
                                                    </p>

                                                </div>

                                            )
                                        )}

                                </div>

                            )}

                        </ResultSection>

                    </section>

                )}

            </main>


            <Footer />

        </>
    );
}


// ============================================================
// PDF UPLOAD PANEL
// ============================================================

function PdfUploadPanel({

    title,

    label,

    file,

    fileUrl,

    inputRef,

    dragging,

    setDragging,

    onFile,

    onDrop,

    onRemove,

    formatFileSize

}) {

    return (

        <section className="pdf-panel">

            <div className="pdf-panel-header">

                <div>

                    <span>
                        {label}
                    </span>

                    <h2>
                        {title}
                    </h2>

                </div>

                <div className="pdf-letter">
                    {label === "DOCUMENT A"
                        ? "A"
                        : "B"}
                </div>

            </div>


            {!file ? (

                <div
                    className={
                        dragging
                            ? "pdf-drop-zone dragging"
                            : "pdf-drop-zone"
                    }

                    onClick={() =>
                        inputRef.current.click()
                    }

                    onDragOver={event => {

                        event.preventDefault();

                        setDragging(true);

                    }}

                    onDragLeave={() =>
                        setDragging(false)
                    }

                    onDrop={onDrop}
                >

                    <div className="pdf-upload-icon">
                        ↑
                    </div>

                    <h3>
                        Upload {title}
                    </h3>

                    <p>
                        Drag & drop your PDF here
                        <br />
                        or click to browse
                    </p>

                    <small>
                        PDF files only
                    </small>


                    <input
                        ref={inputRef}
                        type="file"
                        accept=".pdf,application/pdf"
                        hidden
                        onChange={onFile}
                    />

                </div>

            ) : (

                <div className="pdf-file">

                    <div className="pdf-file-icon">
                        PDF
                    </div>

                    <div className="pdf-file-info">

                        <strong>
                            {file.name}
                        </strong>

                        <span>
                            {formatFileSize(
                                file.size
                            )}
                        </span>

                    </div>

                    <button
                        className="pdf-remove"
                        onClick={onRemove}
                    >
                        ×
                    </button>

                </div>

            )}


            <div className="pdf-preview">

                {fileUrl ? (

                    <iframe
                        src={fileUrl}
                        title={`${title} preview`}
                    />

                ) : (

                    <div className="pdf-preview-empty">

                        <div>
                            PDF
                        </div>

                        <p>
                            Your PDF preview
                            will appear here.
                        </p>

                    </div>

                )}

            </div>

        </section>

    );

}


// ============================================================
// RESULT CARD
// ============================================================

function ResultCard({
    number,
    label
}) {

    return (

        <div className="pdf-result-card">

            <strong>
                {number}
            </strong>

            <span>
                {label}
            </span>

        </div>

    );

}


// ============================================================
// RESULT SECTION
// ============================================================

function ResultSection({
    title,
    count,
    children
}) {

    return (

        <section className="pdf-result-section">

            <div className="pdf-section-title">

                <h3>
                    {title}
                </h3>

                <span>
                    {count}
                </span>

            </div>

            {children}

        </section>

    );

}


// ============================================================
// SPELLING LIST
// ============================================================

function SpellingList({
    title,
    results
}) {

    const errorCount =
        results.reduce(
            (sum, item) =>
                sum + item.count,
            0
        );


    return (

        <div className="spelling-list">

            <div className="spelling-list-header">

                <strong>
                    {title}
                </strong>

                <span>
                    {errorCount}
                </span>

            </div>


            {results.length === 0 ? (

                <div className="no-spelling">
                    ✓ No spelling errors
                </div>

            ) : (

                <div className="spelling-items">

                    {results.map(
                        (item, index) => (

                            <div
                                className="spelling-item"
                                key={
                                    item.word +
                                    index
                                }
                            >

                                <div>

                                    <strong>
                                        {item.word}
                                    </strong>

                                    <span>
                                        ×{item.count}
                                    </span>

                                </div>

                                {item.suggestions?.length > 0 && (

                                    <p>
                                        Suggestion:
                                        {" "}
                                        {item.suggestions.join(
                                            ", "
                                        )}
                                    </p>

                                )}

                            </div>

                        )
                    )}

                </div>

            )}

        </div>

    );

}