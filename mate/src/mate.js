/*!
 * Mate 1.0.0 · vidrio esmerilado para la web
 * JS sin dependencias. Todo funciona por delegación de eventos, así que
 * el HTML que agregues después también anda; Mate.init(el) dibuja lo que
 * necesita render (calendarios, uptime, sparklines, marquesinas…).
 * MIT
 */
(function (global) {
  'use strict';

  const VERSION = '1.0.0';
  const d = document;
  const root = d.documentElement;

  /* ── Textos (pisalos con Mate.t.close = 'Close', etc.) ──── */
  const T = {
    close: 'Cerrar',
    copied: '¡Copiado!',
    copyFailed: 'No se pudo copiar',
    notifications: 'Notificaciones',
    prevMonth: 'Mes anterior',
    nextMonth: 'Mes siguiente',
    remove: 'Quitar',
    today: 'Hoy',
    yesterday: 'Ayer',
    daysAgo: (n) => `Hace ${n} días`,
    status: { u: 'Operativo', d: 'Degradado', x: 'Caído', '-': 'Sin datos' },
  };

  /* ── Utilidades ──────────────────────────────────────── */
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => Array.from(c.querySelectorAll(s));
  const on = (type, sel, fn, opts) =>
    d.addEventListener(type, (e) => {
      const t = e.target instanceof Element ? e.target.closest(sel) : null;
      if (t) fn(e, t);
    }, opts);
  const emit = (el, name, detail) =>
    el.dispatchEvent(new CustomEvent('mate:' + name, { bubbles: true, detail }));
  const resolve = (t) => (typeof t === 'string' ? $(t) : t);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const reduced = () => global.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k) { try { return localStorage.getItem('mate:' + k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem('mate:' + k, v); } catch { /* modo privado */ } },
  };
  const persist = () => root.hasAttribute('data-mate-persist');
  const seen = new WeakSet();
  const once = (el) => (seen.has(el) ? false : (seen.add(el), true));

  /* Íconos internos: no dependen de ningún sprite */
  const P = {
    x: 'M18 6 6 18M6 6l12 12',
    check: 'M20 6 9 17l-5-5',
    info: 'M12 16v-4M12 8h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
    alert: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
    bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10.3 21a1.94 1.94 0 0 0 3.4 0',
    left: 'm15 6-6 6 6 6',
    right: 'm9 6 6 6-6 6',
  };
  const svg = (p) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
  const iconFor = (name) => (P[name] ? svg(P[name]) : `<svg class="icon" aria-hidden="true"><use href="#i-${esc(name)}"/></svg>`);

  const NAMED = ['azul', 'celeste', 'yerba', 'sol', 'brasa', 'malbec', 'dulce', 'humo', 'accent', 'success', 'warning', 'danger', 'info'];
  /* Para navegadores sin colores relativos: texto oscuro sobre los acentos claros */
  const LIGHT = ['celeste', 'yerba', 'sol', 'brasa', 'malbec', 'dulce', 'humo'];
  const colorVar = (c) => (NAMED.includes(c) ? `var(--${c})` : c);

  /* ══ Modo día / noche ═══════════════════════════════════ */
  function mode(next) {
    if (next) {
      root.dataset.mode = next;
      if (persist()) store.set('mode', next);
      syncMode();
      emit(root, 'mode', { mode: next });
    }
    return root.dataset.mode || 'night';
  }
  /* El modo que se ve: 'auto' sigue al data-theme del <html> (lo ponen muchos
     visores y CMS) y, si no hay, a la preferencia del sistema. */
  const prefersDay = global.matchMedia?.('(prefers-color-scheme: light)');
  function scheme() {
    const m = mode();
    if (m !== 'auto') return m === 'day' ? 'day' : 'night';
    const t = root.dataset.theme;
    if (t === 'light' || t === 'dark') return t === 'light' ? 'day' : 'night';
    return prefersDay?.matches ? 'day' : 'night';
  }
  function syncMode() {
    const night = scheme() === 'night';
    $$('input[data-mode-toggle]').forEach((i) => { i.checked = night; });
    $$('button[data-mode-toggle]').forEach((b) => b.setAttribute('aria-pressed', String(night)));
    root.dataset.scheme = night ? 'night' : 'day';
  }
  on('change', 'input[data-mode-toggle]', (e, i) => mode(i.checked ? 'night' : 'day'));
  on('click', 'button[data-mode-toggle]', () => mode(scheme() === 'day' ? 'night' : 'day'));
  prefersDay?.addEventListener?.('change', syncMode);
  if (global.MutationObserver) new MutationObserver(syncMode).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  /* ══ Acento ═════════════════════════════════════════════
     Mate.accent('yerba') o cualquier color CSS. [data-accent="malbec"] en un botón. */
  function accent(next) {
    if (next) {
      root.style.setProperty('--accent', colorVar(next));
      root.style.setProperty('--on-accent', LIGHT.includes(next) ? '#0b0f17' : '#fff');
      root.dataset.accent = next;
      if (persist()) store.set('accent', next);
      $$('[data-accent]').forEach((b) => {
        if (b.matches('input')) b.checked = b.dataset.accent === next;
        else b.setAttribute('aria-pressed', String(b.dataset.accent === next));
      });
      emit(root, 'accent', { accent: next });
    }
    return root.dataset.accent || 'azul';
  }
  on('click', '[data-accent]:not(input)', (e, b) => accent(b.dataset.accent));
  on('change', 'input[data-accent]', (e, i) => i.checked && accent(i.dataset.accent));

  /* ══ Abrir / cerrar ═════════════════════════════════════
     data-open="#id" en cualquier botón: dialog, drawer, palette,
     popover o sidebar. data-close dentro del objetivo lo cierra. */
  function open(target, opts = {}) {
    const el = resolve(target);
    if (!el) return;
    if (el.tagName === 'DIALOG') {
      if (!el.open) el.showModal();
      if (el.classList.contains('palette')) resetPalette(el);
    } else if (el.hasAttribute('popover')) {
      if (opts.anchor) anchors.set(el, opts.anchor);
      try { el.showPopover(); } catch { /* ya abierto */ }
    } else if (el.classList.contains('sidebar')) {
      return sidebar(el, true);
    } else {
      el.classList.add('is-open');
    }
    emit(el, 'open');
  }
  function close(target) {
    const el = resolve(target);
    if (!el) return;
    if (el.tagName === 'DIALOG') el.close();
    else if (el.hasAttribute('popover')) { try { el.hidePopover(); } catch { /* ya cerrado */ } }
    else if (el.classList.contains('sidebar')) return sidebar(el, false);
    else el.classList.remove('is-open');
    emit(el, 'close');
  }
  on('click', '[data-open]', (e, b) => { e.preventDefault(); open(b.dataset.open, { anchor: b }); });
  on('click', '[data-close]', (e, b) => {
    close(b.dataset.close ? $(b.dataset.close) : b.closest('dialog, [popover], .is-open'));
  });

  /* Click en el fondo de un dialog lo cierra (salvo data-static) */
  d.addEventListener('click', (e) => {
    const dlg = e.target;
    if (!(dlg instanceof HTMLDialogElement) || !dlg.open || dlg.hasAttribute('data-static')) return;
    const r = dlg.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) dlg.close();
  });

  /* ══ Posicionamiento de popovers ═══════════════════════ */
  const anchors = new WeakMap();
  const openPops = new Set();

  function place(el, anchor, placement = 'bottom-start', gap = 8) {
    const a = anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : anchor;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const vw = d.documentElement.clientWidth;
    const vh = global.innerHeight;
    const m = 8;
    let [side, align = 'center'] = placement.split('-');
    const fits = {
      bottom: a.bottom + gap + h <= vh - m,
      top: a.top - gap - h >= m,
      right: a.right + gap + w <= vw - m,
      left: a.left - gap - w >= m,
    };
    const flip = { bottom: 'top', top: 'bottom', left: 'right', right: 'left' };
    if (!fits[side] && fits[flip[side]]) side = flip[side];
    let x;
    let y;
    if (side === 'bottom' || side === 'top') {
      y = side === 'bottom' ? a.bottom + gap : a.top - gap - h;
      x = align === 'start' ? a.left : align === 'end' ? a.right - w : a.left + a.width / 2 - w / 2;
    } else {
      x = side === 'right' ? a.right + gap : a.left - gap - w;
      y = align === 'start' ? a.top : align === 'end' ? a.bottom - h : a.top + a.height / 2 - h / 2;
    }
    x = Math.max(m, Math.min(x, vw - w - m));
    y = Math.max(m, Math.min(y, vh - h - m));
    el.style.left = Math.round(x) + 'px';
    el.style.top = Math.round(y) + 'px';
    el.style.setProperty('--origin', `${side === 'top' ? 'bottom' : 'top'} ${align === 'end' ? 'right' : 'left'}`);
  }

  d.addEventListener('click', (e) => {
    const b = e.target instanceof Element && e.target.closest('[popovertarget]');
    if (!b) return;
    const p = d.getElementById(b.getAttribute('popovertarget'));
    if (p) anchors.set(p, b);
  }, true);

  const placeFor = (p) => {
    const a = anchors.get(p);
    if (a) place(p, a, p.dataset.placement || 'bottom-start');
  };
  d.addEventListener('beforetoggle', (e) => {
    const p = e.target;
    if (e.newState !== 'open' || !p.matches?.('.menu, .popover')) return;
    const a = anchors.get(p);
    if (a) {
      const r = a.getBoundingClientRect ? a.getBoundingClientRect() : a;
      p.style.left = Math.round(r.left) + 'px';
      p.style.top = Math.round(r.bottom + 8) + 'px';
    }
  }, true);
  d.addEventListener('toggle', (e) => {
    const p = e.target;
    if (!p.matches?.('.menu, .popover')) return;
    if (e.newState === 'open') {
      openPops.add(p);
      placeFor(p);
      emit(p, 'open');
    } else {
      openPops.delete(p);
      emit(p, 'close');
    }
  }, true);
  let reRaf = 0;
  const replace = () => {
    if (reRaf) return;
    reRaf = requestAnimationFrame(() => {
      reRaf = 0;
      openPops.forEach((p) => { if (anchors.get(p)?.getBoundingClientRect) placeFor(p); });
    });
  };
  global.addEventListener('scroll', replace, { passive: true, capture: true });
  global.addEventListener('resize', replace, { passive: true });

  /* Menús: flechas para moverse, click en un ítem cierra */
  on('keydown', '.menu', (e, m) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const items = $$('.menu-item:not([disabled])', m);
    if (!items.length) return;
    e.preventDefault();
    const i = items.indexOf(d.activeElement);
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1
      : e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
    items[n].focus();
  });
  on('click', '.menu .menu-item', (e, it) => {
    const m = it.closest('[popover]');
    if (m && !it.hasAttribute('data-keep')) { try { m.hidePopover(); } catch { /* */ } }
  });

  /* Menú contextual: data-contextmenu="#menu" en la zona */
  on('contextmenu', '[data-contextmenu]', (e, zone) => {
    const m = $(zone.dataset.contextmenu);
    if (!m || !m.hasAttribute('popover')) return;
    e.preventDefault();
    const pt = { left: e.clientX, right: e.clientX, top: e.clientY, bottom: e.clientY, width: 0, height: 0 };
    anchors.set(m, pt);
    try { m.hidePopover(); } catch { /* */ }
    m.showPopover();
    place(m, pt, 'bottom-start', 2);
  });

  /* ══ Sidebar ════════════════════════════════════════════ */
  function sidebar(sb, expand) {
    sb = resolve(sb);
    if (!sb) return;
    const next = expand ?? !sb.classList.contains('is-expanded');
    sb.classList.toggle('is-expanded', next);
    const sel = sb.id ? `[data-sidebar-toggle="#${CSS.escape(sb.id)}"]` : null;
    $$('[data-sidebar-toggle]', sb).concat(sel ? $$(sel) : []).forEach((b) => b.setAttribute('aria-expanded', String(next)));
    emit(sb, next ? 'open' : 'close');
    return next;
  }
  on('click', '[data-sidebar-toggle]', (e, b) => {
    sidebar(b.dataset.sidebarToggle ? $(b.dataset.sidebarToggle) : b.closest('.sidebar'));
  });
  d.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || d.querySelector('dialog[open]')) return;
    $$('.sidebar.is-expanded[data-autoclose]').forEach((sb) => sidebar(sb, false));
  });

  /* ══ Pestañas e indicadores deslizantes ════════════════ */
  function indicate(list) {
    const cur = list.querySelector(':scope > [aria-selected="true"], :scope > [aria-checked="true"], :scope > .is-active')
      || $$(':scope > label', list).find((l) => l.querySelector('input:checked'));
    if (!cur) return;
    list.style.setProperty('--x', cur.offsetLeft + 'px');
    list.style.setProperty('--w', cur.offsetWidth + 'px');
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver((es) => es.forEach((en) => indicate(en.target))) : null;

  function selectTab(tab, focus) {
    const list = tab.closest('[role="tablist"]');
    if (!list) return;
    $$(':scope > [role="tab"]', list).forEach((t) => {
      const sel = t === tab;
      t.setAttribute('aria-selected', String(sel));
      t.tabIndex = sel ? 0 : -1;
      const id = t.getAttribute('aria-controls');
      const panel = id && d.getElementById(id);
      if (panel) panel.hidden = !sel;
    });
    if (focus) tab.focus();
    indicate(list);
    emit(list, 'change', { value: tab.dataset.value ?? tab.textContent.trim(), tab });
  }
  on('click', '[role="tab"]', (e, t) => selectTab(t));
  on('keydown', '[role="tab"]', (e, t) => {
    const tabs = $$(':scope > [role="tab"]', t.parentElement);
    const i = tabs.indexOf(t);
    const map = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    selectTab(tabs[(map[e.key] + tabs.length) % tabs.length], true);
  });
  on('click', '.segmented > button', (e, b) => {
    const list = b.parentElement;
    $$(':scope > button', list).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    indicate(list);
    emit(list, 'change', { value: b.dataset.value ?? b.textContent.trim() });
  });
  on('change', '.segmented input', (e, i) => indicate(i.closest('.segmented')));

  /* Botón que se queda apretado: data-toggle="button" */
  on('click', '[data-toggle="button"]', (e, b) => {
    const v = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(v));
    emit(b, 'change', { pressed: v });
  });
  on('click', '.tabbar > button', (e, b) => {
    $$(':scope > [aria-current]', b.parentElement).forEach((x) => x.removeAttribute('aria-current'));
    b.setAttribute('aria-current', 'page');
  });

  /* Cerrar avisos, banners, toasts o cualquier cosa con data-dismissible */
  on('click', '[data-dismiss]', (e, b) => {
    const t = b.dataset.dismiss ? $(b.dataset.dismiss) : b.closest('.alert, .banner, .toast, .tag, [data-dismissible]');
    if (!t) return;
    const done = () => { t.remove(); emit(d, 'dismiss', { el: t }); };
    if (reduced() || !t.animate) return done();
    t.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.98)' }], { duration: 200, easing: 'ease-out' }).onfinish = done;
  });

  /* ══ Formularios ════════════════════════════════════════ */
  function rangeFill(r) {
    const min = r.min === '' ? 0 : +r.min;
    const max = r.max === '' ? 100 : +r.max;
    const p = Math.round(((+r.value - min) / (max - min || 1)) * 10000) / 100;
    r.style.setProperty('--p', p + '%');
    const cmp = r.closest('.compare');
    if (cmp) cmp.style.setProperty('--pos', p + '%');
    if (r.id) {
      $$(`output[for~="${CSS.escape(r.id)}"]`).forEach((o) => {
        o.value = (r.dataset.prefix || '') + r.value + (r.dataset.suffix || '');
      });
    }
  }
  on('input', 'input[type="range"]', (e, r) => rangeFill(r));

  on('click', '.stepper [data-step]', (e, b) => {
    const inp = b.closest('.stepper').querySelector('input');
    if (!inp) return;
    const up = Number(b.dataset.step) > 0;
    try { up ? inp.stepUp() : inp.stepDown(); } catch {
      const step = +inp.step || 1;
      inp.value = String((+inp.value || 0) + (up ? step : -step));
    }
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  });

  /* OTP: avanza solo, retrocede con borrar, reparte lo pegado */
  const otpInputs = (i) => $$('input', i.closest('.otp'));
  function otpCheck(box) {
    const inputs = $$('input', box);
    const value = inputs.map((x) => x.value).join('');
    const done = inputs.every((x) => x.value);
    box.classList.toggle('is-done', done);
    if (done) emit(box, 'complete', { value });
  }
  on('input', '.otp input', (e, i) => {
    i.value = i.value.replace(/\s/g, '').slice(-1);
    const all = otpInputs(i);
    if (i.value) all[all.indexOf(i) + 1]?.focus();
    otpCheck(i.closest('.otp'));
  });
  on('keydown', '.otp input', (e, i) => {
    const all = otpInputs(i);
    const k = all.indexOf(i);
    if (e.key === 'Backspace' && !i.value && k > 0) { e.preventDefault(); all[k - 1].value = ''; all[k - 1].focus(); otpCheck(i.closest('.otp')); }
    if (e.key === 'ArrowLeft' && k > 0) all[k - 1].focus();
    if (e.key === 'ArrowRight') all[k + 1]?.focus();
  });
  on('paste', '.otp input', (e, i) => {
    const text = (e.clipboardData?.getData('text') || '').replace(/\s/g, '');
    if (!text) return;
    e.preventDefault();
    const all = otpInputs(i);
    let k = all.indexOf(i);
    for (const ch of text) { if (k >= all.length) break; all[k++].value = ch; }
    all[Math.min(k, all.length - 1)].focus();
    otpCheck(i.closest('.otp'));
  });

  /* Etiquetas: Enter o coma agrega, borrar quita la última */
  function tagsValue(box) {
    const value = $$('.tag', box).map((t) => t.dataset.value);
    const hidden = box.querySelector('input[type="hidden"]');
    if (hidden) hidden.value = value.join(',');
    emit(box, 'change', { value });
  }
  function addTag(box, text) {
    if ($$('.tag', box).some((t) => t.dataset.value === text)) return;
    const t = d.createElement('span');
    t.className = 'tag';
    t.dataset.value = text;
    t.innerHTML = `${esc(text)}<button type="button" data-tag-remove aria-label="${esc(T.remove)} ${esc(text)}">×</button>`;
    box.insertBefore(t, box.querySelector('input:not([type="hidden"])'));
    tagsValue(box);
  }
  on('keydown', '.tags-input input', (e, i) => {
    const box = i.closest('.tags-input');
    if ((e.key === 'Enter' || e.key === ',') && i.value.trim()) {
      e.preventDefault();
      addTag(box, i.value.trim().replace(/,$/, ''));
      i.value = '';
    } else if (e.key === 'Backspace' && !i.value) {
      const last = $$('.tag', box).pop();
      if (last) { last.remove(); tagsValue(box); }
    }
  });
  on('click', '.tags-input', (e, box) => { if (e.target === box) box.querySelector('input:not([type="hidden"])')?.focus(); });
  on('click', '[data-tag-remove]', (e, b) => {
    const box = b.closest('.tags-input');
    b.closest('.tag')?.remove();
    if (box) tagsValue(box);
  });

  /* Dropzone */
  const kb = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
  function listFiles(z, files) {
    const out = z.querySelector('.dropzone-files');
    if (out) out.innerHTML = Array.from(files).map((f) => `<span class="badge">${esc(f.name)} · ${kb(f.size)}</span>`).join('');
    emit(z, 'change', { files });
  }
  ['dragenter', 'dragover'].forEach((t) => on(t, '.dropzone', (e, z) => { e.preventDefault(); z.classList.add('is-over'); }));
  on('dragleave', '.dropzone', (e, z) => { if (!z.contains(e.relatedTarget)) z.classList.remove('is-over'); });
  on('drop', '.dropzone', (e, z) => {
    e.preventDefault();
    z.classList.remove('is-over');
    const files = e.dataTransfer?.files;
    if (!files?.length) return;
    const inp = z.querySelector('input[type="file"]');
    if (inp) { try { inp.files = files; } catch { /* navegador viejo */ } }
    listFiles(z, files);
  });
  on('change', '.dropzone input[type="file"]', (e, i) => listFiles(i.closest('.dropzone'), i.files));

  /* ══ Copiar ═════════════════════════════════════════════ */
  function fallbackCopy(text) {
    const ta = d.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    d.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = d.execCommand('copy'); } catch { /* */ }
    ta.remove();
    return ok;
  }
  on('click', '[data-copy]', async (e, el) => {
    const src = el.dataset.copyTarget ? $(el.dataset.copyTarget) : null;
    const text = src ? (src.value ?? src.textContent) : el.dataset.copy;
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch { ok = fallbackCopy(text); }
    if (el._tip === undefined) el._tip = el.dataset.tip ?? null;
    el.toggleAttribute('data-copied', ok);
    if (el._tip !== null) el.dataset.tip = ok ? T.copied : T.copyFailed;
    clearTimeout(el._copyT);
    el._copyT = setTimeout(() => {
      el.removeAttribute('data-copied');
      if (el._tip !== null) el.dataset.tip = el._tip;
    }, 1600);
    emit(el, 'copy', { text, ok });
  });

  /* ══ Toasts ═════════════════════════════════════════════ */
  function toast(opts = {}) {
    if (typeof opts === 'string') opts = { title: opts };
    const { title = '', body = '', glow = 'accent', icon = 'info', timeout = 4500 } = opts;
    let host = $('.toaster');
    if (!host) {
      host = d.createElement('div');
      host.className = 'toaster';
      host.setAttribute('role', 'region');
      host.setAttribute('aria-label', T.notifications);
      host.setAttribute('aria-live', 'polite');
      d.body.append(host);
    }
    const el = d.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.style.setProperty('--glow', colorVar(glow));
    el.innerHTML = `<span class="orb orb-sm">${iconFor(icon)}</span>`
      + `<div class="toast-body">${title ? `<strong>${esc(title)}</strong>` : ''}${body ? `<p>${esc(body)}</p>` : ''}</div>`
      + `<button type="button" class="btn btn-ghost btn-icon btn-sm toast-close" aria-label="${esc(T.close)}">${svg(P.x)}</button>`
      + (timeout ? `<i class="toast-progress" style="--t:${+timeout}ms"></i>` : '');
    host.append(el);
    let left = timeout;
    let start = 0;
    let timer = 0;
    const dismiss = () => {
      clearTimeout(timer);
      if (el.classList.contains('is-leaving')) return;
      el.classList.add('is-leaving');
      setTimeout(() => el.remove(), reduced() ? 0 : 320);
    };
    const run = () => { start = Date.now(); timer = setTimeout(dismiss, left); };
    if (timeout) {
      run();
      el.addEventListener('mouseenter', () => { clearTimeout(timer); left -= Date.now() - start; });
      el.addEventListener('mouseleave', run);
    }
    el.querySelector('.toast-close').addEventListener('click', dismiss);
    while (host.children.length > 4) host.firstElementChild.remove();
    emit(el, 'toast', opts);
    return { el, dismiss };
  }
  on('click', '[data-toast]', (e, b) => {
    let o;
    try { o = JSON.parse(b.dataset.toast); } catch { o = { title: b.dataset.toast }; }
    toast(o);
  });

  /* ══ Paleta de comandos (⌘K / Ctrl+K) ══════════════════ */
  function setActive(p, it, scroll = true) {
    $$('.palette-item.is-active', p).forEach((x) => x.classList.remove('is-active'));
    if (it) {
      it.classList.add('is-active');
      if (scroll) it.scrollIntoView({ block: 'nearest' });
    }
  }
  function filterPalette(p, q) {
    const words = norm(q).split(/\s+/).filter(Boolean);
    let first = null;
    $$('.palette-item', p).forEach((it) => {
      const hay = norm(it.textContent + ' ' + (it.dataset.keywords || ''));
      const show = words.every((w) => hay.includes(w));
      it.hidden = !show;
      if (show && !first) first = it;
    });
    $$('.palette-group', p).forEach((g) => {
      let n = g.nextElementSibling;
      let any = false;
      while (n && !n.classList.contains('palette-group')) {
        if (n.classList.contains('palette-item') && !n.hidden) any = true;
        n = n.nextElementSibling;
      }
      g.hidden = !any;
    });
    const empty = $('.palette-empty', p);
    if (empty) empty.hidden = !!first;
    setActive(p, first);
  }
  function resetPalette(p) {
    const inp = $('.palette-search input', p);
    if (inp) { inp.value = ''; filterPalette(p, ''); inp.focus(); }
  }
  on('input', '.palette-search input', (e, i) => filterPalette(i.closest('.palette'), i.value));
  on('keydown', '.palette', (e, p) => {
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return;
    const vis = $$('.palette-item:not([hidden])', p);
    if (!vis.length) return;
    const cur = vis.indexOf($('.palette-item.is-active', p));
    if (e.key === 'Enter') {
      if (cur >= 0) { e.preventDefault(); vis[cur].click(); }
      return;
    }
    e.preventDefault();
    const n = e.key === 'ArrowDown' ? (cur + 1) % vis.length : (cur - 1 + vis.length) % vis.length;
    setActive(p, vis[n]);
  });
  on('pointermove', '.palette-item', (e, it) => {
    if (!it.classList.contains('is-active')) setActive(it.closest('.palette'), it, false);
  });
  on('click', '.palette-item', (e, it) => {
    const p = it.closest('dialog');
    if (p && !it.hasAttribute('data-keep')) p.close();
  });
  d.addEventListener('keydown', (e) => {
    if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'k') return;
    const p = $('dialog.palette');
    if (!p) return;
    e.preventDefault();
    if (p.open) p.close(); else open(p);
  });

  /* ══ Calendario ═════════════════════════════════════════ */
  const pad2 = (n) => String(n).padStart(2, '0');
  const iso = (dt) => `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
  const parseLocal = (s) => { const [y, m, dd] = s.split('-').map(Number); return new Date(y, m - 1, dd); };
  function calendar(el) {
    const lang = el.dataset.lang || root.lang || 'es-AR';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let sel = el.dataset.value ? parseLocal(el.dataset.value) : null;
    let view = new Date((sel || today).getFullYear(), (sel || today).getMonth(), 1);
    const fmtTitle = new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' });
    const cap = (t) => t.charAt(0).toLocaleUpperCase(lang) + t.slice(1);
    const fmtDay = new Intl.DateTimeFormat(lang, { weekday: 'short' });
    const fmtFull = new Intl.DateTimeFormat(lang, { dateStyle: 'full' });
    const weekdays = Array.from({ length: 7 }, (_, i) => fmtDay.format(new Date(2024, 0, 1 + i)).replace('.', ''));

    function render() {
      const y = view.getFullYear();
      const m = view.getMonth();
      const lead = (new Date(y, m, 1).getDay() + 6) % 7;
      const cells = [];
      for (let i = 0; i < 42; i++) {
        const dt = new Date(y, m, 1 - lead + i);
        const cls = [dt.getMonth() !== m && 'is-out', +dt === +today && 'is-today'].filter(Boolean).join(' ');
        const pressed = sel && +dt === +sel;
        cells.push(`<button type="button" data-date="${iso(dt)}" class="${cls}" aria-pressed="${!!pressed}" aria-label="${esc(fmtFull.format(dt))}">${dt.getDate()}</button>`);
      }
      el.innerHTML = `<div class="calendar-head">`
        + `<button type="button" class="btn btn-ghost btn-icon btn-sm" data-cal="-1" aria-label="${esc(T.prevMonth)}">${svg(P.left)}</button>`
        + `<strong aria-live="polite">${esc(cap(fmtTitle.format(view)))}</strong>`
        + `<button type="button" class="btn btn-ghost btn-icon btn-sm" data-cal="1" aria-label="${esc(T.nextMonth)}">${svg(P.right)}</button>`
        + `</div><div class="calendar-grid">${weekdays.map((w) => `<abbr>${esc(w)}</abbr>`).join('')}${cells.join('')}</div>`;
    }
    el.addEventListener('click', (e) => {
      const nav = e.target.closest('[data-cal]');
      if (nav) { view = new Date(view.getFullYear(), view.getMonth() + Number(nav.dataset.cal), 1); render(); return; }
      const b = e.target.closest('[data-date]');
      if (!b) return;
      sel = parseLocal(b.dataset.date);
      el.dataset.value = b.dataset.date;
      if (sel.getMonth() !== view.getMonth()) view = new Date(sel.getFullYear(), sel.getMonth(), 1);
      render();
      el.querySelector(`[data-date="${b.dataset.date}"]`)?.focus();
      emit(el, 'change', { value: el.dataset.value, date: sel });
    });
    render();
  }

  /* ══ Carrusel ═══════════════════════════════════════════ */
  function carousel(c) {
    const track = $('.carousel-track', c);
    if (!track) return;
    const dots = $('.carousel-dots', c);
    const items = Array.from(track.children);
    if (dots && !dots.children.length) dots.innerHTML = items.map(() => '<i></i>').join('');
    const step = () => {
      const first = track.firstElementChild;
      return first ? first.getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0) : track.clientWidth;
    };
    const sync = () => {
      if (!dots) return;
      const i = Math.round(track.scrollLeft / (step() || 1));
      Array.from(dots.children).forEach((dot, k) => dot.classList.toggle('is-active', k === i));
    };
    c._go = (dir) => track.scrollBy({ left: dir * step(), behavior: reduced() ? 'auto' : 'smooth' });
    track.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
    if (!track.hasAttribute('tabindex')) track.tabIndex = 0;
    sync();
  }
  on('click', '[data-carousel]', (e, b) => b.closest('.carousel')?._go?.(b.dataset.carousel === 'prev' ? -1 : 1));
  on('keydown', '.carousel-track', (e, t) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    t.closest('.carousel')?._go?.(e.key === 'ArrowLeft' ? -1 : 1);
  });

  /* ══ Pasos ══════════════════════════════════════════════
     <button data-steps="#wizard" data-go="next|prev"> */
  on('click', '[data-steps]', (e, b) => {
    const list = $(b.dataset.steps);
    if (!list) return;
    const steps = $$('.step', list);
    let i = steps.findIndex((s) => s.getAttribute('aria-current') === 'step');
    if (i < 0) i = steps.filter((s) => s.classList.contains('is-done')).length;
    const n = b.dataset.go === 'prev' ? Math.max(0, i - 1) : Math.min(steps.length, i + 1);
    steps.forEach((s, k) => {
      s.classList.toggle('is-done', k < n);
      if (k === n) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current');
    });
    emit(list, 'change', { step: n, done: n === steps.length });
  });

  /* ══ Tabla ordenable: th[aria-sort] ═════════════════════ */
  const coll = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  function sortBy(th) {
    const table = th.closest('table');
    const body = table?.tBodies[0];
    if (!body) return;
    const idx = Array.from(th.parentElement.children).indexOf(th);
    const dir = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
    $$('th[aria-sort]', table).forEach((h) => h.setAttribute('aria-sort', 'none'));
    th.setAttribute('aria-sort', dir);
    const key = (r) => { const c = r.cells[idx]; return c ? (c.dataset.value ?? c.textContent.trim()) : ''; };
    const rows = Array.from(body.rows).sort((a, b) => coll.compare(key(a), key(b)) * (dir === 'ascending' ? 1 : -1));
    body.append(...rows);
    emit(table, 'sort', { column: idx, dir });
  }
  on('click', 'th[aria-sort]', (e, th) => { if (!e.target.closest('input, button, a')) sortBy(th); });

  /* Seleccionar todas las filas: input[data-check-all] en el encabezado */
  on('change', '[data-check-all]', (e, all) => {
    const table = all.closest('table');
    $$('tbody input[type="checkbox"]', table).forEach((c) => { c.checked = all.checked; });
  });
  on('change', 'tbody input[type="checkbox"]', (e, c) => {
    const table = c.closest('table');
    const all = table && $('[data-check-all]', table);
    if (!all) return;
    const boxes = $$('tbody input[type="checkbox"]', table);
    const n = boxes.filter((x) => x.checked).length;
    all.checked = n === boxes.length;
    all.indeterminate = n > 0 && n < boxes.length;
  });
  on('keydown', 'th[aria-sort]', (e, th) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sortBy(th); } });

  /* ══ Infra: uptime y sparklines ═════════════════════════ */
  function uptime(el) {
    const s = el.dataset.uptime || '';
    const bars = $('.uptime-bars', el) || el;
    const n = s.length;
    bars.innerHTML = Array.from(s).map((c, i) => {
      const ago = n - 1 - i;
      const when = ago === 0 ? T.today : ago === 1 ? T.yesterday : T.daysAgo(ago);
      const cls = { x: 'is-down', d: 'is-warn', '-': 'is-none' }[c] || '';
      const pos = i < 6 ? ' data-tip-pos="right"' : ago < 6 ? ' data-tip-pos="left"' : '';
      return `<i class="${cls}" data-tip="${esc(when)} · ${esc(T.status[c] || T.status.u)}"${pos}></i>`;
    }).join('');
  }
  function spark(el) {
    const vals = (el.dataset.spark || '').split(/[\s,]+/).map(Number).filter((v) => !Number.isNaN(v));
    if (vals.length < 2) return;
    const min = Math.min(...vals);
    const span = Math.max(...vals) - min || 1;
    const W = 100;
    const H = 32;
    const pts = vals.map((v, i) => [(i / (vals.length - 1)) * W, H - 2 - ((v - min) / span) * (H - 4)]);
    let path = `M${pts[0][0]} ${pts[0][1].toFixed(2)}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const mx = ((x0 + x1) / 2).toFixed(2);
      path += ` C${mx} ${y0.toFixed(2)} ${mx} ${y1.toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)}`;
    }
    el.setAttribute('viewBox', `0 0 ${W} ${H}`);
    el.setAttribute('preserveAspectRatio', 'none');
    if (!el.hasAttribute('role')) el.setAttribute('role', 'img');
    el.innerHTML = `<path class="spark-area" d="${path} L${W} ${H} L0 ${H}Z"/><path class="spark-line" d="${path}"/>`;
  }

  /* ══ Rarezas ════════════════════════════════════════════ */
  function marquee(m) {
    const t = $('.marquee-track', m);
    if (!t || m.querySelectorAll('.marquee-track').length > 1) return;
    const c = t.cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    c.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
    m.append(c);
  }

  /* Reflejo que sigue al puntero en .spotlight */
  let spotRaf = 0;
  let lastMove = null;
  d.addEventListener('pointermove', (e) => {
    lastMove = e;
    if (spotRaf) return;
    spotRaf = requestAnimationFrame(() => {
      spotRaf = 0;
      const el = lastMove.target instanceof Element && lastMove.target.closest('.spotlight');
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', Math.round(lastMove.clientX - r.left) + 'px');
      el.style.setProperty('--my', Math.round(lastMove.clientY - r.top) + 'px');
    });
  }, { passive: true });

  /* Scrollspy: data-scrollspy en un nav con links a #secciones */
  function scrollspy(nav) {
    if (typeof IntersectionObserver === 'undefined') return;
    const map = new Map();
    $$('a[href^="#"]', nav).forEach((a) => {
      const id = decodeURIComponent(a.hash.slice(1));
      const sec = id && d.getElementById(id);
      if (sec) map.set(sec, a);
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        map.forEach((a) => a.removeAttribute('aria-current'));
        map.get(en.target)?.setAttribute('aria-current', 'true');
        emit(nav, 'spy', { id: en.target.id });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    map.forEach((a, sec) => io.observe(sec));
  }

  /* ══ Init ═══════════════════════════════════════════════ */
  function init(scope = d) {
    $$('input[type="range"]', scope).forEach(rangeFill);
    $$('.segmented, [role="tablist"]', scope).forEach((l) => {
      if (once(l)) {
        ro?.observe(l);
        $$(':scope > [role="tab"]', l).forEach((t) => { t.tabIndex = t.getAttribute('aria-selected') === 'true' ? 0 : -1; });
      }
      indicate(l);
    });
    $$('[data-uptime]', scope).forEach(uptime);
    $$('svg[data-spark]', scope).forEach(spark);
    $$('.marquee', scope).forEach(marquee);
    $$('[data-calendar]', scope).forEach((el) => once(el) && calendar(el));
    $$('.carousel', scope).forEach((el) => once(el) && carousel(el));
    $$('[data-scrollspy]', scope).forEach((el) => once(el) && scrollspy(el));
    syncMode();
    return scope;
  }

  if (persist()) {
    const m = store.get('mode');
    const a = store.get('accent');
    if (m) root.dataset.mode = m;
    if (a) accent(a);
  }
  d.fonts?.ready.then(() => $$('.segmented, [role="tablist"]').forEach(indicate));

  const Mate = { version: VERSION, t: T, init, open, close, toast, mode, scheme, accent, sidebar, place, $, $$ };
  global.Mate = Mate;
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', () => init());
  else init();
})(typeof window !== 'undefined' ? window : this);
