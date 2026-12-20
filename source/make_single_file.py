"""Pack the source files into the two pages of the website (English and Turkish).
Run:  python3 make_single_file.py
Run it again after changing anything in css/ or js/."""
import base64, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def pack_css(match):
    """Put a css file, with its fonts, inside the page."""
    path = ROOT / match[1]
    css = path.read_text()
    # KaTeX also lists old .woff and .ttf fonts; browsers only need .woff2
    css = re.sub(r',url\([^)]*\.(?:woff|ttf)\) format\("[a-z]+"\)', '', css)

    def font(m):
        data = base64.b64encode((path.parent / m[1]).read_bytes()).decode()
        return f'url(data:font/woff2;base64,{data})'
    return '<style>\n' + re.sub(r'url\(([^)]*\.woff2)\)', font, css) + '\n</style>'


def pack_js(match):
    return '<script>\n' + (ROOT / match[1]).read_text() + '\n</script>'


def replace_once(text, old, new):
    assert text.count(old) == 1, f'not found exactly once: {old}'
    return text.replace(old, new)


def build(src, dest):
    page = (ROOT / src).read_text()
    page = re.sub(r'<link rel="stylesheet" href="([^"]+)">', pack_css, page)
    page = re.sub(r'<script src="([^"]+)"></script>', pack_js, page)
    # The finished pages are one folder higher than the source files.
    page = replace_once(page, "'../notes/Differentiable_Manifolds_Lecture_Notes.pdf'", "'notes/Differentiable_Manifolds_Lecture_Notes.pdf'")
    page = replace_once(page, "'../notes/Diferansiyellenebilir_Manifoldlar_Ders_Notlari.pdf'", "'notes/Diferansiyellenebilir_Manifoldlar_Ders_Notlari.pdf'")
    page = replace_once(page, "tr: 'index_tr.html'", "tr: 'Diferansiyellenebilir_Manifoldlar.html'")
    out = ROOT.parent / dest
    out.write_text(page)
    print(out, round(out.stat().st_size / 1e6, 2), 'MB')


build('index.html', 'index.html')
build('index_tr.html', 'Diferansiyellenebilir_Manifoldlar.html')
