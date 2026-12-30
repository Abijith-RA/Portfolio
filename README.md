# ⚡ Abijith R A — Portfolio

[![Live Portfolio](https://img.shields.io/badge/Live_Site-abijithra.in-38bdf8?style=for-the-badge&logo=google-chrome&logoColor=white)](https://abijithra.in)
[![Build & Deploy](https://img.shields.io/github/actions/workflow/status/Abijith-RA/Portfolio/deploy.yml?style=for-the-badge&label=Deployment)](https://github.com/Abijith-RA/Portfolio/actions)

A fast, static personal portfolio built with **React** and **Vite**. All text, projects, skills, experience, and education are stored in plain **Markdown (`.md`)** files inside the [`content/`](content) folder so you can update your website easily without touching React code.

---

## 📝 How to Edit Website Content (No Coding Required)

Every section of the website reads from a corresponding `.md` file inside `content/`:

| File | What it controls |
| :--- | :--- |
| `content/profile.md` | Name, title, bio, email, LinkedIn, GitHub, location, availability |
| `content/projects.md` | Featured projects on the Main page + all projects on `#/projects` |
| `content/skills.md` | Skills shown in the interactive Physics Arena + `#/skills` |
| `content/experience.md` | Work & internship timeline (automatically hidden if empty) |
| `content/education.md` | Education & degrees timeline (automatically hidden if empty) |

Each `.md` file includes step-by-step comments and copy-paste templates at the top. After editing any `.md` file on GitHub (or pushing changes to `main`), GitHub Actions automatically rebuilds and updates the live site.

---

## ✨ Features

- ⚡ **Zero-Backend Markdown CMS**: Instant rendering directly from `content/*.md` with zero database setup or maintenance.
- 🌌 **Neural Network Physics Canvas**: Interactive 2D particle web with spatial grid bucketing and mobile optimizations.
- 🎮 **Interactive Skill Arena**: Zero-gravity physics skill bubbles with kinetic shockwaves and collision effects.
- 🧭 **Multi-View Navigation**: Main page (Hero, Featured Projects, Skills Arena, Experience, Education, Direct Connections) plus dedicated `#/projects` and `#/skills` pages.

---

## 🚀 Local Development Setup

```bash
git clone https://github.com/Abijith-RA/Portfolio.git
cd Portfolio
npm install
npm run dev
```

Build for production:
```bash
npm run build
```

---

## 📄 License

Created by **Abijith R A**. All rights reserved.
