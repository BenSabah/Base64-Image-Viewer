"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const textarea = document.getElementById("input");
    const lineNumbers = document.getElementById("linenumbers");
    const imagesContainer = document.getElementById("images");

    const goodCountEl = document.getElementById("goodCount");
    const badCountEl = document.getElementById("badCount");
    const pngCountEl = document.getElementById("pngCount");
    const jpgCountEl = document.getElementById("jpgCount");
    const gifCountEl = document.getElementById("gifCount");
    const downloadBtn = document.getElementById("downloadAll");
    const loadSampleBtn = document.getElementById("loadSample");

    let data = [];
    let debounceTimer = null;

    downloadBtn.addEventListener("click", downloadAll);
    if (loadSampleBtn) {
        loadSampleBtn.addEventListener("click", loadSample);
    }

    function loadSample() {
        if (typeof window.SAMPLE_BASE64_DATA !== "string") {
            console.error("Sample data is not available.");
            return;
        }
        textarea.value = window.SAMPLE_BASE64_DATA;
        textarea.scrollTop = 0;
        clearTimeout(debounceTimer);
        updateLineNumbers();
        syncScroll();
        parseInput();
    }

    function updateLineNumbers() {
        const lines = textarea.value.split("\n");
        const fragment = document.createDocumentFragment();

        const inner = document.createElement("div");
        inner.className = "line-numbers-inner";

        lines.forEach((_, i) => {
            const div = document.createElement("div");
            div.textContent = i + 1;
            inner.appendChild(div);
        });

        fragment.appendChild(inner);
        lineNumbers.replaceChildren(fragment);
    }

    function syncScroll() {
        const offset = textarea.scrollTop;
        const inner = lineNumbers.querySelector(".line-numbers-inner");
        if (inner) {
            inner.style.transform = `translateY(${-offset}px)`;
        }
    }

    textarea.addEventListener("scroll", syncScroll);
    textarea.addEventListener("input", () => {
        updateLineNumbers();
        syncScroll();

        // Debounce parsing for optimal performance on large payloads
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(parseInput, 100);
    });

    function parseInput() {
        const lines = textarea.value.split("\n");

        data = lines
            .map((line, index) => {
                const trimmed = line.trim();
                return {
                    index,
                    raw: trimmed,
                    valid: trimmed.length > 0 && /^data:image\//i.test(trimmed),
                };
            })
            .filter((item) => item.raw.length > 0);

        render();
    }

    function getExtension(base64) {
        const match = base64.match(/^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml)/i);
        if (!match) return "png";
        const format = match[1].toLowerCase();
        return format === "jpeg" ? "jpg" : format;
    }

    function render() {
        const fragment = document.createDocumentFragment();
        const counts = {png: 0, jpg: 0, gif: 0};
        let good = 0;
        let bad = 0;

        data.forEach((item) => {
            const block = document.createElement("div");
            block.className = "img-block";

            const label = document.createElement("div");
            label.className = "index-label";
            label.textContent = item.index + 1;

            const card = document.createElement("div");
            card.className = "img-card";

            if (!item.valid) {
                bad++;

                const err = document.createElement("div");
                err.className = "error";
                err.textContent = "Invalid image";

                card.appendChild(err);
            } else {
                const img = document.createElement("img");
                img.src = item.raw;
                img.alt = `Base64 image preview ${item.index + 1}`;
                img.title = `Click to download image ${item.index + 1}`;

                img.addEventListener("click", () => {
                    const ext = getExtension(item.raw);
                    const link = document.createElement("a");
                    link.href = item.raw;
                    link.download = `fromBase64_${item.index + 1}.${ext}`;
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                });

                const ext = getExtension(item.raw);
                counts[ext] = (counts[ext] || 0) + 1;
                good++;

                card.appendChild(img);
            }

            block.appendChild(label);
            block.appendChild(card);
            fragment.appendChild(block);
        });

        imagesContainer.replaceChildren(fragment);

        goodCountEl.textContent = good;
        badCountEl.textContent = bad;
        pngCountEl.textContent = counts.png || 0;
        jpgCountEl.textContent = counts.jpg || 0;
        gifCountEl.textContent = counts.gif || 0;

        downloadBtn.disabled = good === 0;
    }

    async function downloadAll() {
        if (typeof JSZip === "undefined") {
            console.error("JSZip library is missing.");
            return;
        }

        const zip = new JSZip();
        let count = 0;

        data.forEach((item) => {
            if (!item.valid || !item.raw.includes(",")) return;

            const ext = getExtension(item.raw);
            const filename = `fromBase64_${item.index + 1}.${ext}`;
            const parts = item.raw.split(",");

            if (parts.length > 1) {
                zip.file(filename, parts[1], {base64: true});
                count++;
            }
        });

        if (count === 0) return;

        try {
            const content = await zip.generateAsync({type: "blob"});
            const link = document.createElement("a");
            link.href = URL.createObjectURL(content);
            link.download = "base64_images.zip";
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            console.error("Failed to generate zip file:", err);
        }
    }

    // Initial setup execution
    if (!textarea.value.trim() && typeof window.SAMPLE_BASE64_DATA === "string") {
        loadSample();
    } else {
        updateLineNumbers();
        parseInput();
    }
});
