const express = require("express");
const cors = require("cors");
const cheerio = require("cheerio");

// const checkSpelling = require("./spellChecker");
const spellChecker = require("./spellChecker");

const app = express();


app.use(cors());

app.use(express.json({limit:"10mb"}));


app.use(express.static("public"));

// tr

app.post("/scan", async (req, res) => {

    console.log("Scan request received");

    try {

        const html =
            req.body.html || "";


        const $ = cheerio.load(html);


        $("script").remove();
        $("style").remove();


        const cells = [];


        $("td").each(function(index) {

            cells.push({

                id: index,

                html: $.html(this),

                text: $(this)
                    .text()
                    .trim()

            });

        });


        const result =
            await spellChecker(cells);


        res.json(result);

    }
    catch (error) {

        console.log(
            "=================================="
        );

        console.log(
            "SCAN ERROR"
        );

        console.log(error);

        console.log(error.stack);

        console.log(
            "=================================="
        );


        res.status(500).json({

            error: error.message

        });

    }

});


// content add button

app.post("/dictionary/ignore",(req,res)=>{


    const word=req.body.word;


    spellChecker.addIgnoredWord(word);


    res.json({

        success:true

    });


});

// API for permanent dictionary:
const fs = require("fs");

app.post("/dictionary/add", (req, res) => {

    const word = (req.body.word || "").trim();

    if (!word) {
        return res.json({
            success: false
        });
    }

    fs.appendFileSync(
        "custom-dictionary.txt",
        word + "\n"
    );

    res.json({
        success: true
    });

});








// app.listen(3000,()=>{

//     console.log(
//         "Server running on http://localhost:3000"
//     );

// });

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});