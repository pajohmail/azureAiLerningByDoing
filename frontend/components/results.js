// results.js — Renders analysis results and bounding box overlays

const BBOX_COLORS = [
  "#0078d4", "#107c10", "#ca5010", "#8764b8", "#00b7c3", "#e74856",
];

/**
 * Renders the full AnalysisResponse into the DOM.
 * @param {Object} data - AnalysisResponse from backend
 * @param {HTMLImageElement} imgEl - The displayed preview image
 * @param {HTMLCanvasElement} canvas - Overlay canvas for bounding boxes
 */
export function renderResults(data, imgEl, canvas) {
  renderCaption(data.captions);
  renderTags(data.tags);
  renderObjects(data.objects);
  renderOcr(data.ocr_text);
  renderContentWarning(data.content_flags);
  drawBoundingBoxes(data.objects, data.image_width, data.image_height, imgEl, canvas);
}

function renderCaption(captions) {
  const el = document.getElementById("caption-content");
  if (!captions || captions.length === 0) {
    el.innerHTML = '<p class="empty-state">No description available.</p>';
    return;
  }
  el.innerHTML = captions
    .map(
      (c) => `
      <p class="caption-text">"${escapeHtml(c.text)}"</p>
      <p class="confidence-label">Confidence: ${pct(c.confidence)}</p>
    `
    )
    .join("");
}

function renderTags(tags) {
  const el = document.getElementById("tags-content");
  if (!tags || tags.length === 0) {
    el.innerHTML = '<p class="empty-state">No tags detected.</p>';
    return;
  }
  const items = tags
    .map(
      (t) =>
        `<li class="tag">${escapeHtml(t.name)}<span class="tag__confidence">${pct(t.confidence)}</span></li>`
    )
    .join("");
  el.innerHTML = `<ul class="tags-list">${items}</ul>`;
}

function renderObjects(objects) {
  const el = document.getElementById("objects-content");
  if (!objects || objects.length === 0) {
    el.innerHTML = '<p class="empty-state">No objects detected.</p>';
    return;
  }
  const items = objects
    .map((obj, i) => {
      const color = BBOX_COLORS[i % BBOX_COLORS.length];
      const widthPct = Math.round(obj.confidence * 100);
      return `
        <li class="object-item">
          <span class="object-item__name" style="color:${color}">&#9632; ${escapeHtml(obj.name)}</span>
          <div class="confidence-bar-track" role="progressbar" aria-valuenow="${widthPct}" aria-valuemin="0" aria-valuemax="100" aria-label="${escapeHtml(obj.name)} confidence">
            <div class="confidence-bar-fill" style="width:${widthPct}%;background:${color}"></div>
          </div>
          <span class="object-item__confidence">${pct(obj.confidence)}</span>
        </li>`;
    })
    .join("");
  el.innerHTML = `<ul class="objects-list">${items}</ul>`;
}

function renderOcr(ocrText) {
  const el = document.getElementById("ocr-content");
  if (!ocrText) {
    el.innerHTML = '<p class="empty-state">No text detected in this image.</p>';
    return;
  }
  el.innerHTML = `<pre class="ocr-text">${escapeHtml(ocrText)}</pre>`;
}

function renderContentWarning(flags) {
  const el = document.getElementById("content-warning");
  if (flags && (flags.is_adult || flags.is_racy || flags.is_gory)) {
    el.classList.remove("hidden");
  } else {
    el.classList.add("hidden");
  }
}

/**
 * Draws bounding boxes on the canvas overlay, scaled to the displayed image size.
 */
function drawBoundingBoxes(objects, origWidth, origHeight, imgEl, canvas) {
  if (!objects || objects.length === 0 || !origWidth || !origHeight) {
    canvas.width = 0;
    canvas.height = 0;
    return;
  }

  const displayedW = imgEl.offsetWidth;
  const displayedH = imgEl.offsetHeight;

  canvas.width = displayedW;
  canvas.height = displayedH;

  const scaleX = displayedW / origWidth;
  const scaleY = displayedH / origHeight;

  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, displayedW, displayedH);
  ctx.font = "bold 13px 'Segoe UI', sans-serif";
  ctx.textBaseline = "top";

  objects.forEach((obj, i) => {
    const color = BBOX_COLORS[i % BBOX_COLORS.length];
    const { x, y, w, h } = obj.bounding_box;

    const sx = x * scaleX;
    const sy = y * scaleY;
    const sw = w * scaleX;
    const sh = h * scaleY;

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(sx, sy, sw, sh);

    const label = `${obj.name} ${pct(obj.confidence)}`;
    const textW = ctx.measureText(label).width;
    const padding = 4;

    ctx.fillStyle = color;
    ctx.fillRect(sx, sy - 22, textW + padding * 2, 22);

    ctx.fillStyle = "#ffffff";
    ctx.fillText(label, sx + padding, sy - 20);
  });
}

function pct(confidence) {
  return `${Math.round(confidence * 100)}%`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
