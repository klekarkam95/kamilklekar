// Hlavička: průhledná nad hero, plná po odscrollování
const header = document.querySelector('.site-header');
const onScroll = () => header.classList.toggle('solid', window.scrollY > 40);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

// Mobilní menu
const menuBtn = document.querySelector('.menu-btn');
menuBtn?.addEventListener('click', () => {
  const open = header.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', open);
});

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;

// Plynulý přechod mezi dvěma stavy stránky; bez podpory nebo při omezeném pohybu se změna provede hned
const morph = (change) => (document.startViewTransition && !calm ? document.startViewTransition(change).finished : Promise.resolve(change()));

// Fotka se jemně posouvá za kurzorem (--x, --y od -1 do 1, zbytek dělá CSS)
if (mouse && !calm) {
  document.querySelectorAll('.gallery a, .hero-split').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--x', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(2));
      el.style.setProperty('--y', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(2));
    });
  });
}

// Úvod: slovo v nadpisu pod kurzorem přepne fotku vedle textu
const heroImg = document.querySelector('.hero-split .hero-img');
if (heroImg && mouse) {
  document.querySelectorAll('.slovo[data-foto]').forEach((a) => {
    const photo = new Image();
    photo.alt = '';
    photo.className = 'jina';
    const on = () => { photo.src = a.dataset.foto; heroImg.append(photo); photo.decode().catch(() => {}).then(() => photo.classList.toggle('on', a.matches(':hover, :focus-visible'))); };
    const off = () => photo.classList.remove('on');
    a.addEventListener('pointerenter', on);
    a.addEventListener('focus', on);
    a.addEventListener('pointerleave', off);
    a.addEventListener('blur', off);
  });
}

const links = [...document.querySelectorAll('.gallery a')];

// Filtr svatební galerie podle části dne
document.querySelectorAll('.filter').forEach((bar) => {
  const btns = [...bar.querySelectorAll('button')];
  bar.hidden = false;
  btns.forEach((b) => b.addEventListener('click', () => {
    const keep = b.dataset.fotky?.split(' ');
    morph(() => {
      btns.forEach((x) => x.setAttribute('aria-pressed', x === b));
      links.forEach((a) => { a.hidden = !!keep && !keep.includes(String(parseInt(a.href.match(/-(\d+)\.jpg/)[1], 10))); });
    });
  }));
});

// Lightbox: fotka se zvětší z místa, kde na ni člověk klikl. Listování šipkami, tlačítky i tažením prstu.
if (links.length) {
  const lb = document.createElement('dialog');
  lb.className = 'lightbox';
  lb.setAttribute('aria-label', 'Prohlížení fotek');
  lb.innerHTML = '<img alt="" draggable="false"><button class="lb-close" aria-label="Zavřít">×</button><button class="lb-prev" aria-label="Předchozí">‹</button><button class="lb-next" aria-label="Další">›</button><p class="lb-count" aria-live="polite"></p>';
  document.body.append(lb);
  const img = lb.querySelector('img');
  const count = lb.querySelector('.lb-count');
  let set = [];
  let i = 0;
  const show = (n) => {
    i = (n + set.length) % set.length;
    const thumb = set[i].querySelector('img');
    const big = new Image();
    const mine = set[i];
    img.src = thumb.currentSrc || thumb.src; // hned náhled, velká fotka ho nahradí po načtení
    img.alt = thumb.alt;
    img.style.setProperty('--r', thumb.getAttribute('width') / thumb.getAttribute('height'));
    count.textContent = `${i + 1} / ${set.length}`;
    big.src = mine.href;
    big.decode().then(() => { if (set[i] === mine && lb.open) img.src = big.src; }).catch(() => {});
    new Image().src = set[(i + 1) % set.length].href;
  };
  const open = async (a) => {
    set = links.filter((x) => !x.hidden);
    const thumb = a.querySelector('img');
    thumb.style.viewTransitionName = 'fotka';
    await morph(() => {
      thumb.style.viewTransitionName = '';
      img.style.viewTransitionName = 'fotka';
      lb.showModal();
      show(set.indexOf(a));
    }).catch(() => {});
  };
  const close = async () => {
    if (!lb.open) return;
    const thumb = set[i].querySelector('img');
    set[i].scrollIntoView({ block: 'nearest', behavior: 'instant' });
    await morph(() => {
      img.style.viewTransitionName = '';
      thumb.style.viewTransitionName = 'fotka';
      lb.close();
      set[i].focus({ preventScroll: true });
    }).catch(() => {});
    thumb.style.viewTransitionName = '';
  };
  links.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); open(a); }));
  lb.querySelector('.lb-close').onclick = close;
  lb.querySelector('.lb-prev').onclick = () => show(i - 1);
  lb.querySelector('.lb-next').onclick = () => show(i + 1);
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  lb.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  lb.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(i - 1);
    if (e.key === 'ArrowRight') show(i + 1);
  });
  let from = null;
  lb.addEventListener('touchstart', (e) => { from = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    if (from === null) return;
    const dx = e.changedTouches[0].clientX - from;
    from = null;
    if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1));
  });
}

// Poptávkový formulář: odešle přes Web3Forms (poptávka přijde rovnou e-mailem).
// Bez klíče nebo když odeslání selže, nabídne e-mail s předvyplněnou poptávkou a telefon.
const MAIL = 'klekar.kam95@gmail.com';
const PHONE = '+420 733 296 923';
const track = (name) => window.umami?.track?.(name);

document.querySelectorAll('form.inquiry').forEach((form) => {
  const status = form.querySelector('.form-status');
  const button = form.querySelector('button[type="submit"]');
  const say = (html) => { if (status) status.innerHTML = html; };

  const summary = () => {
    const data = new FormData(form);
    const lines = [];
    for (const [key, value] of data) {
      if (!value || ['access_key', 'from_name', 'subject', 'botcheck'].includes(key)) continue;
      const label = form.querySelector(`[name="${key}"]`)?.dataset.label || key;
      lines.push(`${label}: ${value}`);
    }
    const subject = `Poptávka: ${data.get('typ') || 'focení'} – ${data.get('jmeno') || ''}`;
    return { subject, body: lines.join('\n') };
  };
  const mailto = () => {
    const { subject, body } = summary();
    return `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const key = form.querySelector('[name="access_key"]')?.value;
    if (!key) {
      window.location.href = mailto();
      say('Poptávka je připravená v e-mailu. Stačí ji odeslat a brzy se vám ozvu.');
      return;
    }
    const payload = Object.fromEntries(new FormData(form));
    payload.subject = summary().subject;
    button.disabled = true;
    say('Odesílám…');
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || out.success === false) throw new Error(out.message || res.status);
      form.reset();
      say('Děkuji, poptávka dorazila. Ozvu se vám co nejdřív.');
      track('poptavka-odeslana');
    } catch (err) {
      say(`Poptávku se nepodařilo odeslat. <a href="${mailto()}">Pošlete ji prosím e-mailem</a> (vyplněná za vás), nebo zavolejte na <a href="tel:${PHONE.replace(/\s/g, '')}">${PHONE}</a>.`);
      track('poptavka-chyba');
    } finally {
      button.disabled = false;
    }
  });
});

// Showreel: místo ovládacích prvků nejdřív jen tlačítko, po spuštění běžný přehrávač.
document.querySelectorAll('.reel').forEach((reel) => {
  const video = reel.querySelector('video');
  const play = reel.querySelector('.reel-play');
  video.controls = false;
  play.hidden = false;
  const start = () => { play.hidden = true; video.controls = true; };
  play.addEventListener('click', () => { video.play(); video.focus(); });
  video.addEventListener('click', () => { if (!play.hidden) video.play(); });
  video.addEventListener('play', () => { start(); track('showreel'); }, { once: true });
  video.addEventListener('play', () => document.querySelectorAll('.reel video').forEach((v) => { if (v !== video) v.pause(); }));
});

// Videa: náhled z YouTube, přehrávač se načte až po kliknutí (web zůstane rychlý).
document.querySelectorAll('a.video[data-yt]').forEach((a) => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${a.dataset.yt}?autoplay=1&rel=0`;
    iframe.title = a.querySelector('.video-title')?.textContent || 'Video';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    const box = document.createElement('div');
    box.className = 'video playing';
    box.append(iframe);
    a.replaceWith(box);
  });
});

// Předvolení typu focení přes odkaz kontakt.html?typ=...
const typ = new URLSearchParams(location.search).get('typ');
if (typ) {
  const radio = document.querySelector(`input[name="typ"][value="${typ}"]`);
  if (radio) radio.checked = true;
}
