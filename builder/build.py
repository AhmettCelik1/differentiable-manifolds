"""
build.py  --  Builds the website from the LaTeX sources.

  lecture notes:   ../../lecture_notes/digital_notebook/{english,turkish}/
  exercises:       ../../exam_preparation/exercises/{midterm,final}/latex/{midterm,final}_{en,tr}.tex
  course project:  ../../course_project/web/{en,tr}/project.tex  (+ figures in ../../course_project/sekiller,
                   copies with English/Turkish words in web/sekiller_{en,tr}, animations in web/gifler/{en,tr})

Output (inside the website folder):
  index.html            English home page          tr/index.html     Turkish home page
  en/NN-*.html          one page per section       tr/NN-*.html
  en/midterm.html, en/final.html                   tr/vize.html, tr/final.html
  en/project.html                                  tr/proje.html
  assets/               style, script, KaTeX, fonts, figures (SVG), search index

Run:  python3 builder/build.py          (needs pdflatex and pdftocairo for the figures)
"""
import hashlib
import html
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from latex import Converter, plain_title, strip_comments

SITE = Path(__file__).resolve().parents[1]
PROJECT = SITE.parent
BUILDER = SITE / 'builder'
ASSETS = SITE / 'assets'
SITE_URL = 'https://ahmettcelik1.github.io/differentiable-manifolds/'   # link previews need a full address
# Added to the links of the style and the scripts (?v=...): it changes when they change,
# so browsers load the new files at once instead of an old copy from their cache.
VERSION = hashlib.sha1(b''.join((BUILDER / n).read_bytes() for n in ('style.css', 'site.js', 'torus.js', 'layers.js', 'figures.js'))
                         + (SITE.parent / 'course_project/web/veri/project_data.js').read_bytes()).hexdigest()[:8]
FIGURES = ASSETS / 'figures'

NOTES = {
    'en': (PROJECT / 'lecture_notes/digital_notebook/english', 'Differentiable_Manifolds_Lecture_Notes'),
    'tr': (PROJECT / 'lecture_notes/digital_notebook/turkish', 'Diferansiyellenebilir_Manifoldlar_Ders_Notlari'),
}
EXAMS = PROJECT / 'exam_preparation/exercises'
COURSE_PROJECT = PROJECT / 'course_project'
PDF = {lang: f'notes/lecture_notes/{name}.pdf' for lang, (_, name) in NOTES.items()}

TEXT = {
    'en': {
        'course': 'Differentiable Manifolds', 'notes': 'Lecture Notes', 'home': 'Home',
        'about': 'Free lecture notes on differentiable manifolds (MAT5109, Yıldız Technical University) in English '
                 'and Turkish: definitions, examples, exercises with solutions and animations.',
        'search': 'Search the notes…', 'contents': 'Contents',
        'grp_main': 'Lecture notes', 'grp_extra': 'Additional notes', 'grp_review': 'Review notes',
        'grp_exercises': 'Exercises', 'grp_project': 'Project', 'grp_mock': 'Mock exams',
        'notes_short': 'Lecture Notes', 'prev': 'Previous', 'next': 'Next', 'menu': 'Menu',
        'no_results': 'No results',
        'credit': 'Compiled by Ahmet Çelik from the lecture notes of <a href="https://avesis.yildiz.edu.tr/fatma.karaca">Prof. Dr. Fatma KARACA</a>, with permission.',
        'added': 'The green <span class="added-mark">[Added note]</span> parts were added by the compiler.',
        'download_en': 'Lecture notes (PDF, English)', 'download_tr': 'Lecture notes (PDF, Turkish)',
        'open_page': 'Open page', 'pdf_here': 'PDF (English)', 'pdf_other': 'PDF (Turkish)',
        'intro': 'MAT5109 · Yıldız Technical University, Mathematics · Fall 2026',
        'layers': 'One surface in seven layers',
        'layers_intro': 'Choose a layer to see what each part of the course adds to the same surface. Drag the picture to turn it.',
        'questions': 'questions with step-by-step solutions',
        'project_intro': 'Euler angles against the manifold SO(3): chart, atlas, gimbal lock, the exponential map '
                         'and trajectory optimization, with animations.',
        'slides': 'Slides',
        'mock_intro': 'Exam-style questions; under each question a full step-by-step solution.',
    },
    'tr': {
        'course': 'Diferansiyellenebilir Manifoldlar', 'notes': 'Ders Notları', 'home': 'Ana sayfa',
        'about': 'Diferansiyellenebilir manifoldlar üzerine ücretsiz ders notları (MAT5109, Yıldız Teknik Üniversitesi), '
                 'Türkçe ve İngilizce: tanımlar, örnekler, çözümlü alıştırmalar ve animasyonlar.',
        'search': 'Notlarda ara…', 'contents': 'İçindekiler',
        'grp_main': 'Ders notları', 'grp_extra': 'Ek notlar', 'grp_review': 'Tekrar notları',
        'grp_exercises': 'Alıştırmalar', 'grp_project': 'Proje', 'grp_mock': 'Deneme sınavları',
        'notes_short': 'Ders Notları', 'prev': 'Önceki', 'next': 'Sonraki', 'menu': 'Menü',
        'no_results': 'Sonuç yok',
        'credit': 'Derleyen: Ahmet Çelik. <a href="https://avesis.yildiz.edu.tr/fatma.karaca">Prof. Dr. Fatma KARACA</a>\'nın ders notlarından, izniyle derlenmiştir.',
        'added': 'Yeşil <span class="added-mark">[Ek açıklama]</span> kısımlarını derleyen eklemiştir.',
        'download_en': 'Ders notları (PDF, İngilizce)', 'download_tr': 'Ders notları (PDF, Türkçe)',
        'open_page': 'Sayfayı aç', 'pdf_here': 'PDF (Türkçe)', 'pdf_other': 'PDF (İngilizce)',
        'intro': 'MAT5109 · Yıldız Teknik Üniversitesi, Matematik · 2026 Güz',
        'layers': 'Aynı yüzeyde yedi katman',
        'layers_intro': 'Dersin her kısmının aynı yüzeye ne eklediğini görmek için bir katman seçin. Resmi sürükleyerek döndürebilirsiniz.',
        'questions': 'soru, adım adım çözümlü',
        'project_intro': 'Euler açıları ile SO(3) manifoldunun karşılaştırması: harita, atlas, gimbal lock, '
                         'üstel dönüşüm ve yörünge optimizasyonu, animasyonlarla.',
        'slides': 'Sunum',
        'mock_intro': 'Sınav tarzı sorular; her sorunun altında adım adım, eksiksiz çözüm.',
    },
}

# The two exercise pages: each language has its own title (one language per page)
EXAM_PAGES = [
    {'key': 'midterm', 'file': {'en': 'midterm.html', 'tr': 'vize.html'},
     'title': {'en': 'Midterm Exercises', 'tr': 'Vize Alıştırmaları'}, 'short': {'en': 'Midterm Exercises', 'tr': 'Vize Alıştırmaları'},
     'pdf': {'en': 'notes/midterm-exercises/Midterm_Exercises.pdf',
             'tr': 'notes/midterm-exercises/Vize_Alistirmalari.pdf'}},
    {'key': 'final', 'file': {'en': 'final.html', 'tr': 'final.html'},
     'title': {'en': 'Final Exercises', 'tr': 'Final Alıştırmaları'}, 'short': {'en': 'Final Exercises', 'tr': 'Final Alıştırmaları'},
     'pdf': {'en': 'notes/final-exercises/Final_Exercises.pdf',
             'tr': 'notes/final-exercises/Final_Alistirmalari.pdf'}},
]
# The mock exams: a block of their own at the bottom of the sidebar
MOCK_PAGES = [
    {'key': 'mock_midterm', 'file': {'en': 'midterm-mock-exams.html', 'tr': 'vize-deneme-sinavlari.html'},
     'title': {'en': 'Midterm Mock Exams', 'tr': 'Vize Deneme Sınavları'},
     'short': {'en': 'Midterm Mock Exams', 'tr': 'Vize Deneme Sınavları'},
     'pdf': {'en': 'notes/mock-exams/Midterm_Mock_Exams.pdf', 'tr': 'notes/mock-exams/Vize_Deneme_Sinavlari.pdf'}},
    {'key': 'mock_final', 'file': {'en': 'final-mock-exam.html', 'tr': 'final-deneme-sinavi.html'},
     'title': {'en': 'Final Mock Exam', 'tr': 'Final Deneme Sınavı'},
     'short': {'en': 'Final Mock Exam', 'tr': 'Final Deneme Sınavı'},
     'pdf': {'en': 'notes/mock-exams/Final_Mock_Exam.pdf', 'tr': 'notes/mock-exams/Final_Deneme_Sinavi.pdf'}},
]
# The course project: one page per language, written from the slides (course_project/sunum)
PROJECT_PAGE = {
    'key': 'project', 'file': {'en': 'project.html', 'tr': 'proje.html'},
    'title': {'en': 'Course Project', 'tr': 'Ders Projesi'},
    'heading': {'en': 'Robot Attitude Trajectory Optimization on a Manifold',
                'tr': 'Manifold Üzerinde Robot Yönelim Yörüngesi Optimizasyonu'},
}
PROJECT_ASSETS = ASSETS / 'project'
# colours and short commands of the slides, for compiling their TikZ pictures alone
PROJECT_TIKZ = (r'\definecolor{mavi}{RGB}{51,51,179}\definecolor{gri}{RGB}{110,110,110}'
                r'\definecolor{turuncu}{RGB}{200,75,20}\colorlet{vurgu}{red!75!black}' '\n'
                r'\providecommand{\SO}{\mathrm{SO}(3)}\providecommand{\hatm}[1]{[#1]_{\times}}' '\n')

CURRENT = ' class="current"'
DOWNLOAD_ICON = ('<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" '
                 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5l5 5 5-5M4 20h16"/></svg>')
GITHUB_ICON = ('<svg viewBox="0 0 16 16" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 '
               '2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52'
               '-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15'
               '-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12'
               '.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 '
               '16 8c0-4.42-3.58-8-8-8z"/></svg>')
TURKISH_ASCII = str.maketrans('çğıöşüÇĞİÖŞÜ', 'cgiosuCGIOSU')


def slug(number, title):
    words = re.sub(r'[^a-z0-9]+', '-', plain_title(title).translate(TURKISH_ASCII).lower()).strip('-')
    return f'{number:02d}-{words[:48].rstrip("-")}.html'


def read_document(folder, name):
    """The main .tex file with its \\input chapters, without comments."""
    main = (folder / f'{name}.tex').read_text()
    body = main.split('\\end{titlepage}', 1)[1].split('\\end{document}')[0]
    body = re.sub(r'\\input\{([^}]+)\}', lambda m: (folder / f'{m[1]}.tex').read_text() + '\n', body)
    body = body.replace('{\\setlength{\\parskip}{0pt}\\tableofcontents}\\newpage', '')
    return strip_comments(body)


def split_sections(text):
    """Returns (text before the first section, [(title, body), ...])."""
    found = [m for m in re.finditer(r'\\section\{', text)]
    head = text[:found[0].start()] if found else text
    sections = []
    for k, m in enumerate(found):
        close = text.index('}', m.end())
        depth = 1                                   # titles can contain {...}
        j = m.end()
        while depth:
            depth += {'{': 1, '}': -1}.get(text[j], 0)
            j += 1
        close = j - 1
        end = found[k + 1].start() if k + 1 < len(found) else len(text)
        sections.append((text[m.end():close], text[close + 1:end]))
    return head, sections


def fix_page_references(text):
    """'Example \\ref{x} (page \\pageref{x})' -> 'Example \\ref{x}'; 'page \\pageref{x}' -> '\\fullref{x}'."""
    text = re.sub(r'(\\ref\{([^}]+)\}[^\\]{0,8}?)\s*\((?:page|sayfa) \\pageref\{\2\}\)', r'\1', text)
    return re.sub(r'(?:page|sayfa) \\pageref\{([^}]+)\}', r'\\fullref{\1}', text)


def plain(text, conv):
    """Text with math markers -> plain text (math shown as TeX without $)."""
    text = re.sub('\x01(\\d+)\x02', lambda m: plain_title('$' + conv.math[int(m[1])][1] + '$'), text)
    return plain_title(text)


# ---------------------------------------------------------------------------- notes
def build_notes(lang, figures):
    folder, name = NOTES[lang]
    conv = Converter(lang, figures)
    text = fix_page_references(read_document(folder, name))
    text = conv.cut_math(conv.cut_figures(text))
    _, sections = split_sections(text)
    pages = []
    for number, (title, body) in enumerate(sections, 1):
        conv.section, conv.counter, conv.subsection, conv.headings = number, 0, 0, []
        conv.page = slug(number, plain(title, conv))
        content = conv.blocks(body)
        pages.append({'number': number, 'file': conv.page, 'title': conv.inline(title),
                      'plain': plain(title, conv), 'body': content, 'headings': list(conv.headings)})
    return pages, conv


def build_exam(lang, key, figures, file=None, page=None):
    """An exercise page (or, with file and page, the project page): one h2 per \\section."""
    conv = Converter(lang, figures)
    file = file or EXAMS / key / 'latex' / f'{key}_{lang}.tex'
    text = strip_comments(file.read_text())
    text = text.split('\\begin{document}', 1)[-1].split('\\end{document}')[0]
    text = conv.cut_math(conv.cut_figures(text))
    head, sections = split_sections(text)
    conv.page = page or [p for p in EXAM_PAGES + MOCK_PAGES if p['key'] == key][0]['file'][lang]
    conv.sub_tag = 'h3'
    out, headings = [conv.blocks(head)], []
    for number, (title, body) in enumerate(sections, 1):
        conv.section, conv.counter, conv.subsection, conv.headings = number, 0, 0, []
        anchor = f'k{number}'
        title_html = conv.inline(title)
        headings.append((anchor, f'<span class="secnum">{number}</span> {title_html}'))
        out.append(f'<h2 id="{anchor}"><span class="secnum">{number}</span> {title_html}</h2>')
        out.append(conv.blocks(body))
    return '\n'.join(out), headings, conv


# ---------------------------------------------------------------------------- figures
def figure_header(lang):
    """Packages and the notation commands of the notes, for compiling the TikZ pictures alone."""
    folder = NOTES[lang][0]
    macros = [line for line in (folder / 'preamble.tex').read_text().splitlines()
              if line.startswith(('\\newcommand', '\\DeclareMathOperator'))]
    return ('\\documentclass[tikz,border=2pt]{standalone}\n\\PassOptionsToPackage{dvipsnames}{xcolor}\n'
            '\\usepackage[utf8]{inputenc}\\usepackage[T1]{fontenc}\\usepackage{lmodern}\n'
            '\\usepackage{amsmath,amssymb,mathtools}\n\\usetikzlibrary{arrows.meta,calc,patterns}\n'
            + '\n'.join(macros) + '\n')


def make_figures(lang, sources, extra=''):
    """Compiles the TikZ pictures that have no SVG yet. Returns the file name of every picture."""
    header = figure_header(lang) + extra
    names = ['fig-' + hashlib.sha1((header + s).encode()).hexdigest()[:12] + '.svg' for s in sources]
    missing = [k for k, n in enumerate(names) if not (FIGURES / n).exists()]
    if missing:
        print(f'  compiling {len(missing)} figures ({lang})')
        with tempfile.TemporaryDirectory() as tmp:
            doc = header + '\\begin{document}\n' + '\n'.join(sources[k] for k in missing) + '\n\\end{document}\n'
            Path(tmp, 'fig.tex').write_text(doc)
            run = subprocess.run(['pdflatex', '-interaction=nonstopmode', '-halt-on-error', 'fig.tex'],
                                 cwd=tmp, capture_output=True, text=True, errors='replace')
            if run.returncode != 0:
                sys.exit('TikZ error:\n' + run.stdout[-3000:])
            for page, k in enumerate(missing, 1):
                subprocess.run(['pdftocairo', '-svg', '-f', str(page), '-l', str(page), 'fig.pdf',
                                str(FIGURES / names[k])], cwd=tmp, check=True)
    return names


def figure_html(name, root):
    svg = (FIGURES / name).read_text(errors='replace')[:600]
    w, h = (float(re.search(f'{a}="([\\d.]+)', svg)[1]) for a in ('width', 'height'))
    scale = 1.6                       # pt in the PDF -> px on the screen, a bit larger than print
    return (f'<img class="figure" src="{root}assets/figures/{name}" width="{w * scale:.0f}" '
            f'height="{h * scale:.0f}" alt="" loading="lazy">')


def put_figures(text, names, root):
    return re.sub('\x05FIG(\\d+)\x06', lambda m: figure_html(names[int(m[1])], root), text)


def project_image(lang, name):
    """\\image{name} of the project page -> (file in assets/project/<lang>/, width, height in px).
    name.gif: an animation from course_project/web/gifler/<lang>/ (copied).
    name:     a figure of the slides, course_project/sekiller/name.pdf, or its copy with the words
              of the page language in web/sekiller_<lang>/ (turned into SVG)."""
    out = PROJECT_ASSETS / lang
    out.mkdir(parents=True, exist_ok=True)
    if name.endswith('.gif'):
        source = COURSE_PROJECT / 'web/gifler' / lang / name
        target = out / name
        if not target.exists() or target.read_bytes() != source.read_bytes():
            shutil.copyfile(source, target)
        data = source.read_bytes()
        width, height = int.from_bytes(data[6:8], 'little'), int.from_bytes(data[8:10], 'little')
        return name, width, height
    source = COURSE_PROJECT / f'web/sekiller_{lang}' / f'{name}.pdf'
    if not source.exists():
        source = COURSE_PROJECT / 'sekiller' / f'{name}.pdf'
    target = out / f'{name}.svg'
    if not target.exists() or target.stat().st_mtime < source.stat().st_mtime:
        subprocess.run(['pdftocairo', '-svg', str(source), str(target)], check=True)
    head = target.read_text(errors='replace')[:600]
    w, h = (float(re.search(f'{a}="([\\d.]+)', head)[1]) for a in ('width', 'height'))
    return target.name, round(w * 1.6), round(h * 1.6)


def put_images(text, lang, names, root):
    def img(m):
        file, width, height = project_image(lang, names[int(m[1])])
        return (f'<img src="{root}assets/project/{lang}/{file}" width="{width}" height="{height}" '
                f'alt="" loading="lazy">')
    return re.sub('\x0eIMG(\\d+)\x0f', img, text)


def put_references(text, labels, here_prefix='', notes=None, notes_lang='en'):
    def link(m):
        mode, key = m[1], m[2]
        if mode == 'sec':                          # \\notesref{n}: a section of the lecture notes
            p = notes[int(key) - 1]
            word = 'Bölüm' if notes_lang == 'tr' else 'Section'
            return f'<a href="{p["file"]}" title="{html.escape(p["plain"])}">{word}&nbsp;{p["number"]}</a>'
        if key not in labels:
            print('  missing label', key)
            return '??'
        kind, number, page, anchor = labels[key]
        shown = number if mode == 'number' else f'{kind} {number}'
        return f'<a href="{here_prefix}{page}#{anchor}">{shown}</a>'
    return re.sub('\x07(\\w+)\\|([^\x08]+)\x08', link, text)


# ---------------------------------------------------------------------------- page frame
def note_group(p):
    """The block of a section in the contents: 'extra' (additional notes), 'review' or 'main'."""
    if re.match(r'(Ek Notlar|Additional Notes):', p['title']):
        return 'extra'
    if re.match(r'(Tekrar Notları|Review Notes)', p['title']):
        return 'review'
    return 'main'


def short_title(p):
    """The title in a list: the block name 'Ek Notlar:' / 'Additional Notes:' is left out."""
    return re.sub(r'^(Ek Notlar|Additional Notes):\s*', '', p['title'])


def sidebar(lang, root, notes, current, headings, exam_current=None):
    t = TEXT[lang]
    folder = f'{root}{lang}/' if lang == 'en' else f'{root}tr/'
    def sub_list(here):
        if here and headings:
            return '<ul class="toc-sub">' + ''.join(f'<li><a href="#{a}">{h}</a></li>' for a, h in headings) + '</ul>'
        return ''

    def note_item(p):
        here = p['file'] == current
        return (f'<li{CURRENT if here else ""}><a href="{folder}{p["file"]}" data-ch="{p["number"]}">'
                f'<span class="secnum">{p["number"]}</span><span>{short_title(p)}</span></a>{sub_list(here)}</li>')

    def page_item(e):
        here = e['key'] == exam_current
        return (f'<li{CURRENT if here else ""}><a href="{folder}{e["file"][lang]}">'
                f'{e["title"][lang]}</a>{sub_list(here)}</li>')
    # six blocks: lecture notes, additional notes, review notes, exercises, mock exams, project (last)
    blocks = ''.join(f'\n  <p class="toc-caption">{t["grp_" + g]}</p>\n  <ul class="toc">'
                     + ''.join(note_item(p) for p in notes if note_group(p) == g) + '</ul>'
                     for g in ('main', 'extra', 'review'))
    blocks += (f'\n  <p class="toc-caption">{t["grp_exercises"]}</p>\n  <ul class="toc exams">'
               + ''.join(page_item(e) for e in EXAM_PAGES) + '</ul>'
               f'\n  <p class="toc-caption">{t["grp_mock"]}</p>\n  <ul class="toc exams">'
               + ''.join(page_item(e) for e in MOCK_PAGES) + '</ul>'
               f'\n  <p class="toc-caption">{t["grp_project"]}</p>\n  <ul class="toc exams">{page_item(PROJECT_PAGE)}</ul>')
    home = f'{root}index.html' if lang == 'en' else f'{root}tr/index.html'
    return f'''<nav class="sidebar" id="sidebar" aria-label="{t["contents"]}">
  <a class="brand brand-pic" href="{home}" tabindex="-1" aria-hidden="true"><span class="brand-logo"></span><span class="brand-formula"></span></a>
  <p class="tour-dots logo-dots"></p>
  <a class="brand" href="{home}"><span class="brand-code">MAT5109</span>
    <span class="brand-title">{t["course"]}</span><span class="brand-sub">{t["notes"]}</span></a>
  <div class="search"><input type="search" id="search" placeholder="{t["search"]}" autocomplete="off"
    data-root="{root}" data-empty="{t["no_results"]}"><div id="search-results"></div></div>
  {blocks.strip()}
</nav>'''


def frame(lang, root, title, crumbs, body, side, other_href, pager='', pdf=None, layers=False):
    """pdf: the two PDFs of this page and their name, e.g. ({'en': ..., 'tr': ...}, 'Final Hazırlık');
    by default the lecture notes."""
    rail = toc_rail(lang, body)                    # the list at the right on wide screens
    t = TEXT[lang]
    files, name = pdf or (PDF, t['notes_short'])
    # top bar as in the first version of the site: two download links, GitHub, EN | TR
    downloads = ''.join(
        f'<a class="pdf" href="{root}{files[k]}" download title="{name} · {k.upper()} (PDF)">{DOWNLOAD_ICON}'
        f'<span class="long">{name} · {k.upper()}</span><span class="short">PDF {k.upper()}</span></a>'
        for k in ('en', 'tr'))
    switch = ''
    for k, word in (('en', 'English'), ('tr', 'Türkçe')):
        here = ' aria-current="page"' if k == lang else ''
        switch += f'<a href="{"#" if k == lang else other_href}" hreflang="{k}" lang="{k}" title="{word}"{here}>{k.upper()}</a>'
    crumb_html = ' <span class="sep">/</span> '.join(crumbs)
    layers_script = f'\n<script defer src="{root}assets/layers.js?v={VERSION}"></script>' if layers else ''
    if '<figure class="anim"' in body:               # looping animations (notes, exercises, project)
        if re.search(r'data-anim="(kkt|pertur|manevra[ABC]?)"', body):     # solver output of the project
            layers_script += f'\n<script defer src="{root}assets/project/project_data.js?v={VERSION}"></script>'
        layers_script += f'\n<script defer src="{root}assets/figures.js?v={VERSION}"></script>'
    return f'''<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(t["about"])}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{html.escape(t["course"])}">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(t["about"])}">
<meta property="og:image" content="{SITE_URL}assets/preview.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="{"tr_TR" if lang == "tr" else "en_US"}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cellipse cx='8' cy='8' rx='7' ry='4.2' fill='none' stroke='%232e63b8' stroke-width='1.6'/%3E%3C/svg%3E">
<script>/* theme before the first paint: the saved choice, else the setting of the computer */
try {{ var t = localStorage.getItem('dm-theme'); document.documentElement.dataset.theme = t || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); }} catch (e) {{}}</script>
<link rel="stylesheet" href="{root}assets/katex/katex.min.css">
<link rel="stylesheet" href="{root}assets/style.css?v={VERSION}">
<script defer src="{root}assets/katex/katex.min.js"></script>
<script defer src="{root}assets/search-{lang}.js?v={VERSION}"></script>
<script defer src="{root}assets/site.js?v={VERSION}"></script>
<script defer src="{root}assets/torus.js?v={VERSION}"></script>{layers_script}
</head>
<body>
{side}
<div class="page">
  <header class="topbar">
    <button class="menu-button" id="menu-button" aria-controls="sidebar" aria-expanded="false">☰ <span>{t["menu"]}</span></button>
    <div class="crumbs">{crumb_html}</div>
    <div class="topbar-links">{downloads}
      <a class="github" href="https://github.com/AhmettCelik1/differentiable-manifolds" target="_blank" rel="noopener" title="GitHub">{GITHUB_ICON}<span class="word">GitHub</span></a>
      <button type="button" id="theme" class="theme-button" aria-label="Theme"></button>
      <div class="languages">{switch}</div></div>
  </header>
  <div class="layout{' with-rail' if rail else ''}">
  <main class="content">
{body}
  </main>
  {rail}
  </div>
  {pager}
  <footer class="footer"><p>{t["credit"]}</p></footer>
</div>
</body>
</html>
'''


def pager_html(lang, prev, nxt):
    t = TEXT[lang]
    left = f'<a class="prev" href="{prev[0]}"><span>← {t["prev"]}</span>{prev[1]}</a>' if prev else '<span></span>'
    right = f'<a class="next" href="{nxt[0]}"><span>{t["next"]} →</span>{nxt[1]}</a>' if nxt else '<span></span>'
    return f'<nav class="pager">{left}{right}</nav>'


def home_body(lang, root, notes, exam_info, counts):
    t = TEXT[lang]
    other = 'tr' if lang == 'en' else 'en'
    folder = f'{root}{lang}/'
    rows = ''.join(f'<h3 class="home-group">{t["grp_" + g]}</h3><ol class="home-toc">'
                   + ''.join(f'<li><a href="{folder}{p["file"]}"><span class="secnum">{p["number"]}</span><span>{short_title(p)}</span></a></li>'
                             for p in notes if note_group(p) == g) + '</ol>'
                   for g in ('main', 'extra', 'review'))
    # pages opened by the seven layers of the figure: point set, topology, charts, tangent plane,
    # vector field, flow, parallel transport
    by_number = {int(p['number']): f'{folder}{p["file"]}' for p in notes}
    layer_links = json.dumps([by_number[n] for n in (1, 1, 3, 9, 10, 16, 18)])
    panels = {}
    for e in EXAM_PAGES + [PROJECT_PAGE] + MOCK_PAGES:
        if e['key'] == 'project':
            info = t['project_intro']
        else:
            info = f'{exam_info[e["key"]]}. {counts[e["key"]]} {t["questions"]}.'
        pdf_links = (f'     <a href="{root}{e["pdf"][lang]}">{t["pdf_here"]}</a> · <a href="{root}{e["pdf"][other]}">{t["pdf_other"]}</a>'
                     if 'pdf' in e else '')            # the project page has no PDF
        panels[e['key']] = (f'''<section class="exam-panel">
  <h3>{e["title"][lang]}</h3>
  <p class="exam-topics">{info}</p>
  <p class="exam-links"><a class="button" href="{root}{lang}/{e["file"][lang]}">{t["open_page"]}</a>
{pdf_links}</p>
</section>''')
    return f'''<section class="hero">
<div class="hero-text">
<h1 class="home-title">{t["course"]}</h1>
<p class="home-sub">{t["notes"]} · {t["intro"]}</p>
<p>{t["credit"]} {t["added"]}</p>
<p class="downloads"><a class="button" href="{root}{PDF["tr"]}">{t["download_tr"]}</a>
  <a class="button" href="{root}{PDF["en"]}">{t["download_en"]}</a></p>
</div>
<div class="hero-art" aria-hidden="true"></div>
</section>
<h2>{t["layers"]}</h2>
<p>{t["layers_intro"]}</p>
<div class="demo" data-demo="whole" data-links='{layer_links}'></div>
<h2>{t["contents"]}</h2>
{rows}
<h2 id="exams">{t["grp_exercises"]}</h2>
<div class="exam-panels">
{"".join(panels[e["key"]] for e in EXAM_PAGES)}
</div>
<h2 id="mock-exams">{t["grp_mock"]}</h2>
<p>{t["mock_intro"]}</p>
<div class="exam-panels">
{"".join(panels[e["key"]] for e in MOCK_PAGES)}
</div>
<h2 id="project">{t["grp_project"]}</h2>
<div class="exam-panels">
{panels["project"]}
</div>'''


EXAM_TOPICS = {
    'en': {'midterm': 'Topological manifold · charts and atlas · differentiable maps, derivative map, immersion · tangent vector and tangent space · 1-forms · tensors · Lie bracket',
           'final': 'Lie bracket and Lie derivative · φ-related vector fields · 1-parameter groups · affine connection · torsion and curvature · Bianchi identities',
           'mock_midterm': 'Three midterm-style mock exams: manifold and atlas, tangent space, 1-forms and tensors, immersion and submersion, Lie bracket',
           'mock_final': 'One final-style mock exam covering every final topic: Lie bracket, φ-relatedness, flows, Lie derivative, connection, torsion and curvature, Bianchi'},
    'tr': {'midterm': 'Topolojik manifold · harita ve atlas · diferansiyellenebilir dönüşüm, türev dönüşümü, immersiyon · tanjant vektör ve tanjant uzay · 1-formlar · tensörler · Lie parantezi',
           'final': 'Lie parantezi ve Lie türevi · φ-bağlı vektör alanları · 1-parametreli gruplar · afin konneksiyon · torsiyon ve eğrilik · Bianchi özdeşlikleri',
           'mock_midterm': 'Vize tarzı üç deneme sınavı: manifold ve atlas, tanjant uzay, 1-formlar ve tensörler, immersiyon ve submersiyon, Lie parantezi',
           'mock_final': 'Bütün final konularını kapsayan bir deneme sınavı: Lie parantezi, φ-bağlılık, akış, Lie türevi, konneksiyon, torsiyon ve eğrilik, Bianchi'},
}


def redirect(target):
    return (f'<!DOCTYPE html><html><head><meta charset="utf-8"><title>Redirect</title>'
            f'<meta http-equiv="refresh" content="0; url={target}"><link rel="canonical" href="{target}">'
            f'</head><body><a href="{target}">{target}</a></body></html>\n')


# ---------------------------------------------------------------------------- search and page contents
# The search shows plain text, so the formulas are written with Unicode signs: \alpha -> α, x^2 -> x², \pdd{x} -> ∂/∂x.
# Only signs of the basic plane (no 𝔼): the snippets are cut by position and must not split a character.
TEX_SIGNS = {
    'alpha': 'α', 'beta': 'β', 'gamma': 'γ', 'delta': 'δ', 'epsilon': 'ϵ', 'varepsilon': 'ε', 'zeta': 'ζ', 'eta': 'η',
    'theta': 'θ', 'vartheta': 'ϑ', 'iota': 'ι', 'kappa': 'κ', 'lambda': 'λ', 'mu': 'μ', 'nu': 'ν', 'xi': 'ξ', 'pi': 'π',
    'rho': 'ρ', 'sigma': 'σ', 'tau': 'τ', 'phi': 'ϕ', 'varphi': 'φ', 'chi': 'χ', 'psi': 'ψ', 'omega': 'ω',
    'Gamma': 'Γ', 'Delta': 'Δ', 'Theta': 'Θ', 'Lambda': 'Λ', 'Sigma': 'Σ', 'Phi': 'Φ', 'Psi': 'Ψ', 'Omega': 'Ω',
    'R': 'ℝ', 'E': 'E', 'n': '∇', 'nabla': '∇', 'Lie': 'ℒ', 'vf': 'χ(M)', 'Cinf': 'C^∞', 'partial': '∂',
    'in': '∈', 'notin': '∉', 'to': '→', 'mapsto': '↦', 'longmapsto': '⟼', 'circ': '∘', 'times': '×', 'otimes': '⊗',
    'cdot': '·', 'dots': '…', 'ldots': '…', 'cdots': '⋯', 'vdots': '⋮', 'Rightarrow': '⇒', 'Longrightarrow': '⟹',
    'Leftarrow': '⇐', 'iff': '⟺', 'Longleftrightarrow': '⟺', 'leftrightarrow': '↔', 'longleftrightarrow': '⟷',
    'leftarrow': '←', 'longrightarrow': '⟶', 'leadsto': '⇝', 'subset': '⊂', 'subseteq': '⊆', 'supset': '⊃',
    'mid': '|', 'neq': '≠', 'ne': '≠', 'le': '≤', 'leq': '≤', 'ge': '≥', 'geq': '≥', 'approx': '≈', 'sim': '∼',
    'simeq': '≃', 'cong': '≅', 'equiv': '≡', 'forall': '∀', 'exists': '∃', 'cap': '∩', 'cup': '∪', 'bigcup': '⋃',
    'bigcap': '⋂', 'bigsqcup': '⨆', 'setminus': '∖', 'emptyset': '∅', 'infty': '∞', 'pm': '±', 'square': '□',
    'bullet': '•', 'wedge': '∧', 'vee': '∨', 'int': '∫', 'sum': 'Σ', 'prod': 'Π', 'lVert': '‖', 'rVert': '‖',
    'langle': '⟨', 'rangle': '⟩', 'lbrack': '[', 'rbrack': ']', 'checkmark': '✓', 'quad': ' ', 'qquad': ' ',
    'not': '¬', 'perp': '⊥', 'parallel': '∥', 'star': '⋆', 'ast': '∗', 'hbar': 'ħ', 'ell': 'ℓ',
}
TEX_WORDS = {'sin', 'cos', 'tan', 'exp', 'log', 'ln', 'lim', 'det', 'dim', 'min', 'max', 'sup', 'inf', 'arcsin',
             'arccos', 'arctan', 'rank', 'Span', 'codim', 'Ad', 'SO', 'Log', 'Exp', 'tr'}
TEX_ALIAS = {'boy': 'dim', 'cek': 'Ker', 'Ker': 'Ker'}
TEX_DROP = {'big', 'Big', 'bigg', 'Bigg', 'left', 'right', 'displaystyle', 'textstyle', 'mathrm', 'mathsf', 'mathcal',
            'mathfrak', 'mathbf', 'mathbb', 'textbf', 'textit', 'emph', 'boxed', 'operatorname', 'text', 'mbox',
            'limits', 'nolimits', 'linebreak', 'nonumber', 'notag', 'hfill', 'underbrace', 'overbrace'}
TEX_ACCENTS = {'widetilde': '\u0303', 'tilde': '\u0303', 'hat': '\u0302', 'widehat': '\u0302', 'vec': '\u20d7',
               'dot': '\u0307', 'ddot': '\u0308', 'bar': '\u0305', 'overline': '\u0305'}
SUP = dict(zip('0123456789+-=()nijkrstxyT*', '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱʲᵏʳˢᵗˣʸᵀ*'))
SUB = dict(zip('0123456789+-=()aeijkmnoprstuvx', '₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑᵢⱼₖₘₙₒₚᵣₛₜᵤᵥₓ'))


def tex_plain(tex):
    """A formula as readable plain text (only for the search)."""
    i, n = 0, len(tex)

    def group():                        # the next argument: {...} or one sign
        nonlocal i
        while i < n and tex[i] == ' ':
            i += 1
        if i < n and tex[i] == '{':
            depth, j = 0, i
            while j < n:
                depth += tex[j] == '{'
                depth -= tex[j] == '}'
                if depth == 0:
                    break
                j += 1
            inner, i = tex[i + 1:j], j + 1
            return tex_plain(inner)
        if i < n and tex[i] == '\\':
            m = re.match(r'\\([A-Za-z]+|.)?', tex[i:], re.S)
            i += m.end()
            return tex_plain(m.group(0)) if m.group(1) else ''
        if i < n:
            i += 1
            return tex[i - 1]
        return ''

    def script(s, table, mark):
        s = s.strip()
        if s and all(c in table for c in s):
            return ''.join(table[c] for c in s)
        return mark + (s if len(s) == 1 else '(' + s + ')')

    out = []
    while i < n:
        c = tex[i]
        if c == '\\':
            m = re.match(r'\\([A-Za-z]+)\*?|\\(.?)', tex[i:], re.S)
            i += m.end()
            name = m.group(1)
            if name is None:                                # \, \; \! \\ \{ \}
                ch = m.group(2)
                out.append({'{': '{', '}': '}', '|': '‖', '\\': ' '}.get(ch, ' ' if ch in ',;: ' else ''))
            elif name in ('begin', 'end'):
                group()
            elif name in ('frac', 'dfrac', 'tfrac'):
                a, b = group(), group()
                a = a if len(a) <= 1 else '(' + a + ')'
                b = b if len(b) <= 1 else '(' + b + ')'
                out.append(f'{a}/{b}')
            elif name == 'pd':
                a, b = group(), group()
                out.append(f'∂{a}/∂{b}')
            elif name == 'pdd':
                out.append(f'∂/∂{group()}')
            elif name == 'at':
                a, b = group(), group()
                out.append(f'{a}|_{b}')
            elif name == 'ip':
                a, b = group(), group()
                out.append(f'⟨{a}, {b}⟩')
            elif name == 'sqrt':
                out.append(f'√({group()})')
            elif name in ('xrightarrow', 'xleftarrow'):
                group()
                out.append('→' if name == 'xrightarrow' else '←')
            elif name in ('overset', 'underset', 'stackrel'):
                group()
                out.append(group())
            elif name in TEX_ACCENTS:
                g = group()
                out.append(g + TEX_ACCENTS[name] if len(g) == 1 else g)
            elif name in TEX_SIGNS:
                out.append(TEX_SIGNS[name])
            elif name in TEX_WORDS or name in TEX_ALIAS:
                out.append(TEX_ALIAS.get(name, name) + ' ')
            elif name in ('textcircled',):
                out.append(group())
            elif name in TEX_DROP:
                pass
            else:
                out.append(name)
        elif c in '^_':
            i += 1
            out.append(script(group(), SUP if c == '^' else SUB, c))
        elif c in '{}':
            i += 1
        elif c == '&':
            i += 1
            out.append(' ')
        elif c == '~':
            i += 1
            out.append(' ')
        else:
            out.append(c)
            i += 1
    return re.sub(r' {2,}', ' ', ''.join(out))


def plain_text(body):
    """The text of a piece of a page for the search: formulas readable, no tags."""
    body = re.sub(r'<(span|div) class="math[^"]*">(.*?)</\1>',
                  lambda m: (' ' if m.group(1) == 'div' else '') + tex_plain(html.unescape(m.group(2))) + (' ' if m.group(1) == 'div' else ''),
                  body, flags=re.S)
    body = re.sub(r'<figure class="anim".*?</figure>', ' ', body, flags=re.S)
    body = re.sub(r'</?(span|b|i|em|strong|a|code|sup|sub)\b[^>]*>', '', body)      # inline tags: no space
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', body))).strip()


ANCHOR = re.compile(r'<div class="box [^"]*" id="([^"]+)">|<h2 id="([^"]+)">')


def anchors(body):
    """The boxes and the headings of a page, in order: (position, id, title)."""
    out = []
    for m in ANCHOR.finditer(body):
        if m.group(2):
            end = body.index('</h2>', m.end())
            title = plain_text(body[m.end():end])
        else:
            head = re.match(r'(?:<p>|<div class="problem-head">)?<span class="box-head">(.*?)</span>', body[m.end():m.end() + 80], re.S)
            if not head:
                continue
            title = plain_text(head.group(1))
            rest = body[m.end() + head.end():m.end() + head.end() + 1500]
            if rest.lstrip().startswith('<span class="box-title">'):          # the title may hold formulas: count the spans
                start = rest.index('>') + 1
                depth, k = 1, start
                for t in re.finditer(r'<span\b|</span>', rest[start:]):
                    depth += 1 if t.group(0) == '<span' else -1
                    if depth == 0:
                        k = start + t.start()
                        break
                inner = plain_text(rest[start:k]).strip()
                if inner.startswith('(') and inner.endswith(')'):
                    inner = inner[1:-1].strip()
                title += ' (' + inner + ')'
        out.append((m.start(), m.group(1) or m.group(2), title))
    return out


def search_entries(page_title, url, body):
    """One entry for the start of a page and one for every box or heading: a hit opens the right place."""
    marks = anchors(body)
    starts = [0] + [p for p, _, _ in marks] + [len(body)]
    entries = []
    head = plain_text(body[:starts[1]])
    if head:
        entries.append({'t': page_title, 'p': '', 'u': url, 'x': head})
    for k, (pos, ident, title) in enumerate(marks):
        entries.append({'t': title, 'p': page_title, 'u': f'{url}#{ident}', 'x': plain_text(body[pos:starts[k + 2]])})
    return entries


def search_index(lang, items):
    data = []
    for t, u, x in items:
        data += search_entries(t, u, x)
    return f'window.SEARCH_INDEX = {json.dumps(data, ensure_ascii=False, separators=(",", ":"))};\n'


def toc_rail(lang, body):
    """The same list at the right of the text, for wide screens (style.css shows it from 97rem)."""
    marks = anchors(body)
    if len(marks) < 2:
        return ''
    word = 'Bu sayfada' if lang == 'tr' else 'On this page'
    heads = set(re.findall(r'<h2 id="([^"]+)">', body))
    cls = {i: ' class="h2"' for i in heads}
    items = ''.join(f'<li{cls.get(i, "")}><a href="#{i}">{html.escape(t)}</a></li>' for _, i, t in marks)
    return f'<aside class="toc-rail" aria-label="{word}"><p>{word}</p><ol>{items}</ol></aside>'


def on_this_page(lang, body):
    """A short list of the definitions, theorems, examples and headings of a long page."""
    marks = anchors(body)
    if len(marks) < 5:
        return ''
    word = 'Bu sayfada' if lang == 'tr' else 'On this page'
    heads = set(re.findall(r'<h2 id="([^"]+)">', body))
    cls = {i: ' class="h2"' for i in heads}
    items = ''.join(f'<li{cls.get(i, "")}><a href="#{i}">{html.escape(t)}</a></li>' for _, i, t in marks)
    return f'<details class="onpage"><summary>{word} ({len(marks)})</summary><ol>{items}</ol></details>\n'


# ---------------------------------------------------------------------------- main
def main():
    FIGURES.mkdir(parents=True, exist_ok=True)
    (SITE / 'en').mkdir(exist_ok=True)
    (SITE / 'tr').mkdir(exist_ok=True)
    unknown = set()
    built = {}
    for lang in ('en', 'tr'):
        figures = []
        notes, conv = build_notes(lang, figures)
        exams = {}
        for e in EXAM_PAGES + MOCK_PAGES:
            source = EXAMS / e['key'] / 'latex' / f'{e["key"]}_{lang}.tex'
            if source.exists():
                exams[e['key']] = build_exam(lang, e['key'], figures)
        names = make_figures(lang, figures)
        # the project page: its TikZ pictures need the colours of the slides
        project_figures = []
        project = build_exam(lang, 'project', project_figures, COURSE_PROJECT / 'web' / lang / 'project.tex',
                             PROJECT_PAGE['file'][lang])
        project_names = make_figures(lang, project_figures, PROJECT_TIKZ)
        labels = dict(conv.labels)
        unknown |= conv.unknown | project[2].unknown | {u for x in exams.values() for u in x[2].unknown}
        built[lang] = (notes, exams, names, labels, project, project_names)

    assert len(built['en'][0]) == len(built['tr'][0]), 'the two editions must have the same sections'
    for lang in ('en', 'tr'):
        notes, exams, names, labels, project, project_names = built[lang]
        other = 'tr' if lang == 'en' else 'en'
        other_notes = built[other][0]
        t = TEXT[lang]
        home_href = '../index.html' if lang == 'en' else 'index.html'
        search = []
        for k, p in enumerate(notes):
            root = '../'
            body = put_references(put_figures(p['body'], names, root), labels)
            content = f'<h1><span class="secnum">{p["number"]}</span> {p["title"]}</h1>\n{on_this_page(lang, body)}{body}'
            prev = (notes[k - 1]['file'], notes[k - 1]['title']) if k > 0 else None
            nxt = (notes[k + 1]['file'], notes[k + 1]['title']) if k + 1 < len(notes) else None
            crumbs = [f'<a href="{home_href}">{t["home"]}</a>', f'{t["notes"]}', p['title']]
            page = frame(lang, root, f'{p["number"]}. {p["plain"]} · {t["course"]}', crumbs, content,
                         sidebar(lang, root, notes, p['file'], p['headings']),
                         f'../{other}/{other_notes[k]["file"]}', pager_html(lang, prev, nxt))
            (SITE / lang / p['file']).write_text(page)
            search.append((f'{p["number"]}. {p["plain"]}', f'{lang}/{p["file"]}', body))
        for e in EXAM_PAGES + MOCK_PAGES:
            if e['key'] not in exams:
                continue
            body, headings, conv = exams[e['key']]
            body = put_references(put_figures(body, names, '../'), {**labels, **conv.labels}, notes=notes, notes_lang=lang)
            content = f'<h1>{e["title"][lang]}</h1>\n{on_this_page(lang, body)}{body}'
            group = t['grp_mock'] if e in MOCK_PAGES else t['grp_exercises']
            crumbs = [f'<a href="{home_href}">{t["home"]}</a>', group, e['title'][lang]]
            page = frame(lang, '../', f'{e["title"][lang]} · {t["course"]}', crumbs, content,
                         sidebar(lang, '../', notes, None, headings, e['key']),
                         f'../{other}/{e["file"][other]}', pdf=(e['pdf'], e['short'][lang]))
            (SITE / lang / e['file'][lang]).write_text(page)
            search.append((e['title'][lang], f'{lang}/{e["file"][lang]}', body))
        # the course project
        e = PROJECT_PAGE
        body, headings, pconv = project
        body = put_images(put_figures(body, project_names, '../'), lang, pconv.images, '../')
        body = put_references(body, {**labels, **pconv.labels}, notes=notes, notes_lang=lang)
        crumbs = [f'<a href="{home_href}">{t["home"]}</a>', t['grp_project'], e['title'][lang]]
        page = frame(lang, '../', f'{e["title"][lang]} · {t["course"]}', crumbs, f'<h1>{e["heading"][lang]}</h1>\n{on_this_page(lang, body)}{body}',
                     sidebar(lang, '../', notes, None, headings, e['key']),
                     f'../{other}/{e["file"][other]}')
        (SITE / lang / e['file'][lang]).write_text(page)
        search.append((e['title'][lang], f'{lang}/{e["file"][lang]}', body))
        # home page: English at the top of the site, Turkish in tr/
        root = '' if lang == 'en' else '../'
        home = frame(lang, root, f'{t["course"]} · {t["notes"]}', [t['home']],
                     home_body(lang, root, notes, EXAM_TOPICS[lang], {k: v[2].problem_counter for k, v in exams.items()}),
                     sidebar(lang, root, notes, None, []),
                     'tr/index.html' if lang == 'en' else '../index.html', layers=True)
        (SITE / ('index.html' if lang == 'en' else 'tr/index.html')).write_text(home)
        (ASSETS / f'search-{lang}.js').write_text(search_index(lang, search))

    # old addresses of the site keep working
    (SITE / 'Diferansiyellenebilir_Manifoldlar.html').write_text(redirect('tr/index.html'))
    (SITE / 'Differentiable_Manifolds.html').write_text(redirect('index.html'))
    # remove pictures that are no longer used
    used = set(built['en'][2]) | set(built['tr'][2]) | set(built['en'][5]) | set(built['tr'][5])
    for f in FIGURES.glob('*.svg'):
        if f.name not in used:
            f.unlink()
    for name in ('style.css', 'site.js', 'torus.js', 'layers.js', 'figures.js', 'preview.png'):   # preview.png: the link preview card
        shutil.copyfile(BUILDER / name, ASSETS / name)
    (ASSETS / 'project').mkdir(exist_ok=True)
    # the numbers of the animations; the website does not talk about the solvers, so the copy has no
    # iteration counts and no solver words (the file of the course project itself is not changed)
    data = (COURSE_PROJECT / 'web/veri/project_data.js').read_text()
    data = data.replace('// solver output of the course project -- do not edit', '// results of the course project -- do not edit')
    data = re.sub(r',"iterations":\d+|"iterations":\d+,', '', data)
    (ASSETS / 'project/project_data.js').write_text(data)
    print('pages:', len(built['en'][0]), 'sections per language, figures:', len(used))
    if unknown:
        print('UNKNOWN LaTeX:', sorted(unknown))


if __name__ == '__main__':
    main()
