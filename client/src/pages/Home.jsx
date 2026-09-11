import React from "react";
import { Link } from "react-router-dom";

import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";

export default function Home() {

    return (
        <>
            <Navbar />

            {/* =====================================================
                 HERO
            ====================================================== */}

            <main>

                <section className="hero">

                    <div className="hero-content">

                        <div className="hero-badge">
                            <span className="status-dot"></span>
                            Smart document checking
                        </div>

                        <h1>
                            Find spelling mistakes
                            <span>before they matter.</span>
                        </h1>

                        <p>
                            Review HTML documents and PDFs with intelligent
                            spelling detection, custom terminology,
                            British and American English support.
                        </p>

                        <div className="hero-actions">

                            <Link to="/html-checker" className="primary-button">
                                Start HTML Checker
                                <span>→</span>
                            </Link>

                            <Link to="/pdf-checker" className="secondary-button">
                                Check a PDF
                            </Link>

                        </div>

                    </div>

                    {/* HERO CARD */}

                    <div className="hero-preview">

                        <div className="preview-window">

                            <div className="preview-header">

                                <div className="window-dots">
                                    <span></span>
                                    <span></span>
                                    <span></span>
                                </div>

                                <span>
                                    Document Review
                                </span>

                            </div>

                            <div className="preview-body">

                                <div className="preview-line">
                                    The vessel shall
                                    <span className="mistake">
                                        orgnise
                                    </span>
                                    the cargo.
                                </div>

                                <div className="preview-line">
                                    The
                                    <span className="correct">
                                        colour
                                    </span>
                                    of the vessel was confirmed.
                                </div>

                                <div className="preview-line">
                                    <span className="muted">
                                        Custom maritime terminology
                                    </span>
                                    <span className="accepted">
                                        ✓ Accepted
                                    </span>
                                </div>

                                <div className="preview-result">

                                    <div>
                                        <strong>1</strong>
                                        <span>
                                            spelling issue
                                        </span>
                                    </div>

                                    <div className="preview-check">
                                        ✓
                                    </div>

                                </div>

                            </div>

                        </div>

                    </div>

                </section>

                {/* =====================================================
                     FEATURES
                ====================================================== */}

                <section className="features-section">

                    <div className="section-heading">

                        <span>
                            FEATURES
                        </span>

                        <h2>
                            Everything you need for document review
                        </h2>

                        <p>
                            Built for structured HTML documents,
                            contracts and professional content.
                        </p>

                    </div>

                    <div className="feature-grid">

                        <article className="feature-card">

                            <div className="feature-icon">
                                Aa
                            </div>

                            <h3>
                                HTML Spell Checking
                            </h3>

                            <p>
                                Paste your complete HTML document and
                                identify spelling errors without losing
                                the original structure.
                            </p>

                            <Link to="/html-checker">
                                Open HTML Checker →
                            </Link>

                        </article>

                        <article className="feature-card">

                            <div className="feature-icon">
                                PDF
                            </div>

                            <h3>
                                PDF Checking
                            </h3>

                            <p>
                                Upload PDF documents and review their
                                extracted text for spelling problems.
                            </p>

                            <Link to="/pdf-checker">
                                Open PDF Checker →
                            </Link>

                        </article>

                        <article className="feature-card">

                            <div className="feature-icon">
                                +
                            </div>

                            <h3>
                                Custom Dictionary
                            </h3>

                            <p>
                                Add company, legal, maritime and
                                industry-specific terminology to your
                                custom dictionary.
                            </p>

                            <Link to="/html-checker">
                                Start Checking →
                            </Link>

                        </article>

                        <article className="feature-card">

                            <div className="feature-icon">
                                UK
                            </div>

                            <h3>
                                US + UK English
                            </h3>

                            <p>
                                Recognises both American and British
                                spelling to reduce unnecessary
                                false positives.
                            </p>

                            <Link to="/html-checker">
                                Learn More →
                            </Link>

                        </article>

                    </div>

                </section>

                {/* =====================================================
                     STATS
                ====================================================== */}

                <section className="stats-section">

                    <div className="stat">
                        <strong>
                            2
                        </strong>
                        <span>
                            English dictionaries
                        </span>
                    </div>

                    <div className="stat">
                        <strong>
                            ∞
                        </strong>
                        <span>
                            Custom terms
                        </span>
                    </div>

                    <div className="stat">
                        <strong>
                            100%
                        </strong>
                        <span>
                            Browser based
                        </span>
                    </div>

                    <div className="stat">
                        <strong>
                            1
                        </strong>
                        <span>
                            Simple workflow
                        </span>
                    </div>

                </section>

                {/* =====================================================
                     CTA
                ====================================================== */}

                <section className="cta-section">

                    <div>
                        <span className="cta-label">
                            READY TO CHECK?
                        </span>

                        <h2>
                            Start reviewing your document.
                        </h2>

                        <p>
                            Paste your HTML and let the checker find
                            potential spelling mistakes.
                        </p>
                    </div>

                    <Link to="/html-checker" className="primary-button">
                        Open HTML Checker
                        <span>→</span>
                    </Link>

                </section>

            </main>

            <Footer />
        </>
    );
}
