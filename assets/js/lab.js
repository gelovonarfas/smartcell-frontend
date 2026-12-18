/* ============================================================
   SC/Lab · вкладки «З чим працює лабораторія» і галерея «Обладнання» (2026-12-16)

   Вкладки [data-lab-tabs] — шаблон WAI-ARIA Tabs: клік або стрілки ←/→, Home, End
   перемикають рівень. Без скрипта список вкладок прихований (hidden),
   видно всі панелі з підзаголовками — контент не губиться.

   Галерея [data-lab-gallery] — стрічка зі scroll-snap. Скрипт додає стрілки
   (вимкнені на краях), лічильник «01 / 04» і перегляд кадру на весь екран
   у <dialog>: Esc закриває, ←/→ гортають, клік по полю довкола — закриває.
   «Периметр» [data-lab-perimeter] — рамка навколо трьох пунктів дорисовується при появі.
   Кількість кадрів — з DOM; тексти — у розмітці (крім цифр лічильника).
   ============================================================ */
(function () {
  'use strict';

  var slice = Array.prototype.slice;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  slice.call(document.querySelectorAll('[data-lab-tabs]')).forEach(initTabs);
  slice.call(document.querySelectorAll('[data-lab-gallery]')).forEach(initGallery);
  slice.call(document.querySelectorAll('[data-lab-perimeter]')).forEach(initPerimeter);
  /* Інфоблоки (2026-12-17): столбики шкал виростають, коли блок у вікні — та сама механіка armed → drawn */
  slice.call(document.querySelectorAll('[data-lab-facts]')).forEach(initPerimeter);

  /* ---------- Плитка-файл: після кліку на мить галочка замість стрілки ----------
     Завантаження робить сам браузер (атрибут download); тут лише відгук. */
  slice.call(document.querySelectorAll('[data-lab-file]')).forEach(function (a) {
    var t = 0;
    a.addEventListener('click', function () {
      a.classList.add('sc-is-done');
      clearTimeout(t);
      t = setTimeout(function () { a.classList.remove('sc-is-done'); }, 1800);
    });
  });

  /* ---------- «Периметр»: рамка дорисовується, коли блок у вікні ----------
     sc-is-armed ховає лінію й пункти, sc-is-drawn запускає обхід контуру.
     Без IntersectionObserver і при reduced-motion нічого не ставимо — рамка ціла. */
  function initPerimeter(el) {
    if (reduced || !('IntersectionObserver' in window)) return;
    el.classList.add('sc-is-armed');
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      requestAnimationFrame(function () { el.classList.add('sc-is-drawn'); });
    }, { threshold: 0.35 });
    io.observe(el);
  }

  /* ---------- Вкладки ---------- */
  function initTabs(root) {
    var list = root.querySelector('[role="tablist"]');
    if (!list) return;
    var tabs = slice.call(list.querySelectorAll('[role="tab"]'));
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    if (!tabs.length || panels.indexOf(null) !== -1) return;

    function select(i, focus) {
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        panels[k].hidden = !on;
      });
      place(tabs[i]);
      if (focus) tabs[i].focus();
    }

    /* Бігунок: позиція від самої вкладки; x можна підмінити — для підказки */
    var ind = list.querySelector('[data-tabs-indicator]');
    function place(tab, x) {
      if (!ind) return;
      list.style.setProperty('--tab-x', (x == null ? tab.offsetLeft : x) + 'px');
      list.style.setProperty('--tab-y', (tab.offsetTop + tab.offsetHeight - ind.offsetHeight) + 'px');
      list.style.setProperty('--tab-w', tab.offsetWidth + 'px');
    }
    function current() {
      for (var k = 0; k < tabs.length; k++) if (tabs[k].getAttribute('aria-selected') === 'true') return tabs[k];
      return tabs[0];
    }
    function remeasure() { place(current()); }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i, false); });
      t.addEventListener('keydown', function (e) {
        var n = tabs.length, j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % n;
        else if (e.key === 'ArrowLeft') j = (i - 1 + n) % n;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = n - 1;
        if (j === null) return;
        e.preventDefault();
        select(j, true);
      });
    });

    /* Телефон (2026-12-17): назви рівнів довгі, вкладки ламались у два-три рядки.
       На вузькому екрані вкладок немає — три рівні йдуть підряд, кожен під своїм H3
       (той самий вигляд, що й без скрипта). Брейкпоінт — той самий 640, що в CSS. */
    var narrow = window.matchMedia ? window.matchMedia('(max-width: 640px)') : null;
    function isNarrow() { return !!(narrow && narrow.matches); }
    function applyMode() {
      if (isNarrow()) {
        list.hidden = true;
        root.classList.remove('sc-is-ready');
        panels.forEach(function (p) {
          p.hidden = false;
          p.removeAttribute('role');      /* без списку вкладок панель — просто розділ */
          p.removeAttribute('tabindex');
        });
      } else {
        panels.forEach(function (p) {
          p.setAttribute('role', 'tabpanel');
          p.tabIndex = 0;
        });
        list.hidden = false;
        root.classList.add('sc-is-ready');
        select(tabs.indexOf(current()), false);
      }
    }
    if (ind) root.classList.add('sc-has-indicator');
    applyMode();
    if (narrow) {
      if (narrow.addEventListener) narrow.addEventListener('change', applyMode);
      else if (narrow.addListener) narrow.addListener(applyMode);
    }
    if (!ind) return;

    /* Ширина вкладок змінюється зі шрифтом і шириною вікна — міряємо заново */
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
    window.addEventListener('resize', remeasure);
    if (window.ResizeObserver) new ResizeObserver(remeasure).observe(list);

    /* Перша установка без анімації: перехід вмикаємо кадром пізніше */
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { list.classList.add('sc-is-ready'); });
    });

    /* Підказка, як у вкладок напрямку (direction-tabs.js, п. 6): коли лінія вкладок
       уперше повністю на екрані, бігунок під'їжджає на третину шляху до сусідньої
       вкладки й повертається. Один раз; не після кліку чи клавіатури; не при «зменшити рух». */
    var touched = false;
    root.addEventListener('pointerdown', function () { touched = true; });
    root.addEventListener('keydown', function () { touched = true; });
    function peek() {
      var cur = current(), i = tabs.indexOf(cur);
      var next = tabs[i + 1] || tabs[i - 1];
      if (touched || !next || isNarrow()) return;
      var PEEK = 0.35; /* частка шляху до сусідньої вкладки */
      place(cur, cur.offsetLeft + (next.offsetLeft - cur.offsetLeft) * PEEK);
      setTimeout(remeasure, 520);
    }
    if (!reduced && window.IntersectionObserver) {
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        setTimeout(peek, 400);
      }, { threshold: 1, rootMargin: '0px 0px -20% 0px' });
      io.observe(list);
    }
  }

  /* ---------- Галерея ---------- */
  function initGallery(root) {
    var track = root.querySelector('[data-gallery-track]');
    if (!track) return;
    var viewport = track.parentElement;
    var slides = slice.call(track.children);
    var openers = slides.map(function (s) { return s.querySelector('[data-gallery-open]'); });
    var prev = root.querySelector('[data-gallery-prev]');
    var next = root.querySelector('[data-gallery-next]');
    var counter = root.querySelector('[data-gallery-counter]');
    var n = slides.length;
    if (!n) return;

    function pad(x) { return (x < 10 ? '0' : '') + x; }
    function offset(i) { return slides[i].offsetLeft - slides[0].offsetLeft; }
    function atEnd() { return viewport.scrollLeft >= viewport.scrollWidth - viewport.clientWidth - 1; }

    /* Поточний кадр — найближчий лівим краєм до позиції стрічки; у кінці — останній,
       бо при трьох кадрах у вікні до четвертого лівим краєм не доїхати */
    function current() {
      if (atEnd()) return n - 1;
      var x = viewport.scrollLeft, best = 0, d = Infinity;
      for (var i = 0; i < n; i++) {
        var dd = Math.abs(offset(i) - x);
        if (dd < d) { d = dd; best = i; }
      }
      return best;
    }

    /* Колода (2026-12-16): ширше 640 px кадри не гортаються стрічкою — один у фокусі
       ліворуч, наступні праворуч дедалі менші й розмитіші (вигляд — sc-lab.css,
       .sc-is-deck). Тут лише номер фокусного кадру й data-deck на кожному. */
    var wide = window.matchMedia ? window.matchMedia('(min-width: 641px)') : null;
    var deck = false;
    var active = 0;

    function paint() {
      /* По колу: відстань від фокуса вперед за модулем n; останній перед фокусом — past */
      slides.forEach(function (s, k) {
        var d = (k - active + n) % n;
        s.setAttribute('data-deck', d <= 2 ? String(d) : d === 3 ? 'far' : d === n - 1 ? 'past' : 'hidden');
      });
    }

    function index() { return deck ? active : current(); }

    function update() {
      var i = index();
      if (counter) counter.textContent = pad(i + 1) + ' / ' + pad(n);
      if (prev) prev.disabled = deck ? false : viewport.scrollLeft <= 1; /* колода — по колу */
      if (next) next.disabled = deck ? false : atEnd();
    }

    function focusOn(i) {
      active = (i % n + n) % n;
      paint();
      update();
    }

    function go(dir) {
      if (deck) { focusOn(active + dir); return; }
      var i = Math.max(0, Math.min(n - 1, current() + dir));
      viewport.scrollTo({ left: offset(i), behavior: reduced ? 'auto' : 'smooth' });
    }

    function setMode() {
      var on = !!(wide && wide.matches);
      if (on === deck) return;
      if (on) {
        active = current();
        deck = true;
        root.classList.add('sc-is-deck');
        viewport.scrollLeft = 0;
        paint();
      } else {
        deck = false;
        root.classList.remove('sc-is-deck');
        slides.forEach(function (s) { s.removeAttribute('data-deck'); });
        viewport.scrollLeft = offset(active);
      }
      update();
    }

    if (prev) prev.addEventListener('click', function () { go(-1); restart(); });
    if (next) next.addEventListener('click', function () { go(1); restart(); });

    /* ---------- Автоперемикання з полосою-таймером (2026-12-16) ----------
       Як факти FC365 (science-facts.js): полоса під стрілками заповнюється за
       --lgallery-interval і перемикає на наступний кадр. Йде лише коли галерея
       у вікні, вкладка видима, курсор не над галереєю, фокус не всередині
       і перегляд на весь екран закритий. При «зменшити рух» — тільки стрілки. */
    var bar = root.querySelector('[data-gallery-progress]');
    var interval = parseFloat(getComputedStyle(root).getPropertyValue('--lgallery-interval')) || 5000;
    var timer = 0, inView = false, hover = false, focusIn = false, modal = false;

    function canRun() { return !reduced && inView && !hover && !focusIn && !modal && !document.hidden; }

    function advance() {
      if (deck) { focusOn(active + 1); return; }
      if (atEnd()) viewport.scrollTo({ left: 0, behavior: 'smooth' });
      else go(1);
    }

    function setFill(v) { root.style.setProperty('--lgallery-fill', v); }

    function restart() {
      clearTimeout(timer);
      root.classList.remove('sc-is-running');
      setFill(0);
      if (!canRun() || !bar) return;
      /* полоса: миттєво в 0, кадром пізніше — перехід до 1 завдовжки в інтервал */
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          if (!canRun()) return;
          root.classList.add('sc-is-running');
          setFill(1);
        });
      });
      timer = setTimeout(function () { advance(); restart(); }, interval);
    }

    function hold() {
      clearTimeout(timer);
      if (!bar) return;
      /* фіксуємо поточне заповнення, щоб перехід не докрутився сам */
      var track = bar.parentNode.getBoundingClientRect().width || 1;
      var fill = Math.min(1, Math.max(0, bar.getBoundingClientRect().width / track));
      root.classList.remove('sc-is-running');
      setFill(fill.toFixed(3));
    }

    function sync() { if (canRun()) restart(); else hold(); }

    if (!reduced && bar) {
      var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)');
      var area = [viewport, root.querySelector('.sc-lgallery__controls')];
      if (fine && fine.matches) {
        area.forEach(function (el) {
          if (!el) return;
          el.addEventListener('mouseenter', function () { hover = true; sync(); });
          el.addEventListener('mouseleave', function () { hover = false; sync(); });
        });
      }
      root.addEventListener('focusin', function (e) {
        if (e.target.closest && e.target.closest('[data-gallery-dialog]')) return;
        /* пауза лише для клавіатури: після кліку мишею фокус лишається на стрілці,
           і без цієї перевірки галерея стояла б, доки не клацнеш деінде */
        var kb = true;
        try { kb = e.target.matches(':focus-visible'); } catch (err) { /* старі браузери */ }
        if (!kb) return;
        focusIn = true; sync();
      });
      root.addEventListener('focusout', function (e) {
        if (root.contains(e.relatedTarget)) return;
        focusIn = false; sync();
      });
      document.addEventListener('visibilitychange', sync);
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          inView = entries[0].isIntersecting; sync();
        }, { threshold: 0.4 }).observe(viewport);
      } else { inView = true; sync(); }
      /* стрічку на телефоні гортають пальцем — відлік починаємо заново */
      viewport.addEventListener('touchstart', function () { if (!deck) restart(); }, { passive: true });
    }

    var raf = 0;
    function schedule() {
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; update(); });
    }
    viewport.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    if (wide) {
      if (wide.addEventListener) wide.addEventListener('change', setMode);
      else if (wide.addListener) wide.addListener(setMode);
    }
    setMode();
    update();

    /* Кадри за правим краєм стрічки обрізані нею, і img-lazy.js їх не бачить, доки
       не догорнеш, — тоді кадр з'являвся б порожнім. Коли галерея підходить до
       вікна, підставляємо адреси всім кадрам одразу. */
    function loadAll() {
      slice.call(track.querySelectorAll('img[data-src]')).forEach(function (img) {
        var srcset = img.getAttribute('data-srcset');
        if (srcset) { img.setAttribute('srcset', srcset); img.removeAttribute('data-srcset'); }
        img.setAttribute('src', img.getAttribute('data-src'));
        img.removeAttribute('data-src');
      });
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) { loadAll(); io.disconnect(); }
      }, { rootMargin: '300px 0px' });
      io.observe(track);
    } else {
      loadAll();
    }

    /* Перегляд на весь екран */
    var dialog = root.querySelector('[data-gallery-dialog]');
    var full = root.querySelector('[data-gallery-full]');
    if (!dialog || !full || typeof dialog.showModal !== 'function') return;
    var shown = 0;
    var opener = null;

    function show(i) {
      shown = (i + n) % n;
      var btn = openers[shown];
      var img = btn && btn.querySelector('img');
      full.src = btn ? btn.getAttribute('data-full') : '';
      full.alt = img ? img.alt : '';
    }

    openers.forEach(function (btn, i) {
      if (!btn) return;
      btn.addEventListener('click', function () {
        if (deck && i !== active) { focusOn(i); restart(); return; } /* кадр углибині спершу стає фокусним */
        opener = btn;
        show(i);
        modal = true; sync();
        dialog.showModal();
      });
    });

    function bind(sel, fn) {
      var el = dialog.querySelector(sel);
      if (el) el.addEventListener('click', fn);
    }
    bind('[data-gallery-close]', function () { dialog.close(); });
    bind('[data-gallery-dprev]', function () { show(shown - 1); });
    bind('[data-gallery-dnext]', function () { show(shown + 1); });

    dialog.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(shown - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); show(shown + 1); }
    });
    /* Клік по полю довкола кадру (по самому <dialog>, не по кадру й кнопках) — закрити */
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', function () {
      /* Стрічка стає на кадр, який дивилися останнім, фокус — на нього */
      if (deck) focusOn(shown);
      else viewport.scrollTo({ left: offset(shown), behavior: 'auto' });
      modal = false; sync();
      (openers[shown] || opener).focus({ preventScroll: true });
    });
  }
}());
