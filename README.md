# Thanh Dat Nguyen (阮成達) · Personal Research Portfolio

Coursework for **Generative AI (Fall 2026)**: a personal portfolio website built with generative AI as a design and coding collaborator.

- **Live website:** https://fusika1203.github.io/
- **Source code:** https://github.com/Fusika1203/Fusika1203.github.io
- **Student:** Thanh Dat Nguyen · 阮成達 · Student ID **M1461025**
- **Program:** Master's Program in Artificial Intelligence (人工智慧碩士班), Chang Gung University

## Sections

| Section | Contents |
|---------|----------|
| About | Name in English and Chinese, student ID, program, lab, short bio, profile links |
| Generative AI Coursework Portfolio | Card for the final project (CGU Mail Copilot); the project page `genai/index.html` has the story, how the app works, a tour of the app, the demo video, the poster with three questions from the exhibition, and my part of the work. Below it: an in-class activity (AI-generated trip plan for Hualien) and the documents behind this website (AI interaction log, reflection) in `assets/coursework/` |
| Education & Experience | Degrees, thesis, coursework, research and teaching-assistant positions |
| Skills & Certificates | Statistical/data analysis, wet-lab, and quantum computing skills; 4 featured certificates (IBM Quantum badges, UTokyo GCI World) with a lightbox and Credly verification links |
| Research | Research interests (including quantum machine learning), the selected research project (lung metastasis in breast cancer) with a workflow figure, and the list of research projects |
| Publications | 10 papers with abstracts and filters (journal / conference / first author) |
| Awards & Achievements | 14 awards with a photo lightbox |
| Contact | Email, Google Scholar, ORCID, GitHub |

## Tech

Plain HTML, CSS and JavaScript. There is no framework and no build step, so the folder can be served as it is by GitHub Pages or any static host.

- `index.html`: all content. It stays readable with JavaScript turned off.
- `css/styles.css`: design tokens (light and dark), layout, and components.
- `js/main.js`: progressive enhancements: theme toggle, mobile menu, scroll-spy, publication filters, "show all awards", lightbox, copy-email.
- `js/quantum-fx.js`: moving quantum circuit behind the header and the pointer atom (canvas, no library; one still picture when reduced motion is on).
- `genai/index.html`, `css/genai.css`, `js/genai.js`: project page of CGU Mail Copilot with a scroll-driven story. Each scene is 36 frames in `assets/genai/story/<1-6>/`. The scroll distance of one scene is `--scene` in `css/genai.css`. The poster opens as `assets/genai/team06-poster.pdf`. The section "The app" shows real screens of the app (12 fictional demo emails) from `assets/genai/inbox-*.webp` and `assets/genai/app/`; the frame of each item is `data-spot` (left, top, width, height in % of the picture).
- `assets/img/`: WebP images at 640 px (thumbnails) and 1600 px (lightbox); certificates and badges are in `assets/img/certs/`.

The design direction comes from the `ui-ux-pro-max` skill: the "Minimalism & Swiss Style" design system with Figtree for headings and Noto Sans for body text, recolored to a blue / sky-blue palette (every colour pair checked for WCAG AA contrast in light and dark mode). The skill output and the overrides are included in the homework submission under `design-system/thanh-dat-nguyen-portfolio/` (`MASTER.md`, `pages/home.md`).

## Run locally

```bash
python -m http.server 8000
# then open http://localhost:8000
```

## Deploy (GitHub Pages)

1. Push this folder to a public GitHub repository.
2. In **Settings → Pages**, set the source to *Deploy from a branch*, then pick `main` and `/ (root)`.
3. The site is published at `https://<username>.github.io/<repo>/`.

## Credits

- Project page: story animation generated with Gemini; narration by Kokoro TTS; music "Easy Lemon" by Kevin MacLeod (incompetech.com), CC BY 4.0. Avatar made with ChatGPT Image.
- Icons: [Lucide](https://lucide.dev/) (ISC license), inlined as an SVG sprite.
- Fonts: Figtree, Noto Sans, and Noto Sans TC from Google Fonts (SIL Open Font License).
- Award photos and certificates come from the author's own collection; the Tan Tao University campus photo is from [ttu.edu.vn](https://ttu.edu.vn/co-gi-tai-truong-dai-hoc-tan-tao-2/).
