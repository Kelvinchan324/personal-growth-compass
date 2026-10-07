# QTS Growth Compass / 成長羅盤

[![Open the public preview](https://img.shields.io/badge/Launch-Public_Preview-0f8f8c?style=for-the-badge)](https://kelvinchan324.github.io/personal-growth-compass/)
[![Pages deployment](https://github.com/Kelvinchan324/personal-growth-compass/actions/workflows/pages.yml/badge.svg)](https://github.com/Kelvinchan324/personal-growth-compass/actions/workflows/pages.yml)

A bilingual Traditional Chinese / English personal-growth learning platform for secondary-school students. The current prototype contains a complete 280-day journey across seven 40-day units, interactive activities, private reflection, linked student/parent accounts, optional interest-based buddy discovery, and the Mochi and Sunny companion story.

> This is an educational prototype, not a clinical screening service. It does not diagnose mental-health conditions, rank students, or assign fixed personalities or careers.

## Try it now

Open the [public GitHub Pages preview](https://kelvinchan324.github.io/personal-growth-compass/).

The public preview runs entirely in the visitor's browser:

- no server account or personal data upload;
- progress stays only in that browser;
- clearing site data or pressing **Reset** removes the preview progress;
- two fictional families are available for testing student and parent views.

| Role | Username | Password |
| --- | --- | --- |
| Student | `QTS-2401` or `QTS-2402` | `growth` |
| Linked parent | `PARENT-2401` or `PARENT-2402` | `growth` |

The Pages preview is designed for evaluation. For real cross-device accounts and school-managed progress, run the full server version and complete a privacy, safeguarding and deployment review.

## What is included

- 280 authored bilingual daily lessons, 40 in each of seven units
- 560 interactive challenges using choice, ordering, matching and choose-two formats
- 21 additional self-exploration and life-planning activities
- optional private discoveries that students may skip
- linked parent accounts that see participation, not private answers
- progress charts, lesson search, achievements and a private discovery notebook
- Mochi and Sunny companion chapters whose growth follows participation and story choices, never wellbeing scores
- optional classroom buddy discovery using shared interests only, never mental-health answers
- SQLite storage, salted PBKDF2 password hashes and hashed session tokens in the full server version

## Run the full version locally

Requirements: Python 3.10 or later. The app uses only the Python standard library.

```bash
git clone https://github.com/Kelvinchan324/personal-growth-compass.git
cd personal-growth-compass
python server.py
```

Open <http://127.0.0.1:8799> and use one of the fictional sample families above.

The first run creates `data/growth.sqlite3`. The `data/` folder is ignored by Git, so local accounts and learner records are never committed by default.

### Create school-managed accounts

Passwords are entered privately and must contain at least 12 characters.

```bash
python server.py --create QTS-2403 --role student --name "Student Name" --classroom 1A
python server.py --create PARENT-2403 --role parent --name "Parent Name"
python server.py --link PARENT-2403 QTS-2403
```

## Test the project

Python tests use a temporary database and do not edit `data/growth.sqlite3`.

```bash
python -m unittest test_server.py -v
node test_daily_utils.cjs
```

The test suite covers all 280 daily lessons, login and logout, family isolation, parent privacy, idempotent progress, companion progression, optional social features and daily-content validation.

## Repository guide

| Path | Purpose |
| --- | --- |
| `index.html`, `styles.css`, `daily.css` | Application structure and visual design |
| `app.js`, `accounts.js` | Main navigation, lessons and student/parent dashboards |
| `daily.js`, `daily-utils.js`, `daily.py` | Daily lesson player, search utilities and completion validation |
| `daily-unit-1.json` … `daily-unit-7.json` | All 280 bilingual daily lessons |
| `wellbeing.js`, `activities.json`, `life-planning.json` | Self-exploration and life-planning activities |
| `companions.js`, `companions.py`, `companions.json` | Mochi and Sunny story and participation-based growth |
| `social.js` | Optional, privacy-limited classroom buddy experience |
| `server.py` | Local HTTP server, account APIs and SQLite persistence |
| `static-demo.js` | Browser-local adapter used only on GitHub Pages |
| `test_server.py`, `test_daily_utils.cjs` | Backend, privacy and content tests |
| `.github/workflows/pages.yml` | Automatic public-preview deployment |

## Privacy and deployment boundaries

The public preview is deliberately browser-local. Do not ask students to treat it as a permanent record.

Before a real school deployment, add and review HTTPS, a persistent managed database, secure-cookie settings, backups, account recovery, administrator access, retention/deletion rules, age-appropriate consent, safeguarding and incident-response procedures. Do not deploy the SQLite file from a developer computer or commit it to Git.

See [DEPLOYMENT.md](DEPLOYMENT.md) for the difference between the public preview and a school deployment.

## Content principles

- students may skip personal questions;
- activities do not infer diagnoses, intelligence, a fixed personality or a fixed career;
- parent views exclude private reflections and individual wellbeing answers;
- buddy matching uses optional shared interests and learning preferences, not stress or personality results;
- companion growth is tied to participation and story choices, never mental-health scores;
- authored lesson availability is separate from learner completion.

## Status

Prototype for educational review and user testing. All 280 daily lessons are authored, but the curriculum and safeguarding model still require school and qualified professional review before use with real pupils.
