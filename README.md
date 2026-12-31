<div align="center">

# QTS Growth Compass / 成長羅盤

*A bilingual (繁體中文 / English) 280-day personal-growth learning platform for secondary-school students.*

[![Open Public Preview](https://img.shields.io/badge/Launch-Public_Preview-0f8f8c?style=for-the-badge)](https://kelvinchan324.github.io/personal-growth-compass/)
[![Pages deployment](https://github.com/Kelvinchan324/personal-growth-compass/actions/workflows/pages.yml/badge.svg)](https://github.com/Kelvinchan324/personal-growth-compass/actions/workflows/pages.yml)
![Curriculum](https://img.shields.io/badge/Curriculum-280_Daily_Lessons-1e3a5f)
![Stack](https://img.shields.io/badge/Stack-Python_Stdlib_%2B_Vanilla_JS_%2B_SQLite-2563eb)

<br/>

[![QTS Growth Compass Home Dashboard](docs/screenshots/home.png)](https://kelvinchan324.github.io/personal-growth-compass/)

**Click above to try the live browser preview at [kelvinchan324.github.io/personal-growth-compass](https://kelvinchan324.github.io/personal-growth-compass/)!**

</div>

---

## What Is QTS Growth Compass?

**QTS Growth Compass (成長羅盤)** helps secondary-school students spend **8–12 minutes a day** building emotional awareness, self-regulation, empathy, teamwork, resilience, and life-planning habits through everyday school and family stories.

Rather than grading students or labeling personalities, every lesson invites learners to read a relatable scenario, play two quick interactive challenges, pick one practical real-life action, and optionally jot down a private discovery.

> [!NOTE]
> **Educational Prototype & Safeguarding Notice**  
> This is an educational prototype, **not** a clinical or mental-health screening service. It never diagnoses conditions, ranks students, or assigns fixed personality types or careers. Private reflections stay strictly with the student — linked parent dashboards only show high-level participation progress.

---

## Visual Tour of the Platform

### 1. 280-Day Seven-Stage Growth Journey
Seven 40-day stages (`280` authored bilingual lessons and `560` interactive challenges using **choice**, **ordering**, **matching**, and **choose-two** formats) with live keyword/day search and stage filtering:

| 280-Day Journey &amp; Searchable Curriculum | My Field Guide &amp; Private Discovery Notebook |
| :---: | :---: |
| ![280-Day Journey Map](docs/screenshots/journey.png) | ![My Field Guide and Private Discovery Notebook](docs/screenshots/compass.png) |
| **7 Stages:** Emotional Awareness · Pause &amp; Regulate · Strengths · Empathy · Teamwork · Resilience · Habits | *"My discoveries, not my labels"* — stage participation cards &amp; private student reflection notes |

### 2. Wellbeing, Life Planning &amp; Companion Storytelling

| Wellbeing &amp; Life-Planning Explorations (21 Activities) | Mochi &amp; Sunny Companion Story (7 Chapters) |
| :---: | :---: |
| ![Wellbeing and Life Planning](docs/screenshots/wellbeing.png) | ![Mochi and Sunny Companions](docs/screenshots/companions.png) |
| Guided explorations across **Physical Care**, **Mental Wellbeing**, **Social Connection**, and **Life Planning** (subject choices, time, pathways) | **Mochi (糯米)** and **Sunny (陽陽)** grow purely through participation and story choices (`Care` / `Explore` / `Create`), never mental-health scores |

---

## Try the Public Preview Now

Open **[https://kelvinchan324.github.io/personal-growth-compass/](https://kelvinchan324.github.io/personal-growth-compass/)** — it runs 100% locally inside your browser (no server upload; press **Reset** anytime to clear demo progress). Use any of the fictional sample families below to test both **Student** and **Linked Parent** views:

| Role | Username | Password | What You Can Explore |
| :--- | :--- | :--- | :--- |
| **Student** | `QTS-2401` or `QTS-2402` | `growth` | Full 280-day lessons, 21 reflection &amp; life-planning activities, private notebook, Mochi &amp; Sunny chapters, optional interest-based classroom buddies |
| **Linked Parent** | `PARENT-2401` or `PARENT-2402` | `growth` | Read-only view of linked child's participation milestones — private student reflections and wellbeing answers are never exposed |

---

## Key Capabilities &amp; Privacy Design

- **Complete 280-Day Bilingual Curriculum:** 280 distinct Traditional Chinese &amp; English lessons (40 per stage) + 560 interactive mini-challenges (`choice`, `order`, `match`, `pick`).
- **21 Self-Exploration &amp; Life-Planning Activities:** Optional reflection check-ins and realistic subject/pathway scenarios where students may skip any personal question.
- **Privacy-Preserving Family Accounts:** Linked parents see participation counts and lesson progress, never private reflections or individual wellbeing answers.
- **Companion Growth Without Gamified Pressure:** Mochi &amp; Sunny unlock 7 story chapters and 3 endings purely from participation and story choices — skipping questions or taking days off never penalizes companions.
- **Optional Classroom Buddy Discovery:** Opt-in, mutual-consent classmate matching based strictly on shared hobbies and learning preferences (never stress or personality answers).
- **Zero-Dependency Local Backend:** Standard-library Python HTTP server with SQLite persistence, salted PBKDF2 (`600,000` iterations) password hashes, HttpOnly SameSite cookies, and CSRF/Origin checks.

---

## System Architecture &amp; Repository Structure

```mermaid
flowchart LR
    B["Browser SPA<br/>(web/index.html, styles/, js/)"] -->|Local Server Mode| S["Python HTTP + REST API<br/>(backend/server.py, daily.py, companions.py)"]
    S --> DB[("SQLite DB<br/>data/growth.sqlite3")]
    S --> C["Bilingual Catalogues<br/>(content/*.json · 280 Lessons)"]
    B -->|GitHub Pages Preview| D["Browser-Local Adapter<br/>(web/js/static-demo.js)"]
    D --> C
```

```text
personal-growth-compass/
├── README.md                          # Project overview, visual tour & quickstart
├── server.py                          # Root CLI launcher (`python server.py`)
├── backend/                           # Zero-dependency Python server & APIs
│   ├── server.py                      # HTTP server, SQLite accounts, family links & sessions
│   ├── daily.py                       # 280-day lesson loader & completion validator
│   └── companions.py                  # Mochi & Sunny story gates and progression logic
├── web/                               # Frontend SPA (zero build step)
│   ├── index.html                     # Main shell & view templates
│   ├── styles/                        # styles.css, daily.css, static-demo.css
│   ├── js/                            # app, accounts, daily, daily-utils, wellbeing, companions, social, static-demo
│   └── assets/                        # family.svg, wellbeing.svg
├── content/                           # Authored bilingual JSON catalogues
│   ├── daily-lessons.json             # Manifest of the 7 daily unit files
│   ├── daily-unit-1.json … 7.json     # All 280 bilingual daily lessons (40 per unit)
│   ├── activities.json                # 14 wellbeing & self-exploration activities
│   ├── life-planning.json             # 7 life-planning scenario activities
│   └── companions.json                # 7 Mochi & Sunny chapters + 3 endings
├── tests/                             # Automated backend, privacy & catalogue tests
│   ├── test_server.py                 # 11 integration & privacy tests (isolated temp DB)
│   ├── test_daily_utils.cjs           # 280-lesson integrity, search & draft-book tests
│   └── preview_completion.py          # Disposable synthetic QA runner (39/280 & 279/280 states)
├── docs/
│   ├── DEPLOYMENT.md                  # Public preview vs. school deployment checklist
│   └── screenshots/                   # Live UI screenshots featured in this README
├── data/                              # Local SQLite database directory (Git-ignored)
└── .github/workflows/pages.yml        # Automated GitHub Pages preview deployment
```

---

## Run Locally &amp; Test

**Requirements:** Python 3.10+ (standard library only — no `pip install` needed). Node.js 18+ is only required for running the JavaScript catalogue test.

### Start the Full Local Server
```bash
git clone https://github.com/Kelvinchan324/personal-growth-compass.git
cd personal-growth-compass
python server.py
```
Open **http://127.0.0.1:8799** and sign in with a sample family (`QTS-2401` / `PARENT-2401`, password `growth`). The first run initializes `data/growth.sqlite3` (ignored by Git).

### Create &amp; Link School-Managed Accounts
Passwords are entered interactively and require at least 12 characters:
```bash
python server.py --create QTS-2403 --role student --name "Student Name" --classroom 1A
python server.py --create PARENT-2403 --role parent --name "Parent Name"
python server.py --link PARENT-2403 QTS-2403
```

### Run the Test Suite
Python tests run against a disposable temporary SQLite database and never modify `data/growth.sqlite3`:
```bash
python -m unittest tests/test_server.py -v
node tests/test_daily_utils.cjs
```

---

## Deployment &amp; Review Boundaries

The GitHub Pages deployment is intentionally browser-local for curriculum review and demonstrations. Before deploying for real pupils, review HTTPS, managed persistent storage, backups, consent, safeguarding, and incident-response requirements in [**`docs/DEPLOYMENT.md`**](docs/DEPLOYMENT.md).
