# Base64 Image Viewer

A lightweight, client-side web app to preview, validate, and batch-download Base64-encoded images (`data:image/...`) directly in the browser.

**Live App:** [bensabah.com/Base64-Image-Viewer](https://www.bensabah.com/Base64-Image-Viewer/)

## Features

- **Line-numbered editor:** Paste one Base64 image data URI per line with synchronized scrolling and debounced live parsing.
- **Validation & format counters:** Tracks `Good` and `Bad` lines alongside `PNG`, `JPG`, and `GIF` counts (also supports `WebP` and `SVG` data URIs).
- **Single-image download:** Click any preview card to download it as `fromBase64_<line>.<ext>`.
- **Batch ZIP download:** Bundle all valid images into `base64_images.zip` entirely client-side via [JSZip](https://stuk.github.io/jszip/).

## Usage

1. Open [index.html](index.html) locally or visit the live site—the 4 sample lines from [`data/sample.js`](data/sample.js) load automatically on startup.
2. Paste your own `data:image/...;base64,...` strings (one per line) into the input box, or click **Load Sample** in the header anytime to restore the samples.
3. Click an individual preview to save a single image, or click **Download All** to export a ZIP archive.
