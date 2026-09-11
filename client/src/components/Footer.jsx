import React from "react";
import { Link } from "react-router-dom";

export default function Footer() {

    return (
        <footer className="footer">

            <div className="footer-inner">

                <div>

                    <strong>
                        SpellCheck Pro
                    </strong>

                    <p>
                        Smart spelling tools for professional documents.
                    </p>

                </div>

                <div className="footer-links">

                    <Link to="/">
                        Home
                    </Link>

                    <Link to="/pdf-checker">
                        PDF Checker
                    </Link>

                    <Link to="/html-checker">
                        HTML Checker
                    </Link>

                    <Link to="/digitizer">
                        Digitizer
                    </Link>

                    
                </div>

            </div>

            <div className="footer-bottom">
                © 2026 SpellCheck Pro
            </div>

        </footer>
    );
}
