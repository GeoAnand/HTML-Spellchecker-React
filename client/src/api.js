// Base URL of the Express spell-check backend.
// Production: VITE_API_URL (Render). Dev: empty, so Vite's proxy handles it.
const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export function apiUrl(path) {
    return `${API_BASE}${path}`;
}

// Parse a fetch Response as JSON without crashing on empty / non-JSON bodies.
export async function readJson(response) {
    const text = await response.text();

    if (!text) {
        throw new Error(
            response.ok
                ? "The spell-check server returned an empty response."
                : `The spell-check server is unavailable (HTTP ${response.status}). It may be waking up — please try again in a moment.`
        );
    }

    try {
        return JSON.parse(text);
    } catch {
        throw new Error(
            `The spell-check server returned an unexpected response (HTTP ${response.status}). Please try again in a moment.`
        );
    }
}
