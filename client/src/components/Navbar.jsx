import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";

export default function Navbar() {

    const [menuOpen, setMenuOpen] = useState(false);

    const location = useLocation();

    function isActive(path) {
        return location.pathname === path
            ? "nav-link active"
            : "nav-link";
    }

    function closeMenu() {
        setMenuOpen(false);
    }

    return (
        <>
            {/* =====================================================
                 NAVBAR
            ====================================================== */}

            <header className="navbar">

                <div className="nav-container">

                    {/* LOGO */}

                    <Link to="/" className="logo">

                        <span className="logo-icon">
                            ✓
                        </span>

                        <span>
                            SpellCheck
                            <strong>Pro</strong>
                        </span>

                    </Link>

                    {/* DESKTOP NAVIGATION */}

                    <nav className="nav-links">

                        <Link to="/" className={isActive("/")}>
                            Home
                        </Link>

                        <Link
                            to="/pdf-checker"
                            className={isActive("/pdf-checker")}
                        >
                            PDF Checker
                        </Link>

                        <Link
                            to="/html-checker"
                            className={isActive("/html-checker")}
                        >
                            HTML Checker
                        </Link>

                        <Link to="/digitizer" className={isActive("/digitizer")}>
                            Digitizer
                        </Link>

                    </nav>

                    {/* MOBILE MENU BUTTON */}

                    <button
                        className="menu-toggle"
                        id="menuToggle"
                        aria-label="Open navigation"
                        onClick={() => setMenuOpen(!menuOpen)}
                    >
                        <span></span>
                        <span></span>
                        <span></span>
                    </button>

                </div>

            </header>

            {/* MOBILE NAVIGATION */}

            <div
                className={
                    menuOpen
                        ? "mobile-menu open"
                        : "mobile-menu"
                }
                id="mobileMenu"
            >

                <Link to="/" onClick={closeMenu}>
                    Home
                </Link>

                <Link to="/pdf-checker" onClick={closeMenu}>
                    PDF Checker
                </Link>

                <Link to="/html-checker" onClick={closeMenu}>
                    HTML Checker
                </Link>

            </div>
        </>
    );
}
