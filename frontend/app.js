// app.js — File upload handling, API fetch, loading/error state management
import { renderResults } from "./components/results.js";

const API_URL = "http://localhost:8000/api/analyze";

const dropZone = document.getElementById("drop-zone");
const fileInput = document.getElementById("file-input");
const previewContainer = document.getElementById("preview-container");
const previewImage = document.getElementById("preview-image");
const bboxCanvas = document.getElementById("bbox-canvas");
const clearBtn = document.getElementById("clear-btn");
const loading = document.getElementById("loading");
const errorBanner = document.getElementById("error-banner");
const errorMessage = document.getElementById("error-message");
const results = document.getElementById("results");

// ── Drag and drop ──
dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("drag-over");
});

dropZone.addEventListener("dragleave", () => dropZone.classList.remove("drag-over"));

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("drag-over");
  const file = e.dataTransfer?.files[0];
  if (file) handleFile(file);
});

dropZone.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    fileInput.click();
  }
});

fileInput.addEventListener("change", () => {
  const file = fileInput.files?.[0];
  if (file) handleFile(file);
});

clearBtn.addEventListener("click", resetUI);

// ── Core flow ──
async function handleFile(file) {
  resetUI();

  const validationError = validateFile(file);
  if (validationError) {
    showError(validationError);
    return;
  }

  showPreview(file);
  showLoading(true);

  try {
    const data = await uploadImage(file);
    showLoading(false);
    showResults(data);
  } catch (err) {
    showLoading(false);
    showError(err.message || "Unexpected error — check the console for details.");
    console.error("[Azure Vision]", err);
  }
}

function validateFile(file) {
  const ALLOWED = ["image/jpeg", "image/png", "image/gif", "image/bmp", "image/webp"];
  const MAX_MB = 10;

  if (!ALLOWED.includes(file.type)) {
    return `Unsupported file type "${file.type}". Please upload a JPEG, PNG, WEBP, GIF, or BMP image.`;
  }
  if (file.size > MAX_MB * 1024 * 1024) {
    return `File is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum allowed size is ${MAX_MB} MB.`;
  }
  if (file.size === 0) {
    return "The selected file is empty.";
  }
  return null;
}

function showPreview(file) {
  const objectUrl = URL.createObjectURL(file);
  previewImage.src = objectUrl;
  previewImage.onload = () => URL.revokeObjectURL(objectUrl);
  dropZone.classList.add("hidden");
  previewContainer.classList.remove("hidden");
}

async function uploadImage(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(API_URL, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const json = await response.json();
      detail = json.detail || detail;
    } catch {
      // response body not JSON — keep HTTP status
    }
    throw new Error(detail);
  }

  return response.json();
}

function showResults(data) {
  results.classList.remove("hidden");
  // Wait for image to be rendered so offsetWidth/Height are correct
  requestAnimationFrame(() => {
    renderResults(data, previewImage, bboxCanvas);
  });
}

// ── State helpers ──
function showLoading(visible) {
  loading.classList.toggle("hidden", !visible);
}

function showError(message) {
  errorMessage.textContent = message;
  errorBanner.classList.remove("hidden");
}

function resetUI() {
  previewContainer.classList.add("hidden");
  dropZone.classList.remove("hidden");
  loading.classList.add("hidden");
  errorBanner.classList.add("hidden");
  results.classList.add("hidden");
  previewImage.src = "";
  fileInput.value = "";
  clearCanvas();
}

function clearCanvas() {
  const ctx = bboxCanvas.getContext("2d");
  ctx.clearRect(0, 0, bboxCanvas.width, bboxCanvas.height);
  bboxCanvas.width = 0;
  bboxCanvas.height = 0;
}
