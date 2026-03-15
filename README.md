# Azure AI Vision Demo

> AI-900 portfolio project — demonstrates Azure Computer Vision v3.2
> Built by P-A Johansson · Published at [ai-arne.se](https://ai-arne.se)

Upload an image and instantly see:
- **AI-generated caption** with confidence score
- **Tags** sorted by confidence
- **Detected objects** with bounding box overlays on the image
- **OCR** — extracted text from the image
- **Content moderation** flags (adult / racy / gory)

---

## Architecture

```
Browser (Vanilla JS)
  └─► FastAPI backend (Python 3.11+)
        └─► Azure Computer Vision v3.2
              ├─ /analyze  (tags, description, objects, adult)
              └─ /ocr      (text extraction)
```

Image bytes are sent directly to the CV API — no Blob Storage required.

---

## Prerequisites

- Python 3.11+
- An Azure subscription (free tier works)
- A Live Server extension (VS Code) or any static file server for the frontend

---

## Step 1 — Create Azure Resources

### 1.1 — Sign in to Azure Portal

Go to [portal.azure.com](https://portal.azure.com) and sign in.

### 1.2 — Create a Resource Group

1. Search for **"Resource groups"** → **Create**
2. Fill in:
   - **Subscription:** your subscription
   - **Resource group name:** `rg-ai-vision-demo`
   - **Region:** `Sweden Central` (or nearest to you)
3. Click **Review + create** → **Create**

### 1.3 — Create an Azure AI Services resource

> Azure AI Services gives you access to Computer Vision under a single key.

1. Search for **"Azure AI services"** → **Create**
2. Fill in:
   - **Subscription:** your subscription
   - **Resource group:** `rg-ai-vision-demo`
   - **Region:** `Sweden Central`
   - **Name:** `cv-ai-vision-demo` *(must be globally unique)*
   - **Pricing tier:** `Free F0` *(20 calls/min, 5000/month)* or `Standard S1`
3. Accept the Responsible AI notice → **Review + create** → **Create**
4. Wait for deployment (~1 minute)

### 1.4 — Copy endpoint and key

1. Open the resource → **Keys and Endpoint** (left sidebar)
2. Copy:
   - **Endpoint** — looks like `https://cv-ai-vision-demo.cognitiveservices.azure.com/`
   - **KEY 1** — 32-character hex string

---

## Step 2 — Configure the project

```bash
# Clone / enter the project
cd one/

# Copy environment template
cp .env.example .env
```

Edit `.env`:
```
AZURE_CV_ENDPOINT=https://cv-ai-vision-demo.cognitiveservices.azure.com/
AZURE_CV_KEY=your-key-here
MAX_FILE_SIZE_MB=10
ALLOWED_ORIGINS=http://localhost:5500,http://127.0.0.1:5500
```

---

## Step 3 — Run the backend

```bash
cd one/

# Create virtual environment
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r backend/requirements.txt

# Start the API server
uvicorn backend.main:app --reload --port 8000
```

Verify: open [http://localhost:8000/api/health](http://localhost:8000/api/health) — should return `{"status":"ok"}`.

Interactive API docs: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## Step 4 — Run the frontend

Open `frontend/index.html` with **VS Code Live Server** (default port 5500):

1. Right-click `frontend/index.html` → **Open with Live Server**
2. Browser opens at `http://127.0.0.1:5500/frontend/`

Or use any static server:
```bash
cd frontend/
python -m http.server 5500
```

---

## Step 5 — Test

| Test case | Expected result |
|---|---|
| Photo with objects (e.g. a street scene) | Bounding boxes drawn on image, objects listed |
| Document / screenshot with text | OCR tab shows extracted text |
| Image with no text | OCR shows "No text detected" |
| File > 10 MB | Error: file too large |
| PDF or non-image file | Error: unsupported file type |
| `GET /api/health` | `{"status": "ok"}` |

---

## Project structure

```
one/
├── .env.example              # Environment variable template
├── .gitignore
├── README.md
├── backend/
│   ├── main.py               # FastAPI app + CORS middleware
│   ├── config.py             # pydantic-settings configuration
│   ├── requirements.txt
│   ├── routers/
│   │   └── vision.py         # POST /api/analyze, GET /api/health
│   ├── services/
│   │   └── azure_vision.py   # Azure CV API calls (bytes direct)
│   └── models/
│       └── schemas.py        # Pydantic response models
└── frontend/
    ├── index.html
    ├── style.css
    ├── app.js                # Drag-and-drop, fetch, state management
    └── components/
        └── results.js        # Renders tags, objects, OCR, bounding boxes
```

---

## API reference

### `POST /api/analyze`

**Request:** `multipart/form-data` with field `file` (image)

**Response:**
```json
{
  "image_width": 1920,
  "image_height": 1080,
  "captions": [{ "text": "a cat sitting on a chair", "confidence": 0.94 }],
  "tags": [{ "name": "cat", "confidence": 0.99 }, ...],
  "objects": [{
    "name": "cat",
    "confidence": 0.91,
    "bounding_box": { "x": 120, "y": 80, "w": 300, "h": 250 }
  }],
  "ocr_text": null,
  "content_flags": {
    "is_adult": false, "is_racy": false, "is_gory": false,
    "adult_score": 0.01, "racy_score": 0.02, "gore_score": 0.0
  }
}
```

### `GET /api/health`

Returns `{"status": "ok"}` — used for uptime checks.

---

## Azure service limits (Free tier F0)

| Limit | Value |
|---|---|
| Calls per minute | 20 |
| Calls per month | 5,000 |
| Max image size | 4 MB (API limit) |
| Supported formats | JPEG, PNG, GIF, BMP, WEBP |

> For portfolio/demo use the free tier is more than sufficient.

---

## Technologies used

| Layer | Technology |
|---|---|
| AI Service | Azure Computer Vision v3.2 |
| Backend | Python + FastAPI + pydantic-settings |
| Frontend | Vanilla HTML/CSS/JavaScript (ES modules) |
| Canvas | HTML5 Canvas API (bounding box overlay) |

---

## Clean up Azure resources

To avoid charges after the demo, delete the resource group:

```
Azure Portal → Resource groups → rg-ai-vision-demo → Delete resource group
```
