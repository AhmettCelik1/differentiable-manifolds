# MAT5109 — Differentiable Manifolds / Diferansiyellenebilir Manifoldlar

Lecture notes for differentiable manifolds as a website, in English and Turkish, with two exam preparation pages.

Diferansiyellenebilir manifoldlar ders notları, Türkçe ve İngilizce web sitesi olarak; iki sınav hazırlık sayfası ile birlikte.

| | English | Türkçe |
|---|---|---|
| Website · Web sitesi | [Open](https://ahmettcelik1.github.io/differentiable-manifolds/) | [Aç](https://ahmettcelik1.github.io/differentiable-manifolds/tr/index.html) |
| Lecture notes · Ders notları (PDF) | [PDF](notes/lecture_notes/Differentiable_Manifolds_Lecture_Notes.pdf) | [PDF](notes/lecture_notes/Diferansiyellenebilir_Manifoldlar_Ders_Notlari.pdf) |
| Midterm exam preparation · Vize 1 hazırlık | [Page](https://ahmettcelik1.github.io/differentiable-manifolds/en/midterm.html) · [PDF](notes/midterm-exam-preparation/Midterm_Exam_Preparation.pdf) | [Sayfa](https://ahmettcelik1.github.io/differentiable-manifolds/tr/vize.html) · [PDF](notes/midterm-exam-preparation/Vize1_Hazirlik.pdf) |
| Final exam preparation · Final hazırlık | [Page](https://ahmettcelik1.github.io/differentiable-manifolds/en/final.html) · [PDF](notes/final-exam-preparation/Final_Exam_Preparation.pdf) | [Sayfa](https://ahmettcelik1.github.io/differentiable-manifolds/tr/final.html) · [PDF](notes/final-exam-preparation/Final_Hazirlik.pdf) |

## Folders

| Folder | Content |
|---|---|
| `index.html`, `en/`, `tr/` | The pages: one page per section of the notes, and the exam pages (`en/midterm.html`, `en/final.html`, `tr/vize.html`, `tr/final.html`). |
| `assets/` | Style, script, search index, KaTeX, fonts and the figures (`assets/figures/*.svg`). |
| `notes/` | The PDFs: lecture notes and the two exam preparation booklets. |
| `builder/` | The program that writes the pages from the LaTeX sources. `torus.js` draws the torus logo and the moving torus, `layers.js` the seven-layer surface of the home page (it reuses the drawing engine of the old textbook). |
| `archive/interactive-textbook/` | The old interactive textbook, kept for later. It is not linked from the site. |

The pages are generated, so do not edit them by hand. The LaTeX sources live outside this repository, in the course folder (`lecture_notes/digital_notebook/` and `exam_preparation/review_pages/`).

## Building

Needs Python 3, `pdflatex` and `pdftocairo` (for the figures).

```bash
python3 builder/build.py
```

The program reads the LaTeX of both editions, turns it into HTML (formulas are drawn in the browser by KaTeX), draws the TikZ figures as SVG files and writes all pages. `.tex` files with the same name in both languages must have the same sections.

The site is plain HTML and is published by GitHub Pages from the `main` branch (root folder).

Compiled by Ahmet Çelik from the lecture notes of Prof. Dr. Fatma KARACA, with permission.

Derleyen: Ahmet Çelik. Prof. Dr. Fatma KARACA'nın ders notlarından, izniyle derlenmiştir.
