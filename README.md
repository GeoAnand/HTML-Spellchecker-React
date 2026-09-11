# SpellCheck Pro — React Client

This project has two parts:

- **Backend** (`server.js`, `spellChecker.js`) — unchanged Express API.
  Serves `/scan`, `/dictionary/ignore`, `/dictionary/add`.
- **client/** — the original `public/*.html` pages, rebuilt as React
  (Vite) components with the exact same UI and functionality:
  - `Home.jsx` ← `index.html`
  - `HtmlChecker.jsx` ← `html-checker.html` + `script.js` + `js/script.js`
  - `PdfChecker.jsx` ← `pdf-checker.html`
  - `Navbar.jsx` / `Footer.jsx` ← shared header/footer + `js/home.js`
    mobile-menu logic
  - `styles/style.css`, `styles/checker.css` ← original stylesheets,
    copied over unchanged

## Running it

**1. Start the backend (port 3000):**

```bash
npm install
npm start
```

**2. Start the React client (port 5173):**

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite dev server proxies `/scan` and
`/dictionary/*` requests to `http://localhost:3000`, so the React app
talks to the same backend the original static site used.

## Building for production

```bash
cd client
npm run build
```

This outputs static files to `client/dist`, which you can serve
however you like (e.g. point Express's `express.static` at that
folder instead of `public`, or host it separately behind a proxy to
the API).
