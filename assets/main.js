/* =========================================================
   Aura Pet • Estética Animal
   ========================================================= */
(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WA_BASE = 'https://wa.me/5548996184033?text=';
  const $ = (s, ctx) => (ctx || document).querySelector(s);
  const $$ = (s, ctx) => Array.from((ctx || document).querySelectorAll(s));

  /* ---------- abertura ---------- */
  const intro = $('#intro');
  const body = document.body;

  function endIntro() {
    if (!intro) return;
    intro.classList.add('is-done');
    body.classList.remove('intro-lock');
    setTimeout(() => { intro.style.display = 'none'; }, 900);
  }

  let seen = false;
  try { seen = sessionStorage.getItem('aura-intro-2') === '1'; } catch (e) {}

  if (!intro || reduceMotion || seen) {
    if (intro) intro.style.display = 'none';
    body.classList.remove('intro-lock');
  } else {
    try { sessionStorage.setItem('aura-intro-2', '1'); } catch (e) {}
    setTimeout(endIntro, 3900);
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') endIntro();
    });
  }

  /* ---------- ano ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- aberto / fechado (horário de Brasília) ---------- */
  const schedule = {
    0: [],                                            // domingo
    1: [],                                            // segunda
    2: [[480, 720], [810, 1140]],                     // terça
    3: [[480, 720], [810, 1140]],
    4: [[480, 720], [810, 1140]],
    5: [[480, 720], [810, 1140]],
    6: [[480, 840]]                                   // sábado
  };
  const dayNames = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const fmt = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

  function brasiliaNow() {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Sao_Paulo',
      weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
    }).formatToParts(new Date());
    const get = (t) => (parts.find((p) => p.type === t) || {}).value;
    const map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const h = Number(get('hour')) % 24;
    return { day: map[get('weekday')] ?? new Date().getDay(), minutes: h * 60 + Number(get('minute')) };
  }

  function updateStatus() {
    const el = $('#status');
    const label = $('#statusLabel');
    const hint = $('#statusHint');
    if (!el || !label) return;

    const { day, minutes } = brasiliaNow();
    const today = schedule[day] || [];
    const open = today.some(([a, b]) => minutes >= a && minutes < b);

    el.dataset.open = open ? 'true' : 'false';
    label.textContent = open ? 'Aberto agora' : 'Fechado agora';

    let text = '';
    if (open) {
      const next = today.find(([a, b]) => minutes >= a && minutes < b);
      text = 'até ' + fmt(next[1]);
    } else {
      const later = today.find(([a]) => minutes < a);
      if (later) {
        text = 'abre hoje às ' + fmt(later[0]);
      } else {
        for (let i = 1; i <= 7; i++) {
          const d = (day + i) % 7;
          if (schedule[d] && schedule[d].length) {
            text = 'abre ' + dayNames[d] + ' às ' + fmt(schedule[d][0][0]);
            break;
          }
        }
      }
    }
    if (hint) hint.textContent = text;
    el.setAttribute('aria-label', (open ? 'Aberto agora' : 'Fechado agora') + (text ? ', ' + text : ''));
  }
  updateStatus();
  setInterval(updateStatus, 60000);

  /* ---------- destaque do dia (horários) ---------- */
  const todayIdx = brasiliaNow().day;
  $$('#hours li').forEach((li) => {
    if (Number(li.dataset.day) === todayIdx) li.setAttribute('data-today', '');
  });

  /* ---------- imagem ausente → placeholder elegante ---------- */
  $$('img[src^="assets/"]').forEach((img) => {
    const host = img.closest('[data-photo]') || img.parentElement;
    const markEmpty = () => { if (host) host.classList.add('is-empty'); };
    if (img.complete && img.naturalWidth === 0) markEmpty();
    img.addEventListener('error', markEmpty);
  });

  /* ---------- revelação no scroll ---------- */
  const revealTargets = [
    '.section__head', '.step', '.experiencia__quote', '.tile', '.form',
    '.preview', '.review', '.visite__grid .photo', '.info', '.map', '.hero__media'
  ];
  const items = $$(revealTargets.join(','));
  if (!reduceMotion && 'IntersectionObserver' in window) {
    items.forEach((el, i) => {
      el.classList.add('reveal');
      el.style.transitionDelay = Math.min(i % 4, 3) * 70 + 'ms';
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach((el) => io.observe(el));
  }

  /* ---------- linha orgânica da rolagem ---------- */
  const spine = $('#spinePath');
  let spineTick = false;
  function drawSpine() {
    if (!spine) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    spine.style.strokeDashoffset = String(1 - p);
    spineTick = false;
  }
  if (spine) {
    spine.style.strokeDashoffset = '1';
    window.addEventListener('scroll', () => {
      if (!spineTick) { spineTick = true; requestAnimationFrame(drawSpine); }
    }, { passive: true });
    window.addEventListener('resize', drawSpine, { passive: true });
    drawSpine();
  }

  /* ---------- tilt 3D leve ---------- */
  if (!reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('.tilt').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--ry', (x * 6).toFixed(2) + 'deg');
        el.style.setProperty('--rx', (-y * 5).toFixed(2) + 'deg');
      });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--ry', '0deg');
        el.style.setProperty('--rx', '0deg');
      });
    });
  }

  /* ---------- lightbox ---------- */
  const lb = $('#lightbox');
  const lbImg = $('#lightboxImg');
  const lbCap = $('#lightboxCap');
  let lbReturn = null;

  function openLightbox(src, alt, label) {
    if (!lb || !src) return;
    lbReturn = document.activeElement;
    lbImg.src = src;
    lbImg.alt = alt || '';
    lbCap.textContent = label || '';
    lb.hidden = false;
    body.classList.add('intro-lock');
    $('.lightbox__close', lb).focus();
  }
  function closeLightbox() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    lbImg.removeAttribute('src');
    body.classList.remove('intro-lock');
    if (lbReturn) lbReturn.focus();
  }

  $$('.tile[data-full]').forEach((tile) => {
    tile.addEventListener('click', () => {
      const img = $('img', tile);
      openLightbox(tile.dataset.full, img ? img.alt : '', tile.dataset.label);
    });
  });
  if (lb) {
    $('.lightbox__close', lb).addEventListener('click', closeLightbox);
    lb.addEventListener('click', (e) => { if (e.target === lb) closeLightbox(); });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });
  }

  /* ---------- formulário → WhatsApp ---------- */
  const form = $('#form');
  const previewText = $('#previewText');
  const diaInput = $('#dia');

  if (diaInput) {
    const now = brasiliaNow();
    const d = new Date(Date.now() - 3 * 3600 * 1000);
    diaInput.min = d.toISOString().slice(0, 10);
  }

  function readForm() {
    if (!form) return null;
    const data = {
      pet: form.pet.value.trim(),
      porte: form.porte.value,
      pelagem: form.pelagem.value,
      servico: form.servico.value,
      dia: form.dia.value
    };
    return data;
  }

  function humanDate(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  function buildMessage(data) {
    const lines = ['Olá! Quero agendar um horário para meu pet.'];
    const extra = [];
    if (data.pet) extra.push('Pet: ' + data.pet);
    if (data.porte) extra.push('Porte: ' + data.porte);
    if (data.pelagem) extra.push('Pelagem: ' + data.pelagem);
    if (data.servico) extra.push('Serviço: ' + data.servico);
    if (data.dia) extra.push('Dia preferido: ' + humanDate(data.dia));
    if (extra.length) {
      lines.push('', extra.join('\n'), '', 'Pode me confirmar os horários disponíveis?');
    }
    return lines.join('\n');
  }

  function refreshPreview() {
    const data = readForm();
    if (!data || !previewText) return;
    previewText.textContent = buildMessage(data);
  }

  if (form) {
    form.addEventListener('input', refreshPreview);
    form.addEventListener('change', refreshPreview);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let firstInvalid = null;

      ['pet', 'porte', 'pelagem', 'servico', 'dia'].forEach((name) => {
        const field = form[name];
        const box = field.closest('.field');
        const ok = field.value.trim() !== '';
        box.classList.toggle('field--invalid', !ok);
        if (!ok && !firstInvalid) firstInvalid = field;
      });

      if (firstInvalid) {
        firstInvalid.focus();
        firstInvalid.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
        return;
      }

      const data = readForm();
      const url = WA_BASE + encodeURIComponent(buildMessage(data));
      window.open(url, '_blank', 'noopener');
    });

    refreshPreview();
  }

  /* ---------- links WhatsApp padrão ---------- */
  $$('.js-wa').forEach((a) => {
    if (!a.getAttribute('href') || a.getAttribute('href').indexOf('wa.me') === -1) {
      a.setAttribute('href', WA_BASE + encodeURIComponent('Olá! Quero agendar um horário para meu pet.'));
    }
  });
})();
