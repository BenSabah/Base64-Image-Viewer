"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const VALID_IMAGE_RE = /^data:image\//i;
    const IMAGE_FORMAT_RE = /^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml)/i;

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

    const lineNumbersInner = document.createElement("div");
    lineNumbersInner.className = "line-numbers-inner";
    lineNumbers.replaceChildren(lineNumbersInner);

    let data = [];
    let goodCount = 0;
    let lastLineCount = 0;
    let debounceTimer = null;
    let isZipping = false;

    downloadBtn.addEventListener("click", downloadAll);
    if (loadSampleBtn) {
        loadSampleBtn.addEventListener("click", loadSample);
    }

    imagesContainer.addEventListener("click", (event) => {
        const img = event.target.closest("img[data-pos]");
        if (!img) return;
        const item = data[Number(img.dataset.pos)];
        if (!item || !item.valid) return;
        triggerDownload(item.raw, `fromBase64_${item.index + 1}.${item.ext}`);
    });

    function triggerDownload(href, filename) {
        const link = document.createElement("a");
        link.href = href;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
    }

    function countLines(text) {
        let count = 1;
        let idx = -1;
        while ((idx = text.indexOf("\n", idx + 1)) !== -1) {
            count++;
        }
        return count;
    }

    function extractExtension(base64) {
        const match = IMAGE_FORMAT_RE.exec(base64);
        if (!match) return "png";
        const format = match[1].toLowerCase();
        return format === "jpeg" ? "jpg" : format;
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
        const lineCount = countLines(textarea.value);
        if (lineCount === lastLineCount) return;

        if (lineCount > lastLineCount) {
            const fragment = document.createDocumentFragment();
            for (let i = lastLineCount + 1; i <= lineCount; i++) {
                const div = document.createElement("div");
                div.textContent = i;
                fragment.appendChild(div);
            }
            lineNumbersInner.appendChild(fragment);
        } else {
            while (lineNumbersInner.childElementCount > lineCount) {
                lineNumbersInner.lastElementChild.remove();
            }
        }

        lastLineCount = lineCount;
    }

    function syncScroll() {
        lineNumbersInner.style.transform = `translate3d(0, ${-textarea.scrollTop}px, 0)`;
    }

    textarea.addEventListener("scroll", syncScroll, {passive: true});
    textarea.addEventListener("input", () => {
        updateLineNumbers();
        syncScroll();

        // Debounce parsing for optimal performance on large payloads
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(parseInput, 100);
    });

    function parseInput() {
        const text = textarea.value;
        const nextData = [];
        let start = 0;
        let lineIndex = 0;

        while (start <= text.length) {
            const end = text.indexOf("\n", start);
            const rawLine = end === -1 ? text.slice(start) : text.slice(start, end);
            const trimmed = rawLine.trim();

            if (trimmed.length > 0) {
                const valid = VALID_IMAGE_RE.test(trimmed);
                nextData.push({
                    index: lineIndex,
                    raw: trimmed,
                    valid,
                    ext: valid ? extractExtension(trimmed) : "png",
                });
            }

            if (end === -1) break;
            start = end + 1;
            lineIndex++;
        }

        data = nextData;
        render();
    }

    function render() {
        const fragment = document.createDocumentFragment();
        const counts = {png: 0, jpg: 0, gif: 0};
        let good = 0;
        let bad = 0;

        for (let pos = 0; pos < data.length; pos++) {
            const item = data[pos];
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
                img.decoding = "async";
                img.loading = "lazy";
                img.dataset.pos = String(pos);

                if (item.ext in counts) {
                    counts[item.ext]++;
                }
                good++;

                card.appendChild(img);
            }

            block.appendChild(label);
            block.appendChild(card);
            fragment.appendChild(block);
        }

        imagesContainer.replaceChildren(fragment);

        goodCount = good;
        goodCountEl.textContent = good;
        badCountEl.textContent = bad;
        pngCountEl.textContent = counts.png;
        jpgCountEl.textContent = counts.jpg;
        gifCountEl.textContent = counts.gif;

        if (!isZipping) {
            downloadBtn.disabled = good === 0;
        }
    }

    async function downloadAll() {
        if (isZipping || typeof JSZip === "undefined") {
            if (typeof JSZip === "undefined") {
                console.error("JSZip library is missing.");
            }
            return;
        }

        const zip = new JSZip();
        let count = 0;

        for (let i = 0; i < data.length; i++) {
            const item = data[i];
            if (!item.valid) continue;

            const commaIndex = item.raw.indexOf(",");
            if (commaIndex === -1 || commaIndex === item.raw.length - 1) continue;

            const filename = `fromBase64_${item.index + 1}.${item.ext}`;
            zip.file(filename, item.raw.slice(commaIndex + 1), {base64: true});
            count++;
        }

        if (count === 0) return;

        isZipping = true;
        downloadBtn.disabled = true;

        let objectUrl = null;
        try {
            const content = await zip.generateAsync({type: "blob"});
            objectUrl = URL.createObjectURL(content);
            triggerDownload(objectUrl, "base64_images.zip");
        } catch (err) {
            console.error("Failed to generate zip file:", err);
        } finally {
            if (objectUrl) {
                const urlToRevoke = objectUrl;
                setTimeout(() => URL.revokeObjectURL(urlToRevoke), 1000);
            }
            isZipping = false;
            downloadBtn.disabled = goodCount === 0;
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
