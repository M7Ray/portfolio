/*
 * main.js · Mohammad Rayyan portfolio
 * Vanilla JavaScript, no dependencies, loaded with `defer`.
 *
 * Security notes
 * - No innerHTML / outerHTML / insertAdjacentHTML anywhere. Dynamic text is written with textContent.
 * - Case details are cloned from inert <template> elements that ship with the page.
 * - No inline event handlers; everything is wired with addEventListener (CSP: script-src 'self').
 * - Inline styles are only set through the CSSOM (element.style.setProperty), which CSP allows.
 *
 * Modules
 *   1. Helpers
 *   2. Theme toggle
 *   3. Header, navigation and mobile menu
 *   4. Hero entrance (character decode, typewriter, staggered CTAs)
 *   5. Requirement trace diagram
 *   6. Case studies: horizontal scroll track (desktop) and swipe progress (touch)
 *   7. Case details dialog
 *   8. Press-and-hold to open a case (touch)
 *   9. Copy email, footer year
 */
(function () {
  'use strict';

  /* 1. Helpers ------------------------------------------------------------ */
  var doc = document;
  var root = doc.documentElement;
  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function reducedMotion() { return motionQuery.matches; }
  function $(selector, scope) { return (scope || doc).querySelector(selector); }
  function $$(selector, scope) { return Array.prototype.slice.call((scope || doc).querySelectorAll(selector)); }
  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
  function onMediaChange(query, handler) {
    if (query.addEventListener) query.addEventListener('change', handler);
    else if (query.addListener) query.addListener(handler); // older Safari
  }
  function debounce(fn, wait) {
    var timer = 0;
    return function () {
      window.clearTimeout(timer);
      timer = window.setTimeout(fn, wait);
    };
  }

  var storage = {
    get: function (key) {
      try { return window.localStorage.getItem(key); } catch (e) { return null; }
    },
    set: function (key, value) {
      try { window.localStorage.setItem(key, value); } catch (e) { /* storage unavailable: ignore */ }
    }
  };

  var statusEl = $('[data-status]');
  function announce(message) {
    if (!statusEl) return;
    statusEl.textContent = '';
    window.setTimeout(function () { statusEl.textContent = message; }, 50);
  }

  /* 2. Theme toggle -------------------------------------------------------- */
  (function initTheme() {
    var THEME_KEY = 'mr-theme';
    var toggles = $$('[data-theme-toggle]');
    var lightQuery = window.matchMedia('(prefers-color-scheme: light)');

    function applyTheme(theme, persist) {
      root.setAttribute('data-theme', theme);
      toggles.forEach(function (btn) {
        btn.setAttribute('aria-checked', theme === 'dark' ? 'true' : 'false');
      });
      if (persist) storage.set(THEME_KEY, theme);
    }

    applyTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark', false);

    toggles.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        if (!reducedMotion()) {
          root.classList.add('theme-anim');
          window.setTimeout(function () { root.classList.remove('theme-anim'); }, 400);
        }
        applyTheme(next, true);
      });
    });

    // Follow the operating system only until the visitor makes an explicit choice.
    onMediaChange(lightQuery, function (event) {
      if (!storage.get(THEME_KEY)) applyTheme(event.matches ? 'light' : 'dark', false);
    });
  })();

  /* 3. Header, navigation and mobile menu ---------------------------------- */
  (function initNav() {
    var header = $('[data-header]');
    var nav = $('#site-nav');
    var menuBtn = $('[data-menu-toggle]');
    var links = $$('.nav__link');
    var compactQuery = window.matchMedia('(max-width: 1080px)');

    function onScroll() {
      if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    function setMenu(open, returnFocus) {
      if (!menuBtn || !nav) return;
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.classList.toggle('is-open', open);
      header.classList.toggle('is-menu-open', open);
      if (!open && returnFocus) menuBtn.focus();
    }

    if (menuBtn) {
      menuBtn.addEventListener('click', function () {
        setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
      });
    }
    $$('a', nav).forEach(function (link) {
      link.addEventListener('click', function () { setMenu(false); });
    });
    doc.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav && nav.classList.contains('is-open')) setMenu(false, true);
    });
    doc.addEventListener('click', function (event) {
      if (nav && nav.classList.contains('is-open') && !header.contains(event.target)) setMenu(false);
    });
    onMediaChange(compactQuery, function () { setMenu(false); });

    // Highlight the nav link for the section currently in view.
    if ('IntersectionObserver' in window) {
      var byId = {};
      links.forEach(function (link) { byId[link.getAttribute('href').slice(1)] = link; });
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          links.forEach(function (link) { link.removeAttribute('aria-current'); });
          var active = byId[entry.target.id];
          if (active) active.setAttribute('aria-current', 'true');
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      Object.keys(byId).forEach(function (id) {
        var section = doc.getElementById(id);
        if (section) observer.observe(section);
      });
      var hero = $('.hero');
      if (hero) {
        new IntersectionObserver(function (entries) {
          if (entries[0].isIntersecting) links.forEach(function (link) { link.removeAttribute('aria-current'); });
        }, { rootMargin: '-45% 0px -50% 0px' }).observe(hero);
      }
    }
  })();

  /* 5. Requirement trace diagram (defined before the entrance, which runs it) */
  var trace = (function initTrace() {
    var nodes = $$('[data-trace-node]');
    var svg = $('[data-trace-svg]');
    var motion = $('[data-trace-motion]');
    var nameEl = $('[data-trace-name]');
    var descEl = $('[data-trace-desc]');
    var indexEl = $('[data-trace-index]');
    var timers = [];
    // Distance along the closed path (total 648) at which the pulse reaches each node.
    var ARRIVALS = [0, 112, 224, 324, 436, 548];
    var PATH_LENGTH = 648;
    var DURATION = 3200;

    function activate(index) {
      nodes.forEach(function (node, i) {
        var on = i === index;
        node.classList.toggle('is-active', on);
        node.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      var node = nodes[index];
      if (!node) return;
      nameEl.textContent = node.getAttribute('data-name');
      descEl.textContent = node.getAttribute('data-desc');
      indexEl.textContent = String(index + 1).padStart(2, '0');
    }

    function stopRun() {
      timers.forEach(window.clearTimeout);
      timers = [];
      if (svg) svg.classList.remove('is-armed', 'is-running');
    }

    nodes.forEach(function (node, i) {
      node.addEventListener('click', function () { stopRun(); activate(i); });
      node.addEventListener('focus', function () { stopRun(); activate(i); });
      node.addEventListener('mouseenter', function () { stopRun(); activate(i); });
    });

    // One orchestrated pass: the line draws itself while a signal travels through each stage.
    function run() {
      if (!svg || !motion || typeof motion.beginElement !== 'function' || reducedMotion()) {
        activate(0);
        return;
      }
      stopRun();
      svg.classList.add('is-armed');
      // Force a style flush so the dash offset starts from "hidden" before transitioning.
      void svg.getBoundingClientRect();
      svg.classList.add('is-running');
      motion.beginElement();
      ARRIVALS.forEach(function (distance, i) {
        timers.push(window.setTimeout(function () { activate(i); }, (distance / PATH_LENGTH) * DURATION));
      });
      timers.push(window.setTimeout(function () {
        svg.classList.remove('is-running', 'is-armed');
        activate(0);
      }, DURATION + 150));
    }

    // Hide the line before the entrance so it can draw itself in once the card appears.
    function arm() {
      if (svg && !reducedMotion()) svg.classList.add('is-armed');
    }

    activate(0);
    return { run: run, arm: arm, activate: activate };
  })();

  /* 4. Hero entrance ------------------------------------------------------- */
  (function initEntrance() {
    var hero = $('.hero');
    if (!hero) return;
    var nameEl = $('[data-decode]', hero);
    var roleEl = $('[data-type]', hero);
    var caret = $('[data-caret]', hero);

    if (reducedMotion()) {
      hero.classList.add('is-static', 'is-entered');
      return;
    }

    var GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&+<>/=';
    function randomGlyph() { return GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length)); }

    // Character decode: every letter starts as a cycling glyph and settles left to right.
    function decode(el, done) {
      var text = el.textContent.trim();
      var cells = [];
      el.textContent = '';
      text.split(' ').forEach(function (word, wordIndex, words) {
        var wordEl = doc.createElement('span');
        wordEl.className = 'word';
        Array.from(word).forEach(function (char) {
          var cell = doc.createElement('span');
          var finalChar = doc.createElement('span');
          var glyph = doc.createElement('span');
          cell.className = 'ch';
          finalChar.className = 'ch__final';
          glyph.className = 'ch__glyph';
          finalChar.textContent = char;
          glyph.textContent = randomGlyph();
          cell.appendChild(finalChar);
          cell.appendChild(glyph);
          wordEl.appendChild(cell);
          cells.push({ cell: cell, glyph: glyph, settleAt: 0, done: false });
        });
        el.appendChild(wordEl);
        if (wordIndex < words.length - 1) el.appendChild(doc.createTextNode(' '));
      });
      cells.forEach(function (item, i) { item.settleAt = 140 + i * 46 + Math.random() * 160; });
      el.classList.add('is-live');

      var start = performance.now();
      var lastSwap = 0;
      function frame(now) {
        var elapsed = now - start;
        var swap = now - lastSwap > 50;
        var pending = 0;
        if (swap) lastSwap = now;
        cells.forEach(function (item) {
          if (item.done) return;
          if (elapsed >= item.settleAt) {
            item.done = true;
            item.cell.classList.add('is-set');
            return;
          }
          pending += 1;
          if (swap) item.glyph.textContent = randomGlyph();
        });
        if (pending) window.requestAnimationFrame(frame);
        else if (done) done();
      }
      window.requestAnimationFrame(frame);
    }

    // Typewriter for the role line.
    function typewriter(el, done) {
      var text = el.textContent.trim();
      var i = 0;
      el.textContent = '';
      el.classList.add('is-live');
      if (caret) caret.classList.add('is-typing');
      function step() {
        i += 1;
        el.textContent = text.slice(0, i);
        if (i < text.length) window.setTimeout(step, 34 + Math.random() * 26);
        else {
          if (caret) { caret.classList.remove('is-typing'); caret.classList.add('is-blinking'); }
          if (done) done();
        }
      }
      window.setTimeout(step, 80);
    }

    trace.arm();
    hero.classList.add('is-entering');
    if (nameEl) decode(nameEl);
    window.setTimeout(function () { if (roleEl) typewriter(roleEl); }, 620);
    window.setTimeout(function () { hero.classList.add('is-entered'); }, 900);
    window.setTimeout(function () { trace.run(); }, 1500);
  })();

  /* 5b. Experience timeline: a marker travels down the rail with the scroll -- */
  (function initTimeline() {
    var wrap = $('[data-timeline]');
    if (!wrap) return;
    var items = $$('.timeline__item', wrap);
    var nodes = items.map(function (item) { return $('.timeline__node', item); });
    if (nodes.length < 2) return;
    var start = 0, span = 0, centres = [], ticking = false;

    // Measure node centres relative to the wrapper (re-run on resize and font load).
    function measure() {
      var box = wrap.getBoundingClientRect();
      centres = nodes.map(function (node) {
        var r = node.getBoundingClientRect();
        return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
      });
      start = centres[0].y;
      span = centres[centres.length - 1].y - start;
      wrap.style.setProperty('--tl-x', centres[0].x.toFixed(1) + 'px');
      wrap.style.setProperty('--tl-start', start.toFixed(1) + 'px');
      update();
    }

    // The marker sits where the middle of the screen crosses the rail.
    function update() {
      ticking = false;
      var top = wrap.getBoundingClientRect().top;
      var y = clamp(window.innerHeight * 0.5 - top, start, start + span);
      wrap.style.setProperty('--tl-y', y.toFixed(1) + 'px');
      wrap.style.setProperty('--tl-fill', (y - start).toFixed(1) + 'px');
      items.forEach(function (item, i) { item.classList.toggle('is-reached', i > 0 && centres[i].y <= y + 1); });
    }

    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', debounce(measure, 100));
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(measure);
    measure();
    wrap.classList.add('is-live');
  })();

  /* 6 + 7 + 8. Case studies --------------------------------------------- */
  (function initCases() {
    var section = $('[data-cases]');
    if (!section) return;
    var pin = $('[data-cases-pin]', section);
    var viewport = $('[data-cases-viewport]', section);
    var track = $('[data-cases-track]', section);
    var items = $$('[data-case]', track);
    var currentEl = $('[data-case-current]', section);
    var bar = $('[data-case-bar]', section);
    var desktopQuery = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');

    var horizontal = false;
    var distance = 0;
    var target = 0;
    var current = 0;
    var rafId = 0;
    var lastIndex = -1;

    function setProgress(progress) {
      if (bar) bar.style.setProperty('--p', progress.toFixed(4));
      var index = Math.round(progress * (items.length - 1));
      if (index === lastIndex) return;
      lastIndex = index;
      if (currentEl) currentEl.textContent = String(index + 1);
      items.forEach(function (item, i) { item.classList.toggle('is-current', i === index); });
    }

    // --- Desktop: pin the section and translate the track as the page scrolls ---
    function measure() {
      if (!horizontal) return;
      var last = items[items.length - 1];
      var padRight = parseFloat(window.getComputedStyle(track).paddingRight) || 0;
      distance = Math.max(0, last.offsetLeft + last.offsetWidth + padRight - viewport.clientWidth);
      pin.style.setProperty('--pin-h', ($('.cases__sticky', section).offsetHeight + distance) + 'px');
      onWindowScroll();
    }

    function render() {
      rafId = 0;
      current += (target - current) * 0.16; // gentle easing so the glide feels smooth
      if (Math.abs(target - current) < 0.5) current = target;
      track.style.setProperty('--tx', (-current).toFixed(2));
      setProgress(distance ? current / distance : 0);
      if (current !== target) rafId = window.requestAnimationFrame(render);
    }

    function onWindowScroll() {
      if (!horizontal) return;
      var rect = pin.getBoundingClientRect();
      target = clamp(-rect.top, 0, distance);
      if (!rafId) rafId = window.requestAnimationFrame(render);
    }

    // --- Touch / small screens: progress follows the native swipe position ---
    function onSwipe() {
      if (horizontal) return;
      var max = viewport.scrollWidth - viewport.clientWidth;
      setProgress(max > 0 ? clamp(viewport.scrollLeft / max, 0, 1) : 0);
    }

    function evaluateMode() {
      var wantHorizontal = desktopQuery.matches && !reducedMotion();
      if (wantHorizontal !== horizontal) {
        horizontal = wantHorizontal;
        section.classList.toggle('is-horizontal', horizontal);
        if (horizontal) {
          viewport.scrollLeft = 0;
          current = target = 0;
        } else {
          pin.style.removeProperty('--pin-h');
          track.style.removeProperty('--tx');
        }
        lastIndex = -1;
      }
      if (horizontal) {
        measure();
        current = target; // jump straight to the right place after a mode change or resize
        render();
      } else {
        onSwipe();
      }
    }

    // Keep keyboard focus visible: tabbing into an off-screen card scrolls the page to it.
    track.addEventListener('focusin', function (event) {
      if (!horizontal) return;
      var item = event.target.closest('[data-case]');
      if (!item) return;
      viewport.scrollLeft = 0; // overflow:hidden containers can still be scrolled by focus
      var rect = item.getBoundingClientRect();
      if (rect.left >= 0 && rect.right <= window.innerWidth) return; // already visible
      var padLeft = parseFloat(window.getComputedStyle(track).paddingLeft) || 0;
      var wanted = clamp(item.offsetLeft - padLeft, 0, distance);
      var pinTop = pin.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: pinTop + wanted, behavior: 'instant' });
      current = target = wanted;
      render();
    });

    window.addEventListener('scroll', onWindowScroll, { passive: true });
    viewport.addEventListener('scroll', onSwipe, { passive: true });
    window.addEventListener('resize', debounce(evaluateMode, 120));
    onMediaChange(desktopQuery, evaluateMode);
    onMediaChange(motionQuery, evaluateMode);
    if ('ResizeObserver' in window) new ResizeObserver(debounce(measure, 60)).observe(track);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(measure);
    evaluateMode();

    /* 7. Case details dialog ---------------------------------------------- */
    var dialog = $('[data-modal]');
    var panel = $('[data-modal-panel]');
    var titleEl = $('[data-modal-title]');
    var scopeEl = $('[data-modal-scope]');
    var indexEl = $('[data-modal-index]');
    var bodyEl = $('[data-modal-body]');
    var supportsDialog = dialog && typeof dialog.showModal === 'function';
    var lastTrigger = null;
    var openedAt = 0;

    function openCase(item, trigger) {
      if (!supportsDialog) return;
      var card = $('.case__card', item);
      var template = $('template[data-case-details]', card);
      titleEl.textContent = $('.case__title', card).textContent;
      scopeEl.textContent = $('.case__scope', card).textContent;
      indexEl.textContent = $('.case__index', card).textContent;
      var orgSource = $('.case__org', card);
      var orgEl = $('[data-modal-org]');
      if (orgEl) orgEl.textContent = orgSource ? orgSource.textContent : '';
      while (bodyEl.firstChild) bodyEl.removeChild(bodyEl.firstChild);
      if (template) bodyEl.appendChild(template.content.cloneNode(true));
      lastTrigger = trigger || $('[data-case-open]', item);
      openedAt = performance.now();
      root.classList.add('is-modal-open');
      dialog.classList.remove('is-closing');
      dialog.showModal();
      panel.scrollTop = 0;
    }

    function finishClose() {
      dialog.classList.remove('is-closing');
      if (dialog.open) dialog.close();
    }

    function closeCase() {
      if (!supportsDialog || !dialog.open || dialog.classList.contains('is-closing')) return;
      if (reducedMotion()) { finishClose(); return; }
      dialog.classList.add('is-closing');
      var fallback = window.setTimeout(finishClose, 320);
      panel.addEventListener('animationend', function handler() {
        window.clearTimeout(fallback);
        panel.removeEventListener('animationend', handler);
        finishClose();
      });
    }

    if (supportsDialog) {
      dialog.addEventListener('cancel', function (event) { event.preventDefault(); closeCase(); });
      dialog.addEventListener('close', function () {
        root.classList.remove('is-modal-open');
        if (lastTrigger && doc.contains(lastTrigger)) lastTrigger.focus({ preventScroll: true });
      });
      // Clicking the backdrop closes the dialog. The short guard stops the finger-lift
      // that ends a press-and-hold from closing the dialog it just opened.
      dialog.addEventListener('click', function (event) {
        if (event.target === dialog && performance.now() - openedAt > 450) closeCase();
      });
      $('[data-modal-close]', dialog).addEventListener('click', closeCase);
    } else {
      // Very old browsers: hide the details buttons rather than show something broken.
      $$('[data-case-open]', track).forEach(function (btn) { btn.hidden = true; });
    }

    track.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-case-open]');
      if (btn) openCase(btn.closest('[data-case]'), btn);
    });

    /* 8. Press-and-hold to open (touch and pen) ---------------------------- */
    var HOLD_MS = 650;
    var MOVE_TOLERANCE = 10;
    var hold = null;
    var suppressContextMenuUntil = 0;

    function cancelHold() {
      if (!hold) return;
      window.cancelAnimationFrame(hold.raf);
      hold.item.classList.remove('is-holding');
      hold.card.style.setProperty('--hold', '0');
      hold = null;
    }

    function holdStep(now) {
      if (!hold) return;
      var progress = clamp((now - hold.start) / HOLD_MS, 0, 1);
      hold.card.style.setProperty('--hold', progress.toFixed(3));
      if (progress >= 1) {
        var item = hold.item;
        cancelHold();
        suppressContextMenuUntil = performance.now() + 800;
        if (navigator.vibrate) {
          try { navigator.vibrate(18); } catch (e) { /* vibration not allowed: ignore */ }
        }
        openCase(item, $('[data-case-open]', item));
        return;
      }
      hold.raf = window.requestAnimationFrame(holdStep);
    }

    track.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'mouse' || !supportsDialog) return;
      if (event.target.closest('a, button')) return; // let real controls behave normally
      var item = event.target.closest('[data-case]');
      if (!item) return;
      cancelHold();
      var card = $('.case__card', item);
      var rect = card.getBoundingClientRect();
      card.style.setProperty('--hx', (event.clientX - rect.left) + 'px');
      card.style.setProperty('--hy', (event.clientY - rect.top) + 'px');
      hold = {
        item: item,
        card: card,
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        start: performance.now(),
        raf: 0
      };
      item.classList.add('is-holding');
      hold.raf = window.requestAnimationFrame(holdStep);
    });

    track.addEventListener('pointermove', function (event) {
      if (!hold || event.pointerId !== hold.id) return;
      if (Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > MOVE_TOLERANCE) cancelHold();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (type) {
      track.addEventListener(type, cancelHold);
    });
    track.addEventListener('contextmenu', function (event) {
      if (hold || performance.now() < suppressContextMenuUntil) event.preventDefault();
    });
    window.addEventListener('blur', cancelHold);
    doc.addEventListener('visibilitychange', cancelHold);
  })();

  /* 9. Copy email and footer year ------------------------------------------ */
  (function initCopy() {
    var canCopy = !!(navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext);
    $$('[data-copy]').forEach(function (btn) {
      if (!canCopy) return; // button stays hidden; the mailto link still works
      btn.hidden = false;
      var label = $('[data-copy-label]', btn);
      var resetTimer = 0;
      btn.addEventListener('click', function () {
        navigator.clipboard.writeText(btn.getAttribute('data-copy')).then(function () {
          btn.classList.add('is-done');
          if (label) label.textContent = 'Copied';
          announce('Email address copied to the clipboard.');
          window.clearTimeout(resetTimer);
          resetTimer = window.setTimeout(function () {
            btn.classList.remove('is-done');
            if (label) label.textContent = 'Copy';
          }, 2000);
        }, function () {
          announce('Copy failed. Select the email address and copy it manually.');
        });
      });
    });
  })();

  (function initYear() {
    var yearEl = $('[data-year]');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  })();
})();
