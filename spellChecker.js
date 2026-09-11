const fs = require("fs");
const path = require("path");
const nspell = require("nspell");


// ============================================================
// DICTIONARIES
// ============================================================

let spellUS = null;
let spellGB = null;

let dictionariesReady = false;


// ============================================================
// CUSTOM DICTIONARY
// ============================================================

const customDictionary = new Set();

const dictionaryPath = path.join(
    __dirname,
    "custom-dictionary.txt"
);


function loadCustomDictionary() {

    customDictionary.clear();

    if (!fs.existsSync(dictionaryPath)) {
        return;
    }

    const words = fs
        .readFileSync(dictionaryPath, "utf8")
        .split(/\r?\n/)
        .map(word => word.trim().toLowerCase())
        .filter(Boolean);

    words.forEach(word => {
        customDictionary.add(word);
    });

    console.log(
        `Loaded ${customDictionary.size} custom words`
    );
}


loadCustomDictionary();


// ============================================================
// AUTO RELOAD CUSTOM DICTIONARY
// ============================================================

fs.watchFile(
    dictionaryPath,
    { interval: 1000 },
    () => {

        loadCustomDictionary();

        console.log(
            "Custom dictionary reloaded"
        );

    }
);


// ============================================================
// TEMPORARY IGNORED WORDS
// ============================================================

const ignoredWords = new Set();


function addIgnoredWord(word) {

    if (!word) {
        return;
    }

    const normalized =
        word
            .trim()
            .toLowerCase();

    ignoredWords.add(normalized);

    console.log(
        `Ignored word: ${word}`
    );
}


// ============================================================
// LOAD ESM DICTIONARIES
// ============================================================

const dictionariesReadyPromise = (async () => {

    try {

        /*
         * dictionary-en and dictionary-en-gb
         * are ESM packages.
         *
         * Dynamic import() allows us to use them
         * from our existing CommonJS application.
         */

        const usModule =
            await import("dictionary-en");

        const gbModule =
            await import("dictionary-en-gb");


        const dictionaryUS =
            usModule.default;


        const dictionaryGB =
            gbModule.default;


        if (!dictionaryUS) {

            throw new Error(
                "US dictionary could not be loaded."
            );

        }


        if (!dictionaryGB) {

            throw new Error(
                "British dictionary could not be loaded."
            );

        }


        /*
         * nspell expects:
         *
         * {
         *     aff: Buffer,
         *     dic: Buffer
         * }
         */

        spellUS =
            nspell(dictionaryUS);


        spellGB =
            nspell(dictionaryGB);


        dictionariesReady = true;


        console.log(
            "US English dictionary loaded"
        );


        console.log(
            "British English dictionary loaded"
        );


        console.log(
            "Spell checker ready"
        );


    }
    catch (error) {

        console.error(
            "=================================="
        );

        console.error(
            "DICTIONARY LOAD ERROR"
        );

        console.error(error);

        console.error(
            "=================================="
        );

        throw error;

    }

})();


// ============================================================
// SPELL CHECK
// ============================================================

async function checkSpelling(cells) {

    /*
     * Wait until both dictionaries are ready.
     */

    await dictionariesReadyPromise;


    if (
        !dictionariesReady ||
        !spellUS ||
        !spellGB
    ) {

        throw new Error(
            "Spell checker dictionaries are not ready."
        );

    }


    const mistakes = {};


    // ========================================================
    // CHECK EACH TD
    // ========================================================

    cells.forEach(cell => {

        if (!cell.text) {
            return;
        }


        /*
         * Extract words while preserving
         * original spelling.
         *
         * Examples:
         *
         * vessel
         * owner's
         * charter-party
         * redelivery
         */

        const words =
            cell.text.match(
                /[A-Za-z]+(?:['’-][A-Za-z]+)*/g
            );


        if (!words) {
            return;
        }


        words.forEach(originalWord => {

            const cleanWord =
                originalWord.trim();


            // =================================================
            // VERY SHORT WORDS
            // =================================================

            if (
                cleanWord.length <= 1
            ) {

                return;

            }


            const normalized =
                cleanWord.toLowerCase();


            // =================================================
            // CUSTOM DICTIONARY
            // =================================================

            if (
                customDictionary.has(
                    normalized
                )
            ) {

                return;

            }


            // =================================================
            // TEMPORARY IGNORE
            // =================================================

            if (
                ignoredWords.has(
                    normalized
                )
            ) {

                return;

            }


            // =================================================
            // ALL CAPS
            //
            // LNG
            // BIMCO
            // IMO
            // NOR
            // etc.
            // =================================================

            if (
                /^[A-Z]{2,}$/.test(
                    cleanWord
                )
            ) {

                return;

            }


            // =================================================
            // CHECK US ENGLISH
            // =================================================

            const validUS =
                spellUS.correct(
                    normalized
                );


            // =================================================
            // CHECK BRITISH ENGLISH
            // =================================================

            const validGB =
                spellGB.correct(
                    normalized
                );


            /*
             * ACCEPT IF EITHER LANGUAGE
             * RECOGNIZES THE WORD.
             *
             * color  -> US ✓
             * colour -> GB ✓
             * organize -> US ✓
             * organise -> GB ✓
             */

            if (
                validUS ||
                validGB
            ) {

                return;

            }


            // =================================================
            // NEW SPELLING ERROR
            // =================================================

            if (
                !mistakes[normalized]
            ) {


                const suggestionsUS =
                    spellUS.suggest(
                        normalized
                    );


                const suggestionsGB =
                    spellGB.suggest(
                        normalized
                    );


                /*
                 * Combine suggestions from
                 * both dictionaries.
                 */

                const suggestions = [
                    ...suggestionsUS,
                    ...suggestionsGB
                ]
                .filter(
                    (suggestion, index, array) =>
                        array.indexOf(
                            suggestion
                        ) === index
                )
                .slice(0, 5);


                mistakes[normalized] = {

                    word: cleanWord,

                    count: 0,

                    suggestions:

                        suggestions,

                    locations: []

                };

            }


            // =================================================
            // COUNT OCCURRENCE
            // =================================================

            mistakes[normalized]
                .count++;


            // =================================================
            // STORE TD LOCATION
            // =================================================

            mistakes[normalized]
                .locations
                .push({

                    html: cell.html,

                    text: cell.text,

                    line:
                        cell.line || null

                });


        });

    });


    return Object.values(
        mistakes
    );

}


// ============================================================
// EXPORTS
// ============================================================

module.exports =
    checkSpelling;


module.exports.addIgnoredWord =
    addIgnoredWord;