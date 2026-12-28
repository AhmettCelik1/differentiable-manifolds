"""
latex.py  --  Turns the LaTeX of the lecture notes into HTML.

Only the part of LaTeX that the notes use is supported:
sections, theorem-like boxes, lists, tables, bold/italic text, references,
math (left as TeX, KaTeX draws it in the browser) and TikZ pictures
(cut out here, build.py turns them into SVG files).

Unknown commands are collected in Converter.unknown so that build.py can report them.
"""
import html
import re

# Words that change with the language
WORDS = {
    'tr': {'tanim': 'Tanım', 'lemma': 'Lemma', 'teorem': 'Teorem', 'onerme': 'Önerme', 'ornek': 'Örnek',
           'nott': 'Not', 'soru': 'Soru', 'cozum': 'Çözüm', 'proof': 'İspat', 'ek': 'Ek açıklama',
           'section': 'Bölüm', 'problem': 'Soru', 'solution': 'Çözüm', 'ipucu': 'İpucu', 'ozet': 'Özet',
           'kolay': 'Kolay', 'orta': 'Orta', 'zor': 'Zor',
           'show': 'Çözümü göster'},
    'en': {'tanim': 'Definition', 'lemma': 'Lemma', 'teorem': 'Theorem', 'onerme': 'Proposition', 'ornek': 'Example',
           'nott': 'Remark', 'soru': 'Question', 'cozum': 'Solution', 'proof': 'Proof', 'ek': 'Added note',
           'section': 'Section', 'problem': 'Question', 'solution': 'Solution', 'ipucu': 'Tip', 'ozet': 'Summary',
           'kolay': 'Easy', 'orta': 'Medium', 'zor': 'Hard',
           'show': 'Show the solution'},
}

NUMBERED = ['tanim', 'lemma', 'teorem', 'onerme', 'ornek']      # share one counter per section
UNNUMBERED = ['nott', 'soru', 'cozum', 'proof', 'ek', 'ipucu', 'ozet']
MATH_ENVS = ['align*', 'align', 'equation*', 'equation', 'gather*']

# Commands that only change the look in the PDF: they are dropped
IGNORED = {'small', 'scriptsize', 'footnotesize', 'large', 'Large', 'normalsize', 'bfseries', 'itshape',
           'centering', 'noindent', 'medskip', 'smallskip', 'bigskip', 'newpage', 'clearpage', 'nobreak',
           'linebreak', 'allowbreak', 'raggedright', 'normalfont', 'upshape', 'mdseries',
           'genistablo'}   # genistablo: wider table rows in the PDF only
IGNORED_WITH_ARG = {'vspace', 'vspace*', 'color', 'hspace*', 'phantomsection', 'addcontentsline', 'pagetitle', 'needspace'}
SYMBOLS = {'yildiz': '<span class="star">⊛</span>\u00a0', 'textbullet': '•', 'checkmark': '✓', 'S': '§',
           'quad': '\u2003', 'qquad': '\u2003\u2003', 'ldots': '…', 'dots': '…', 'LaTeX': 'LaTeX',
           'hfill': '<span class="hfill"></span>', 'ss': 'ß', 'textendash': '–', 'textemdash': '—'}
ESCAPES = {',': '\u2009', ';': ' ', ' ': ' ', '\n': ' ', '&': '&amp;', '%': '%', '_': '_', '#': '#',
           '{': '{', '}': '}', '$': '$', '-': '', '/': ''}


def strip_comments(text):
    """Removes % comments (not \\%), together with the line end, like TeX does."""
    return re.sub(r'(?<!\\)%[^\n]*\n?[ \t]*', '', text)


def matching(text, i, open_char='{', close_char='}'):
    """text[i] is an opening bracket: returns the index of its closing bracket."""
    depth = 0
    while i < len(text):
        c = text[i]
        if c == '\\':
            i += 2
            continue
        if c == open_char:
            depth += 1
        elif c == close_char:
            depth -= 1
            if depth == 0:
                return i
        i += 1
    raise ValueError('no closing bracket: ' + text[max(0, i - 80):i])


def env_end(text, i, name):
    """i is just after \\begin{name}...: returns (start of \\end{name}, index after it)."""
    begin, end = '\\begin{' + name + '}', '\\end{' + name + '}'
    depth = 1
    while True:
        b, e = text.find(begin, i), text.find(end, i)
        if e < 0:
            raise ValueError('missing ' + end)
        if 0 <= b < e:
            depth += 1
            i = b + len(begin)
        else:
            depth -= 1
            if depth == 0:
                return e, e + len(end)
            i = e + len(end)


def split_top(text, separator):
    """Splits text at separator, but only where it is not inside {...} or an environment."""
    parts, depth, start, i = [], 0, 0, 0
    while i < len(text):
        if text.startswith('\\begin{', i):
            name = text[i + 7:text.index('}', i)]
            i = env_end(text, text.index('}', i) + 1, name)[1]
            continue
        c = text[i]
        if c == '\\' and not text.startswith(separator, i):
            i += 2
            continue
        if c == '{':
            depth += 1
        elif c == '}':
            depth -= 1
        elif depth == 0 and text.startswith(separator, i):
            after = i + len(separator)
            # \item must not be the start of a longer command such as \itemsep
            if not (separator[-1].isalpha() and after < len(text) and text[after].isalpha()):
                parts.append(text[start:i])
                start = i = after
                continue
        i += 1
    parts.append(text[start:])
    return parts


def roman(n):
    return ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii'][n - 1]


def plain_title(tex):
    """Section title as plain text (for <title> and the search index)."""
    tex = tex.replace('$SO(3)$', 'SO(3)').replace('$\\phi$', 'φ').replace('$\\E^n$', 'Eⁿ')
    tex = re.sub(r'\\[a-zA-Z]+\s*', '', tex)
    return re.sub(r'[${}]', '', tex).strip()


class Converter:
    """Converts one document (the notes of one language, or one exam page)."""

    def __init__(self, lang, figure_tex):
        self.lang = lang
        self.words = WORDS[lang]
        self.figures = figure_tex          # list shared by all documents of a language: TikZ sources
        self.math = []                     # (display?, TeX) found in the current text
        self.labels = {}                   # label -> (kind word, number, page, anchor)
        self.unknown = set()
        self.page = ''                     # file name of the page being written
        self.section = 0
        self.counter = 0
        self.problem_counter = 0
        self.subsection = 0
        self.env_stack = []                # [kind, number, anchor] of the open numbered boxes
        self.list_depth = {'itemize': 0, 'enumerate': 0}
        self.headings = []                 # (anchor, html) of the subsections of the page
        self.sub_tag = 'h2'                 # \subsection: h2 in the notes, h3 below the h2 sections of a single page
        self.images = []                   # \\image{name}: picture files (build.py puts their address in)

    # ------------------------------------------------------------------ cutting out
    def cut_figures(self, text):
        """Replaces every tikzpicture by \\FIG{n}; the TikZ source goes to self.figures."""
        def keep(m):
            self.figures.append(m[0])
            return '\\FIG{%d}' % (len(self.figures) - 1)
        return re.sub(r'\\begin\{tikzpicture\}.*?\\end\{tikzpicture\}', keep, text, flags=re.S)

    def cut_math(self, text):
        """Replaces the math by markers: \\x01n\\x02 (inline) and \\x03n\\x04 (display)."""
        out, i = [], 0
        while i < len(text):
            c = text[i]
            if c == '\\' and text.startswith('\\[', i):
                j = text.index('\\]', i)
                out.append(self.display(text[i + 2:j]))
                i = j + 2
            elif c == '\\' and text.startswith('\\begin{', i) and text[i + 7:text.index('}', i)] in MATH_ENVS:
                name = text[i + 7:text.index('}', i)]
                start = text.index('}', i) + 1
                body_end, i = env_end(text, start, name)
                out.append(self.aligned(text[start:body_end]))
            elif c == '\\':
                out.append(text[i:i + 2])
                i += 2
            elif c == '$':
                j, depth = i + 1, 0             # find the closing $ that is not inside {...}
                while not (text[j] == '$' and depth == 0):
                    if text[j] == '\\':
                        j += 1
                    elif text[j] == '{':
                        depth += 1
                    elif text[j] == '}':
                        depth -= 1
                    j += 1
                self.math.append((False, text[i + 1:j].strip()))
                out.append('\x01%d\x02' % (len(self.math) - 1))
                i = j + 1
            else:
                out.append(c)
                i += 1
        return ''.join(out)

    def display(self, tex):
        self.math.append((True, tex.strip()))
        return '\x03%d\x04' % (len(self.math) - 1)

    def aligned(self, body):
        """align* becomes 'aligned' (KaTeX); an \\intertext{...} splits it into two blocks."""
        pieces, rest = [], body
        while '\\intertext{' in rest:
            k = rest.index('\\intertext{')
            close = matching(rest, k + 10)
            pieces.append(('math', rest[:k]))
            pieces.append(('text', rest[k + 11:close]))
            rest = rest[close + 1:]
        pieces.append(('math', rest))
        out = []
        for kind, part in pieces:
            if kind == 'text':
                out.append('\n\n' + self.cut_math(part) + '\n\n')
            else:
                part = part.strip()
                part = re.sub(r'^\\\\|\\\\\s*$', '', part).strip()   # an empty first/last line
                if part:
                    out.append(self.display('\\begin{aligned}' + part + '\\end{aligned}'))
        return ''.join(out)

    # ------------------------------------------------------------------ parsing text
    def parts(self, text):
        """Converts text to a list of parts: ('inline', html), ('block', html) or ('par',)."""
        out, i, n = [], 0, len(text)
        buffer = []

        def flush():
            if buffer:
                out.append(('inline', ''.join(buffer)))
                buffer.clear()

        while i < n:
            c = text[i]
            if c == '\n':
                j = i + 1
                while j < n and text[j] in ' \t':
                    j += 1
                if j < n and text[j] == '\n':       # empty line: new paragraph
                    flush()
                    out.append(('par',))
                    while j < n and text[j] in ' \t\n':
                        j += 1
                    i = j
                else:
                    buffer.append(' ')
                    i += 1
            elif c == '\x01':
                j = text.index('\x02', i)
                buffer.append(self.math_html(int(text[i + 1:j])))
                i = j + 1
            elif c == '\x03':
                j = text.index('\x04', i)
                flush()
                out.append(('block', self.math_html(int(text[i + 1:j]))))
                i = j + 1
            elif c == '\\':
                flush_needed, result, i = self.command(text, i)
                if flush_needed:
                    flush()
                    out.extend(result)
                else:
                    buffer.append(result)
            elif c == '{':
                close = matching(text, i)
                inner = self.parts(text[i + 1:close])
                if any(p[0] != 'inline' for p in inner):
                    flush()
                    out.extend(inner)
                else:
                    buffer.append(''.join(p[1] for p in inner))
                i = close + 1
            elif c == '}':
                i += 1
            elif c == '~':
                buffer.append('\u00a0')
                i += 1
            elif text.startswith('---', i):
                buffer.append('—')
                i += 3
            elif text.startswith('--', i):
                buffer.append('–')
                i += 2
            elif text.startswith('``', i):
                buffer.append('“')
                i += 2
            elif text.startswith("''", i):
                buffer.append('”')
                i += 2
            else:
                buffer.append(html.escape(c, quote=False))
                i += 1
        flush()
        return out

    def inline(self, text):
        """Converts a short piece (title, table cell) that has no paragraphs."""
        return ''.join(p[1] for p in self.parts(text) if p[0] != 'par')

    def blocks(self, text):
        """Converts text to HTML with <p> paragraphs."""
        return self.paragraphs(self.parts(text))

    @staticmethod
    def paragraphs(parts):
        html_out, line = [], []

        def close():
            joined = ''.join(line).strip()
            if joined:
                html_out.append('<p>' + joined + '</p>')
            line.clear()
        for p in parts:
            if p[0] == 'inline':
                line.append(p[1])
            elif p[0] == 'par':
                close()
            else:
                close()
                html_out.append(p[1])
        close()
        return '\n'.join(html_out)

    def math_html(self, k):
        display, tex = self.math[k]
        tex = html.escape(tex, quote=False)
        if display:
            return f'<div class="math display">{tex}</div>'
        return f'<span class="math">{tex}</span>'

    # ------------------------------------------------------------------ commands
    def argument(self, text, i):
        """Reads {argument} after optional spaces. Returns (argument, index after it)."""
        while i < len(text) and text[i] in ' \t\n':
            i += 1
        if i < len(text) and text[i] == '{':
            close = matching(text, i)
            return text[i + 1:close], close + 1
        return text[i], i + 1          # a single token such as \pd fy

    @staticmethod
    def optional(text, i):
        """Reads [option] right after i. Returns (option or None, index after it)."""
        if i < len(text) and text[i] == '[':
            close = matching(text, i, '[', ']')
            return text[i + 1:close], close + 1
        return None, i

    def command(self, text, i):
        """text[i] is a backslash. Returns (is block?, html or parts, new index)."""
        m = re.match(r'\\([a-zA-Z]+\*?|.)', text[i:], re.S)
        name, i = m[1], i + len(m[0])
        if name.isalpha() or name.endswith('*'):
            skip = re.match(r'[ \t]*\n?[ \t]*', text[i:])   # TeX skips spaces after a command word
            after_space = i + skip.end() if not text[i + skip.end():i + skip.end() + 1] == '\n' else i
        else:
            after_space = i
        if name == 'begin':
            env = text[i + 1:text.index('}', i)]
            start = text.index('}', i) + 1
            body_end, end = env_end(text, start, env)
            return True, self.environment(env, text[start:body_end]), end
        if name in ('section', 'section*', 'subsection', 'subsection*'):
            title, i = self.argument(text, i)
            return True, [self.heading(name, title)], i
        if name in ('textbf', 'textit', 'emph', 'underline', 'texttt', 'textrm', 'textsf', 'mbox', 'text'):
            arg, i = self.argument(text, i)
            tag = {'textbf': 'strong', 'textit': 'em', 'emph': 'em', 'underline': 'u', 'texttt': 'code'}.get(name)
            inner = self.inline(arg)
            return False, f'<{tag}>{inner}</{tag}>' if tag else inner, i
        if name == 'textcolor':
            _, i = self.argument(text, i)
            arg, i = self.argument(text, i)
            return False, self.inline(arg), i
        if name == 'textcircled':
            arg, i = self.argument(text, i)
            digit = re.sub(r'\\[a-z]+|[{}\s]', '', arg)
            return False, chr(0x245F + int(digit)) if digit.isdigit() else self.inline(arg), i
        if name == 'FIG':
            arg, i = self.argument(text, i)
            return False, '\x05FIG%s\x06' % arg, i
        if name == 'image':                         # \image[caption]{file}: a picture or an animation
            caption, i = self.optional(text, i)
            arg, i = self.argument(text, i)
            self.images.append(arg.strip())
            css = ' animation' if arg.strip().endswith('.gif') else ''
            cap = f'<figcaption>{self.inline(caption)}</figcaption>' if caption else ''
            return True, [('block', f'<figure class="picture{css}">\x0eIMG{len(self.images) - 1}\x0f{cap}</figure>')], i
        if name == 'animasyon':                     # \animasyon[caption]{name}: an animation of figures.js
            caption, i = self.optional(text, i)    # (the command is empty in the PDF of the notes)
            arg, i = self.argument(text, i)
            if caption and caption.startswith('{') and caption.endswith('}'):
                caption = caption[1:-1]             # [{...}]: braces keep a ] of the caption from LaTeX
            cap = f'<figcaption>{self.inline(caption)}</figcaption>' if caption else ''
            word = 'Animasyon' if self.lang == 'tr' else 'Animation'
            return True, [('block', f'<figure class="anim" data-anim="{html.escape(arg.strip())}">'
                                    f'<canvas role="img" aria-label="{word}"></canvas>{cap}</figure>')], i
        if name == 'label':
            arg, i = self.argument(text, i)
            return False, self.label(arg), i
        if name == 'notesref':                      # link to a section of the lecture notes
            arg, i = self.argument(text, i)
            return False, '\x07sec|%s\x08' % arg.strip(), i
        if name in ('ref', 'fullref', 'pageref'):
            arg, i = self.argument(text, i)
            mode = 'number' if name == 'ref' else 'full'
            return False, '\x07%s|%s\x08' % (mode, arg), i
        if name in ('\\', 'newline'):
            _, i = self.optional(text, i)
            return False, '<br>', i
        if name == 'par':
            return True, [('par',)], after_space
        if name in IGNORED:
            return False, '', after_space
        if name in IGNORED_WITH_ARG:
            _, i = self.argument(text, i)
            return False, '', i
        if name == 'hspace':
            _, i = self.argument(text, i)
            return False, ' ', i
        if name in SYMBOLS:
            return False, SYMBOLS[name], after_space
        if name in ESCAPES:
            return False, ESCAPES[name], i
        self.unknown.add('\\' + name)
        return False, html.escape('\\' + name), i

    def heading(self, name, title):
        """A \\subsection inside a page (the \\section titles are made by build.py)."""
        if name == 'subsection':
            self.subsection += 1
            number = f'{self.section}.{self.subsection}'
            anchor = f's{self.section}-{self.subsection}'
            label = f'<span class="secnum">{number}</span> '
        else:
            anchor = f's{self.section}-x{len(self.headings) + 1}'
            label = ''
        inner = self.inline(title)
        self.headings.append((anchor, label + inner))
        tag = self.sub_tag if name.startswith('subsection') else 'h1'
        return ('block', f'<{tag} id="{anchor}">{label}{inner}</{tag}>')

    def label(self, key):
        anchor = 'l-' + re.sub(r'[^a-zA-Z0-9]+', '-', key)
        if self.env_stack:
            kind, number, env_anchor = self.env_stack[-1]
            self.labels[key] = (kind, number, self.page, env_anchor)
            return ''
        self.labels[key] = (self.words['section'], str(self.section), self.page, anchor)
        return f'<span id="{anchor}"></span>'

    # ------------------------------------------------------------------ environments
    def environment(self, env, body):
        if env in NUMBERED or env in UNNUMBERED or env in ('problem', 'solution'):
            return [('block', self.box(env, body))]
        if env in ('itemize', 'enumerate'):
            return [('block', self.list_html(env, body))]
        if env == 'center':
            return [('block', '<div class="center">' + self.blocks(body) + '</div>')]
        if env == 'tabular':
            return [('block', self.table(body))]
        if env == 'sekil':                          # \begin{sekil}[caption] TikZ \end{sekil}
            caption, k = self.optional(body, 0)
            cap = f'<figcaption>{self.inline(caption)}</figcaption>' if caption else ''
            return [('block', '<figure class="picture">' + self.inline(body[k:]) + cap + '</figure>')]
        if env == 'sonuc':                          # the key result of a step, without a heading
            return [('block', '<div class="box result">' + self.blocks(body) + '</div>')]
        if env == 'quote':
            return [('block', '<div class="quote">' + self.blocks(body) + '</div>')]
        self.unknown.add('env:' + env)
        return [('block', self.blocks(body))]

    def box(self, env, body):
        words = self.words
        title, body_start = self.optional(body, 0)
        extra = []
        if env == 'problem':                    # \begin{problem}{level}[title]
            level, k = self.argument(body, 0)
            title, body_start = self.optional(body, k)
            extra = [level.strip()]
        body = body[body_start:]
        if env in NUMBERED:
            self.counter += 1
            number = f'{self.section}.{self.counter}'
            anchor = f'{env}-{self.section}-{self.counter}'
            self.env_stack.append([words[env], number, anchor])
            head = f'{words[env]} {number}'
        elif env == 'problem':
            self.problem_counter += 1
            number = str(self.problem_counter)
            anchor = f'q{number}'
            self.env_stack.append([words[env], number, anchor])
            head = f'{words[env]} {number}'
        else:
            anchor, head = '', words[env]
        if env == 'solution':
            inner = self.blocks(body)
            return (f'<details class="solution"><summary>{words["show"]}</summary>'
                    f'<div class="box-body"><p class="sol-head"><strong>{words["solution"]}.</strong></p>'
                    f'{inner}</div></details>')
        parts = self.parts(body)
        if env in NUMBERED or env == 'problem':
            self.env_stack.pop()
        head_html = f'<span class="box-head">{head}</span>'
        if title:
            head_html += f' <span class="box-title">({self.inline(title)})</span>'
        if env == 'ek':
            head_html = f'<span class="box-head">[{head}]</span>'
        if env == 'problem':
            level = extra[0]
            head_html = (f'<span class="box-head">{head}</span>'
                         + (f' <span class="box-title">{self.inline(title)}</span>' if title else '')
                         + f' <span class="level level-{level}">{words[level]}</span>')
            return (f'<div class="box problem" id="{anchor}"><div class="problem-head">{head_html}</div>'
                    f'{self.paragraphs(parts)}</div>')
        if env == 'proof':
            head_html = f'<em class="box-head">{head}.</em>'
            parts = parts + [('inline', '<span class="qed">∎</span>')]
        elif env not in ('ek',):
            head_html += '.'
        parts = [('inline', head_html + ' ')] + parts
        css = {'tanim': 'definition', 'lemma': 'theorem', 'teorem': 'theorem', 'onerme': 'theorem',
               'ornek': 'example', 'nott': 'remark', 'soru': 'remark', 'cozum': 'solution-text',
               'proof': 'proof', 'ek': 'added', 'ipucu': 'tip', 'ozet': 'summary'}[env]
        anchor_attr = f' id="{anchor}"' if anchor else ''
        return f'<div class="box {css}"{anchor_attr}>{self.paragraphs(parts)}</div>'

    def list_html(self, env, body):
        option, k = self.optional(body.lstrip(), 0)
        body = body.lstrip()[k:]
        template = None
        if option:
            for setting in split_top(option, ','):
                if setting.strip().startswith('label='):
                    template = setting.strip()[6:]
        self.list_depth[env] += 1
        depth = self.list_depth[env]
        if template is None:
            if env == 'itemize':
                template = '•' if depth == 1 else '–'
            else:
                template = ['\\arabic*.', '(\\alph*)', '\\roman*.'][min(depth, 3) - 1]
        items = split_top(body, '\\item')[1:]
        rows, widest = [], 1
        for n, item in enumerate(items, 1):
            own, k = self.optional(item, 0)
            label_tex = own if own is not None else (template.replace('\\arabic*', '{%d}' % n)
                                                     .replace('\\alph*', chr(96 + n)).replace('\\Alph*', chr(64 + n))
                                                     .replace('\\roman*', roman(n)))
            label = self.inline(label_tex)
            widest = max(widest, len(re.sub(r'<[^>]+>', '', label)))
            rows.append(f'<li><span class="item-label">{label}</span><div class="item-body">'
                        f'{self.blocks(item[k:])}</div></li>')
        self.list_depth[env] -= 1
        css = 'bullets' if env == 'itemize' else 'numbers'
        return f'<ul class="tex-list {css}" style="--label:{widest * 0.62 + 0.9:.1f}em">' + ''.join(rows) + '</ul>'

    def table(self, body):
        spec, k = self.argument(body, 0)
        spec = re.sub(r'@\{[^}]*\}|\|', '', spec)
        align = [{'l': 'left', 'c': 'center', 'r': 'right'}.get(c, 'left') for c in spec if c in 'lcrp']
        rows_html, line_above = [], False
        for row in split_top(body[k:], '\\\\'):
            row = re.sub(r'^\s*\[[^\]]*\]', '', row)          # \\[3pt]
            row = row.strip()
            if row.startswith('\\hline'):
                line_above = True
                row = row[6:].strip()
            if not row:
                continue
            cells = split_top(row, '&')
            tds, column = '', 0
            for c in cells:
                c, span = c.strip(), 1
                if c.startswith('\\multicolumn'):          # \multicolumn{n}{c}{text}
                    n, k = self.argument(c, len('\\multicolumn'))
                    side, k = self.argument(c, k)
                    c, _ = self.argument(c, k)
                    span = int(n)
                    style = {'l': 'left', 'r': 'right'}.get(side.strip('|'), 'center')
                else:
                    style = align[column] if column < len(align) else 'left'
                attr = f' colspan="{span}"' if span > 1 else ''
                tds += f'<td{attr} style="text-align:{style}">{self.inline(c)}</td>'
                column += span
            row_class = ' class="line-above"' if line_above else ''
            rows_html.append(f'<tr{row_class}>{tds}</tr>')
            line_above = False
        bottom = ' line-below' if body.rstrip().endswith('\\hline') else ''
        return f'<div class="table-wrap"><table class="tex-table{bottom}">' + ''.join(rows_html) + '</table></div>'
