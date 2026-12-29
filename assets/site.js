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

// Lightbox pro galerie
const links = [...document.querySelectorAll('.gallery a')];
if (links.length) {
  const lb = document.createElement('div');
  lb.className = 'lightbox';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.innerHTML = '<img alt=""><button class="lb-close" aria-label="Zavřít">×</button><button class="lb-prev" aria-label="Předchozí">‹</button><button class="lb-next" aria-label="Další">›</button>';
  document.body.append(lb);
  const img = lb.querySelector('img');
  let i = 0;
  const show = (n) => {
    i = (n + links.length) % links.length;
    img.src = links[i].href;
    img.alt = links[i].querySelector('img').alt;
    lb.classList.add('on');
  };
  const close = () => lb.classList.remove('on');
  links.forEach((a, n) => a.addEventListener('click', (e) => { e.preventDefault(); show(n); }));
  lb.querySelector('.lb-close').onclick = close;
  lb.querySelector('.lb-prev').onclick = () => show(i - 1);
  lb.querySelector('.lb-next').onclick = () => show(i + 1);
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  document.addEventListener('keydown', (e) => {
    if (!lb.classList.contains('on')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(i - 1);
    if (e.key === 'ArrowRight') show(i + 1);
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
    const { subject, body } = summary();
    const payload = Object.fromEntries(new FormData(form));
    payload.subject = subject;
    payload.message = body;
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
