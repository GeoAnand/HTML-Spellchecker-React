import React from "react";
import { Routes, Route } from "react-router-dom";

import Home from "./pages/Home.jsx";
import HtmlChecker from "./pages/HtmlChecker.jsx";
import PdfChecker from "./pages/PdfChecker.jsx";
import Digitizer from "./pages/Digitizer.jsx";

export default function App() {

    return (
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/html-checker" element={<HtmlChecker />} />
            <Route path="/pdf-checker" element={<PdfChecker />} />
            <Route path="/digitizer" element={<Digitizer />} />
        </Routes>
    );
}
