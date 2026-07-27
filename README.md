# Breach

> **See the Evidence. Understand the Story.**

Breach is an AI-powered news intelligence platform that helps people understand world events through evidence rather than headlines.

Instead of displaying hundreds of separate news articles, Breach collects reports from multiple sources, groups them into a single event, analyses them using AI, compares different perspectives, and presents everything on an interactive world map.

Our goal isn't to tell people what to believe.

Our goal is to provide the evidence so they can decide for themselves.

---

# 🌍 Vision

To build the world's most transparent, evidence-first news intelligence platform.

Breach combines AI, data visualisation and source transparency to make understanding complex events easier and more trustworthy.

---

# 🎯 Core Principles

* Evidence before opinion
* Events instead of articles
* Explainable AI
* Multiple perspectives
* Source transparency
* Interactive exploration
* Human-first decision making

---

# ✨ Features

## 🌎 Interactive World Map

The map is the heart of Breach.

* Live event markers
* Heatmaps
* Timeline playback
* Country & city search
* Geographic filters
* Marker clustering
* Real-time updates

---

## 📰 News Intelligence

* Real-time news aggregation
* AI event detection
* Article clustering
* Duplicate removal
* Breaking news detection
* Event categorisation

---

## 📑 Event Intelligence

Each event includes:

* AI-generated summary
* Timeline
* Interactive map location
* Confidence score
* Verification status
* Related events
* Historical updates

---

## 🔍 Evidence Explorer

Every event is backed by available evidence.

Supported evidence includes:

* News articles
* Official statements
* Government releases
* Public documents
* Images
* Videos
* Social media posts
* Public records

---

## ⚖ Source Comparison

Compare reporting from:

* International media
* National media
* Local media
* Independent journalists
* Investigative organisations
* Official sources

Users can quickly identify:

* Common facts
* Reporting differences
* Missing information
* Contradictions

---

## 🤖 AI Intelligence

AI is used to:

* Summarise events
* Extract claims
* Generate timelines
* Compare reporting
* Answer questions
* Recommend related events

---

## 🔎 Smart Search

* Natural language search
* Semantic search
* Related events
* Similar stories
* Advanced filters

---

## 📊 Analytics

* Trending events
* Geographic trends
* Source analytics
* Coverage insights
* Event statistics

---

## 👤 User Features

* Authentication
* Save events
* Follow topics
* Personal dashboard
* Notification preferences

---

# 🏗 Architecture

```text
News Sources
      │
      ▼
News Collection
      │
      ▼
Remove Duplicates
      │
      ▼
Cluster Articles
      │
      ▼
Create Event
      │
      ▼
Extract Claims
      │
      ▼
Collect Evidence
      │
      ▼
Compare Sources
      │
      ▼
Generate AI Summary
      │
      ▼
Publish to Interactive Map
```

---

# 🤖 AI Stack

Breach does **not train foundation AI models**.

Instead, it orchestrates specialised open-source AI models.

| Task                     | Model       |
| ------------------------ | ----------- |
| Summarisation            | Qwen 3      |
| Claim Extraction         | Qwen 3      |
| Event Explanation        | Qwen 3      |
| Source Comparison        | gpt-oss-20B |
| Named Entity Recognition | GLiNER      |
| Semantic Search          | BGE-M3      |
| OCR                      | PaddleOCR   |
| Speech-to-Text           | Whisper     |
| Object Detection         | YOLOv11     |

---

# ⚙ Tech Stack

## Frontend

* React
* Vite
* JavaScript
* Tailwind CSS
* MapLibre GL JS

## Backend

* Node.js
* Express.js
* Socket.IO

## Database

* MongoDB
* Redis

## AI

* Qwen 3
* gpt-oss-20B
* GLiNER
* BGE-M3
* PaddleOCR
* Whisper
* YOLOv11
* Ollama (Local Inference)

## Search

* OpenSearch (Planned)

---

# 📁 Project Structure

```text
breach/
│
├── frontend/
├── backend/
├── ai/
├── docs/
├── scripts/
│
├── docker-compose.yml
├── README.md
├── LICENSE
└── .gitignore
```

---

# 🔄 AI Processing Pipeline

```text
News Articles
      │
      ▼
GLiNER
Extract entities
      │
      ▼
Qwen 3
Extract claims
      │
      ▼
Qwen 3
Generate summary
      │
      ▼
gpt-oss-20B
Compare reporting
      │
      ▼
BGE-M3
Generate embeddings
      │
      ▼
MongoDB + Redis
Store processed event
      │
      ▼
Interactive Map
```

---

# 👤 User Flow

```text
Open Breach
      │
      ▼
Interactive World Map
      │
      ▼
Search or Select Event
      │
      ▼
Event Overview
      │
      ├── AI Summary
      ├── Timeline
      ├── Evidence
      ├── Source Comparison
      ├── Verification
      ├── Related Events
      └── AI Assistant
      │
      ▼
Save • Share • Follow
```

---

# 🚀 Future Enhancements

* OpenSearch integration
* AI-powered recommendations
* Advanced visual analytics
* AI-generated event timelines
* Image and video verification
* Mobile application
* Public API
* Multi-language support

---

# 📌 Project Status

🚧 **Actively under development.**

Breach is currently being built as a modern AI-powered news intelligence platform focused on transparency, evidence and explainable AI.

---

# 👨‍💻 Author

**Granth Gupta**

---

# 📄 License

This project is licensed under the **MIT License**.
