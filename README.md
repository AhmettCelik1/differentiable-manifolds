# MAT5109 — Differentiable Manifolds / Diferansiyellenebilir Manifoldlar

Lecture notes for differentiable manifolds as a website, in English and Turkish, with two exercise pages and the course project.

Diferansiyellenebilir manifoldlar ders notları, Türkçe ve İngilizce web sitesi olarak; iki alıştırma sayfası ve ders projesi ile birlikte.

| | English | Türkçe |
|---|---|---|
| Website · Web sitesi | [Open](https://ahmettcelik1.github.io/differentiable-manifolds/) | [Aç](https://ahmettcelik1.github.io/differentiable-manifolds/tr/index.html) |
| Lecture notes · Ders notları (PDF) | [PDF](notes/lecture_notes/Differentiable_Manifolds_Lecture_Notes.pdf) | [PDF](notes/lecture_notes/Diferansiyellenebilir_Manifoldlar_Ders_Notlari.pdf) |
| Midterm exercises · Vize alıştırmaları | [Page](https://ahmettcelik1.github.io/differentiable-manifolds/en/midterm.html) · [PDF](notes/midterm-exercises/Midterm_Exercises.pdf) | [Sayfa](https://ahmettcelik1.github.io/differentiable-manifolds/tr/vize.html) · [PDF](notes/midterm-exercises/Vize_Alistirmalari.pdf) |
| Final exercises · Final alıştırmaları | [Page](https://ahmettcelik1.github.io/differentiable-manifolds/en/final.html) · [PDF](notes/final-exercises/Final_Exercises.pdf) | [Sayfa](https://ahmettcelik1.github.io/differentiable-manifolds/tr/final.html) · [PDF](notes/final-exercises/Final_Alistirmalari.pdf) |
| Course project · Ders projesi | [Page](https://ahmettcelik1.github.io/differentiable-manifolds/en/project.html) · [Slides](notes/course-project/Course_Project_Slides.pdf) | [Sayfa](https://ahmettcelik1.github.io/differentiable-manifolds/tr/proje.html) · [Sunum](notes/course-project/Ders_Projesi_Sunum.pdf) |

## Folders

| Folder | Content |
|---|---|
| `index.html`, `en/`, `tr/` | The pages: one page per section of the notes, the exercise pages (`en/midterm.html`, `en/final.html`, `tr/vize.html`, `tr/final.html`) and the project page (`en/project.html`, `tr/proje.html`). |
| `assets/` | Style, script, search index, KaTeX, fonts the figures (`assets/figures/*.svg`) and the images and GIFs of the project page (`assets/project/`). |
| `notes/` | The PDFs: lecture notes, the two exercise booklets and the project slides, each in both languages. |
| `builder/` | The program that writes the pages from the LaTeX sources. `torus.js` draws the torus logo and the moving torus, `layers.js` the seven-layer surface of the home page (it reuses the drawing engine of the old textbook). `figures.js` draws the animations of the notes, the exercise solutions and the project (marked `\animasyon[caption]{name}` in the LaTeX; empty in the PDF). |
| `archive/interactive-textbook/` | The old interactive textbook, kept for later. It is not linked from the site. |

The pages are generated, so do not edit them by hand. The LaTeX sources live outside this repository, in the course folder (`lecture_notes/digital_notebook/`, `exam_preparation/review_pages/` and `course_project/web/`).

## Animations

Each animation is a canvas with a caption that says what is seen, which concept it shows and how it relates to the formula. They run only while they are on the screen; readers who ask for less motion get one still frame. Every animation can be paused (click, or the space key) and restarted. The 3D pictures turn when dragged (or with the arrow keys) and have zoom, reset view and full screen buttons; turning changes only the camera, never the mathematics. In the exercise pages the animations sit inside the solutions, under the step they belong to.

| Where | Animations |
|---|---|
| Notes | `yuvar`, `homeo` (1), `hausdorff`, `parabol`, `stereo` (2), `atlas` (3), `sekiz` (4), `adjoint` (5), `silindir` (6), `turev` (7), `kureimm` (8), `hiz`, `teget9` (9), `form`, `geri` (10), `det` (11), `lieakis` (12), `itme` (15), `parantez`, `lietur`, `akis` (16), `kovaryant`, `torsiyon`, `holonomi`, `bianchi` (18) |
| Review notes | (13) `homeo`, `hausdorff`, `parabol`, `paraboloid`, `sivri`; (17) `hausdorff`, `silindir`, `paraharita` (two charts of the paraboloid), `atlas`, `turev`, `kasp` (curves F and H), `lif` (fibres of a submersion), `helis`, `kureimm`, `hiz`, `teget9`, `form`, `det`, `kovaryant`, `parantez` |
| Midterm exercises | `eyer`, `hausdorff`, `cember`, `atlas`, `sivri`, `teget`, `det`, `parantez` |
| Final exercises | `itme`, `akis`, `lietur`, `kovaryant` |
| Project | `kkt`, `gimbal3d`, `pertur`, `so3exp`, `manevraA`, `manevraB`, `manevraC` (each under its own section, with the angles of the Euler plan), `manevra` (all three, comparison section) (numbers: the results of the project in `assets/project/project_data.js`) |

The search reads the formulas as plain text (`\pdd{x}` becomes ∂/∂x) and opens the box or heading it found. The logo in the sidebar is the sphere S² in the colours of the torus: it turns slowly about its axis and carries a chart (a small blue and orange grid), and its tangent plane T_pS² goes round a dashed circle with a tangent vector X_p; under it stands its definition S² = {(x, y, z) ∈ ℝ³ | x² + y² + z² = 1}, typeset with KaTeX (the tab icon is the torus). Every page carries a link preview card for LinkedIn and other sites (Open Graph tags: title, a short description, and the picture `builder/preview.png`, 1200 × 630, the flowing torus with the course title). Tangent planes in the logo, the tour and the seven-layer figure are frosted glass (light, see-through) with a violet edge. The seven-layer figure on the home page uses the same colours as the torus and the sphere (blue on the left, violet on the right, the same light), with level curves on the floor; its view swings slowly while it plays. The home page opens with a tour of the course on the same torus: twelve short scenes from the topics of the course (Hausdorff, charts and atlas, the derivative map, embedding, tangent space, 1-forms, tensors (the metric), Lie bracket, φ-related vector fields, flow, parallel transport, the curvature tensor), each with its chapter link, its formula and a dot to jump to it. The sidebar and the home contents are grouped into lecture notes, additional notes, review notes, exercises and project; the section numbers stay those of the PDF. Pages start with an "On this page" list; on wide screens the same list stays at the right of the text and marks the part being read, the text column is centred (about 75 letters a line) and the animations and pictures are a little wider than the text.

## Building

Needs Python 3, `pdflatex` and `pdftocairo` (for the figures).

```bash
python3 builder/build.py
```

The program reads the LaTeX of both editions, turns it into HTML (formulas are drawn in the browser by KaTeX), draws the TikZ figures as SVG files and writes all pages. `.tex` files with the same name in both languages must have the same sections.

The site is plain HTML and is published by GitHub Pages from the `main` branch (root folder).

Compiled by Ahmet Çelik from the lecture notes of [Prof. Dr. Fatma KARACA](https://avesis.yildiz.edu.tr/fatma.karaca), with permission.

Derleyen: Ahmet Çelik. [Prof. Dr. Fatma KARACA](https://avesis.yildiz.edu.tr/fatma.karaca)'nın ders notlarından, izniyle derlenmiştir.
