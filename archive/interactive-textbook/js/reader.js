// Reading tools. Every feature works on file://, including the clipboard fallback.
const localize = (en,tr) => LANG === 'tr' ? tr : en;
function preference(key, value) {
  try {
    if(value === undefined) return localStorage.getItem('dm-'+key);
    localStorage.setItem('dm-'+key,value);
  } catch { /* Private browsing may disable storage. */ }
}

function initReader() {
  const theme = document.getElementById('theme');
  function setTheme(dark) {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    theme.innerHTML = icon(dark ? 'sun' : 'moon');
    theme.title = dark ? localize('Use light mode','Açık temaya geç') : localize('Use dark mode','Koyu temaya geç');
    theme.setAttribute('aria-label',theme.title);
    readColors();
    live.forEach(d=>d.dirty=true);
  }
  setTheme(preference('theme') ? preference('theme')==='dark' : matchMedia('(prefers-color-scheme:dark)').matches);
  theme.onclick=()=>{
    setTheme(document.documentElement.dataset.theme!=='dark');
    preference('theme',document.documentElement.dataset.theme);
  };
  const search=document.getElementById('search');
  search.placeholder=localize('Find a topic','Konu ara');
  search.setAttribute('aria-label',search.placeholder);
  const matches=document.getElementById('matches');
  const index=[];
  for(const chapter of CHAPTERS) {
    const content=document.createElement('template');
    content.innerHTML=chapter.html;
    index.push({chapter,name:chapter.title});
    const selector='h2,.tag i,[data-demo]';
    content.content.querySelectorAll(selector).forEach((el,i)=>{
      const id=el.dataset.demo;
      const name=id ? T(DEMOS[id].title) : el.textContent.replace(/^\(|\)$/g,'');
      index.push({chapter,name,i,selector});
    });
  }
  const fold=s=>s.toLocaleLowerCase(LANG).normalize('NFD').replace(/\p{M}/gu,'');
  function filter() {
    const query=fold(search.value.trim());
    document.getElementById('list').hidden=!!query;
    matches.hidden=!query;
    matches.replaceChildren();
    if(!query) return;
    for(const item of index.filter(x=>fold(x.name).includes(query))) {
      const a=document.createElement('a');
      a.href='#'+item.chapter.id;
      a.innerHTML=(item.selector?'<small>'+item.chapter.title+'</small>':'')+math(item.name);
      a.onclick=e=>{
        e.preventDefault();
        search.value=''; filter();
        document.body.classList.remove('menu-open');
        if(item.chapter!==currentChapter()){
          history.pushState(null,'',a.href);openChapter();
        }
        if(item.selector) document.querySelector('main').querySelectorAll(item.selector)[item.i]?.scrollIntoView();
        else scrollTo(0,0);
      };
      matches.append(a);
    }
    if(!matches.children.length)matches.textContent=localize('No matching topics.','Konu bulunamadı.');
  }
  search.oninput=filter;
  search.onkeydown=e=>{
    if(e.key==='Enter')matches.querySelector('a')?.click();
    if(e.key==='Escape'){search.value='';filter();search.blur();}
  };
  document.addEventListener('keydown',e=>{
    if(e.key==='/' && !e.ctrlKey && !e.metaKey && !e.target.matches('input,select,textarea') && !document.querySelector('.expanded')){
      e.preventDefault();
      if(innerWidth<=1000)document.body.classList.add('menu-open');
      search.focus();
    }
  });
  addEventListener('scroll',readingPosition,{passive:true});
  addEventListener('resize',readingPosition);
  document.querySelector('main').addEventListener('click',copyMath);
}

function readingPosition() {
  const span=document.documentElement.scrollHeight-innerHeight;
  const fraction=span>0 ? clamp(scrollY/span,0,1) : 0;
  document.getElementById('reading').value=fraction;
  const headings=[...document.querySelectorAll('main h2')];
  const section=headings.findLastIndex(h=>h.getBoundingClientRect().top<125);
  document.querySelectorAll('#list [data-sec]').forEach((el,i)=>el.classList.toggle('reading',i===section));
}

// Copy standard TeX instead of the local notebook shorthand.
function equationSource(display) {
  let source=display.querySelector('annotation').textContent;
  for(const [key,value] of Object.entries(MACROS)){
    const count=(value.match(/#\d/g)||[]).length;
    source=source.replace(new RegExp('\\'+key+'(?![A-Za-z])','g'),(m,i)=>{
      if(count===0)return value+' ';
      return m;
    });
  }
  return source.replace(/\\dd\s*(\{[^{}]*\}|\w)/g,'\\frac{\\partial}{\\partial $1}')
    .replace(/\\pd\s*(\{[^{}]*\}|\w)\s*(\{[^{}]*\}|\w)/g,'\\frac{\\partial $1}{\\partial $2}');
}
async function copyMath(event) {
  const button=event.target.closest('.copy');
  if(!button)return;
  const tex=equationSource(button.parentElement);
  try { await navigator.clipboard.writeText(tex); }
  catch {
    const input=document.createElement('textarea');
    input.value=tex;input.style.position='fixed';document.body.append(input);input.select();
    const copied=document.execCommand('copy');input.remove();button.focus({preventScroll:true});
    if(!copied){prompt('LaTeX',tex);return;}
  }
  button.textContent='✓';
  setTimeout(()=>button.innerHTML=icon('copy'),1400);
}

function prepareReading(main) {
  main.querySelectorAll('.katex-display').forEach(display=>{
    const row=document.createElement('div');
    row.className='equation';display.replaceWith(row);row.append(display);
    const copy=document.createElement('button');copy.type='button';copy.className='copy tool';
    copy.title=localize('Copy LaTeX','LaTeX kodunu kopyala');copy.setAttribute('aria-label',copy.title);
    copy.innerHTML=icon('copy');row.append(copy);
  });
  main.querySelectorAll('.demo').forEach(host=>{
    const title=host.querySelector('h3');
    if(title)title.id='figure-'+host.dataset.demo;
  });
  const search=document.getElementById('search');
  if(search.value){search.value='';search.oninput();}
  requestAnimationFrame(readingPosition);
}
