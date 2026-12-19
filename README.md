<div align="center">

<a href="https://azeghaanicet.github.io/akaloprodok/"><img src="docs/banner.svg" alt="AKALOPRODOK — AI & Data Engineer" width="100%" /></a>

<br/>

[![Live](https://img.shields.io/badge/LIVE-azeghaanicet.github.io%2Fakaloprodok-FF6A2B?style=for-the-badge&logo=githubpages&logoColor=white)](https://azeghaanicet.github.io/akaloprodok/)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-connect-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/anicet-azegha/)
[![Deploy](https://img.shields.io/github/actions/workflow/status/AZEGHAANICET/akaloprodok/deploy.yml?style=for-the-badge&label=deploy&logo=githubactions&logoColor=white&color=5EE6D0)](https://github.com/AZEGHAANICET/akaloprodok/actions)

![Three.js](https://img.shields.io/badge/Three.js-WebGL-000000?style=flat-square&logo=three.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Static](https://img.shields.io/badge/static-zero%20backend-8BE36F?style=flat-square)
![Theme](https://img.shields.io/badge/theme-dark%20%2F%20light-7B8798?style=flat-square)

**Personal site & build log of AZEGHA KAMWOUA ANICET LOIC** — AI & Data Engineer.<br/>
Shipping AI agents and data platforms. Learning robotics in public.

</div>

---

## 🦾 Preview

<div align="center">

<a href="https://azeghaanicet.github.io/akaloprodok/"><img src="docs/preview-dark.png" alt="Dark mode" width="49%" /></a>
<a href="https://azeghaanicet.github.io/akaloprodok/"><img src="docs/preview-light.png" alt="Light mode" width="49%" /></a>

<sub>Move your cursor over the hero — the arm solves inverse kinematics in real time to reach it.</sub>

</div>

## ⚡ What's inside

| | Feature | Under the hood |
|---|---|---|
| 🤖 | **Interactive 3D robot arm** | 4-DoF manipulator, analytic IK, 1st-order servo dynamics, live joint telemetry |
| 📡 | **LiDAR point cloud** | 9 000 points with a rotating scan beam + bloom post-processing |
| 🧠 | **3D neural network** | Forward-pass visualization — click it to inject a batch of activations |
| 🌗 | **Dark / light mode** | Remembers your choice; 3D scenes re-light themselves |
| 📱 | **Responsive** | Desktop → mobile, reduced-motion aware, pauses 3D when off-screen |
| 📝 | **Markdown blog** | Drop a `.md` file, push, it's live |
| 🚀 | **CI/CD** | GitHub Actions → GitHub Pages on every push to `main` |

## 🎯 Focus areas

```
01  AI Agents           tool use · planning · multi-agent
02  Transformers        fine-tuning · inference · multimodal
03  Data Architecture   lakehouse · modeling · governance
04  Data Pipelines      streaming · ETL/ELT · orchestration
05  Embodied AI         robotics · VLA · sim2real          ← learning in public
```

## 🏗️ Architecture

```mermaid
flowchart LR
  A[✍️ Markdown post] --> B[git push main]
  B --> C[GitHub Actions<br/>build + scrub]
  C --> D[(Static HTML/CSS/JS)]
  D --> E[🌐 GitHub Pages]
  E --> F[🦾 Three.js scenes<br/>run in the browser]
```

## 🛠️ Run locally

```bash
npm install
npm run dev        # http://localhost:4321/akaloprodok
npm run build      # static output in dist/
```

> Requires Node.js ≥ 22.23

## ✍️ Write a post

Create `src/content/blog/my-post.md`:

```md
---
title: 'My new experiment'
description: 'One-line summary.'
pubDate: 2026-12-20
tags: ['agents', 'data']
---

Content in Markdown…
```

Push to `main` → deployed in ~1 minute.

## 🗂️ Structure

```
src/
├── config.ts            ← name, links, focus areas, projects, /now
├── content/blog/        ← posts (Markdown)
├── components/          ← Hero, Marquee, NeuralPanel, PostList…
├── scripts/             ← robot-scene.ts · neural-scene.ts (Three.js)
├── pages/               ← home · blog · about
└── styles/global.css    ← design tokens (dark + light)
```

---

<div align="center">

**Got a hard problem? Let's ship it.**<br/>
[LinkedIn](https://www.linkedin.com/in/anicet-azegha/) · [Email](mailto:loicanicetazegha@gmail.com) · [GitHub](https://github.com/AZEGHAANICET)

<sub>© AZEGHA KAMWOUA ANICET LOIC · AKALOPRODOK</sub>

</div>
