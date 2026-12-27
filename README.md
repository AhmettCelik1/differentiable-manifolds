# MAT5109 — Differentiable Manifolds / Diferansiyellenebilir Manifoldlar

Lecture notes for differentiable manifolds as a website, in English and Turkish, with two exercise pages and the course project.

Diferansiyellenebilir manifoldlar ders notları, Türkçe ve İngilizce web sitesi olarak; iki alıştırma sayfası ve ders projesi ile birlikte.

| | English | Türkçe |
|---|---|---|
| Website · Web sitesi | [Open](https://ahmettcelik1.github.io/differentiable-manifolds/) | [Aç](https://ahmettcelik1.github.io/differentiable-manifolds/tr/index.html) |
| Lecture notes · Ders notları (PDF) | [PDF](notes/lecture_notes/Differentiable_Manifolds_Lecture_Notes.pdf) | [PDF](notes/lecture_notes/Diferansiyellenebilir_Manifoldlar_Ders_Notlari.pdf) |
| Midterm exercises · Vize alıştırmaları | [Page](https://ahmettcelik1.github.io/differentiable-manifolds/en/midterm.html) · [PDF](notes/midterm-exercises/Midterm_Exercises.pdf) | [Sayfa](https://ahmettcelik1.github.io/differentiable-manifolds/tr/vize.html) · [PDF](notes/midterm-exercises/Vize_Alistirmalari.pdf) |
| Final exercises · Final alıştırmaları | [Page](https://ahmettcelik1.github.io/differentiable-manifolds/en/final.html) · [PDF](notes/final-exercises/Final_Exercises.pdf) | [Sayfa](https://ahmettcelik1.github.io/differentiable-manifolds/tr/final.html) · [PDF](notes/final-exercises/Final_Alistirmalari.pdf) |
| Course project · Ders projesi | [Page](https://ahmettcelik1.github.io/differentiable-manifolds/en/project.html) | [Sayfa](https://ahmettcelik1.github.io/differentiable-manifolds/tr/proje.html) |

## Folders

| Folder | Content |
|---|---|
| `index.html`, `en/`, `tr/` | The pages of the website. |
| `assets/` | Styles, scripts, fonts and figures. |
| `notes/` | The PDFs, in both languages. |
| `builder/` | The program that writes the pages from the LaTeX sources. |

The pages are generated, so do not edit them by hand.

## Building

Needs Python 3, `pdflatex` and `pdftocairo`.

```bash
python3 builder/build.py
```

The site is published by GitHub Pages from the `main` branch.

Compiled by Ahmet Çelik from the lecture notes of [Prof. Dr. Fatma KARACA](https://avesis.yildiz.edu.tr/fatma.karaca), with permission.

Derleyen: Ahmet Çelik. [Prof. Dr. Fatma KARACA](https://avesis.yildiz.edu.tr/fatma.karaca)'nın ders notlarından, izniyle derlenmiştir.
