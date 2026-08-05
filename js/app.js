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

    let data = [];

    downloadBtn.addEventListener("click", downloadAll);

    function updateLineNumbers() {
        const lines = textarea.value.split("\n");
        lineNumbers.innerHTML = "";

        const inner = document.createElement("div");
        inner.className = "line-numbers-inner";

        lines.forEach((_, i) => {
            const div = document.createElement("div");
            div.textContent = i + 1;
            inner.appendChild(div);
        });

        lineNumbers.appendChild(inner);
    }

    function sync() {
        const offset = textarea.scrollTop;
        const inner = lineNumbers.querySelector(".line-numbers-inner");
        if (inner) inner.style.transform = `translateY(${-offset}px)`;
    }

    textarea.addEventListener("scroll", sync);
    textarea.addEventListener("input", () => {
        updateLineNumbers();
        sync();
        parseInput();
    });

    function parseInput() {
        const lines = textarea.value.split("\n");

        data = lines
            .map((line, index) => {
                const trimmed = line.trim();
                return {
                    index,
                    raw: trimmed,
                    valid: trimmed.length > 0 && trimmed.startsWith("data:image"),
                };
            })
            .filter((item) => item.raw.length > 0);

        render();
    }

    function getExtension(base64) {
        const match = base64.match(/^data:image\/(png|jpeg|jpg|gif)/);
        if (!match) return "png";
        return match[1] === "jpeg" ? "jpg" : match[1];
    }

    function render() {
        imagesContainer.innerHTML = "";

        let counts = { png: 0, jpg: 0, gif: 0 };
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
                img.title = `Click to download image ${item.index + 1}`;

                img.addEventListener("click", () => {
                    const ext = getExtension(item.raw);
                    const a = document.createElement("a");
                    a.href = item.raw;
                    a.download = `fromBase64_${item.index + 1}.${ext}`;
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                });

                const ext = getExtension(item.raw);
                counts[ext] = (counts[ext] || 0) + 1;
                good++;

                card.appendChild(img);
            }

            block.appendChild(label);
            block.appendChild(card);
            imagesContainer.appendChild(block);
        });

        goodCountEl.textContent = good;
        badCountEl.textContent = bad;
        pngCountEl.textContent = counts.png || 0;
        jpgCountEl.textContent = counts.jpg || 0;
        gifCountEl.textContent = counts.gif || 0;

        downloadBtn.disabled = good === 0;
    }

    async function downloadAll() {
        const zip = new JSZip();

        let count = 0;

        data.forEach((item) => {
            if (!item.valid) return;

            const ext = getExtension(item.raw);
            const filename = `fromBase64_${item.index + 1}.${ext}`;

            const base64Data = item.raw.split(",")[1];
            zip.file(filename, base64Data, { base64: true });

            count++;
        });

        if (count === 0) return;

        const content = await zip.generateAsync({ type: "blob" });

        const a = document.createElement("a");
        a.href = URL.createObjectURL(content);
        a.download = "base64_images.zip";
        document.body.appendChild(a);
        a.click();
        a.remove();
    }

    // Initial setup call
    updateLineNumbers();
    parseInput();
});
