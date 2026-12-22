/* ==========================================================================
   태경 PD — AI 영상 · 릴스 포트폴리오
   Header · Mobile drawer · Reveal · Category filter · Theater modal · Copy email
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;

  /* ---------------------------------------------------------------
     1. Header scroll state
     --------------------------------------------------------------- */
  var header = doc.getElementById('siteHeader');
  if (header) {
    var syncHeader = function () {
      header.classList.toggle('is-scrolled', (window.scrollY || window.pageYOffset) > 8);
    };
    syncHeader();
    window.addEventListener('scroll', syncHeader, { passive: true });
  }

  /* ---------------------------------------------------------------
     2. Mobile drawer
     --------------------------------------------------------------- */
  var menuToggle = doc.querySelector('.menu-toggle');
  var drawer = doc.getElementById('mobileDrawer');

  function setDrawer(open) {
    if (!drawer || !menuToggle) return;
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    doc.body.classList.toggle('drawer-open', open);
    if (open) {
      var first = drawer.querySelector('a, button');
      if (first) first.focus({ preventScroll: true });
    } else if (menuToggle.offsetParent !== null) {
      menuToggle.focus({ preventScroll: true });
    }
  }

  if (drawer && menuToggle) {
    menuToggle.addEventListener('click', function () {
      setDrawer(!drawer.classList.contains('is-open'));
    });
    drawer.addEventListener('click', function (e) {
      if (e.target.closest('[data-drawer-close]')) setDrawer(false);
    });
    drawer.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        // close without stealing focus (navigation will follow)
        drawer.classList.remove('is-open');
        drawer.setAttribute('aria-hidden', 'true');
        menuToggle.setAttribute('aria-expanded', 'false');
        doc.body.classList.remove('drawer-open');
      });
    });
  }

  /* ---------------------------------------------------------------
     3. Reveal on scroll
     --------------------------------------------------------------- */
  var revealEls = Array.prototype.slice.call(doc.querySelectorAll('[data-reveal]'));
  if (revealEls.length) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('in-view');
            io.unobserve(en.target);
          }
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
      revealEls.forEach(function (el) { io.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add('in-view'); });
    }
  }

  /* ---------------------------------------------------------------
     4. Works: category filter + theater modal
     --------------------------------------------------------------- */
  var workCards = Array.prototype.slice.call(doc.querySelectorAll('[data-work]'));
  var filterBtns = Array.prototype.slice.call(doc.querySelectorAll('[data-filter]'));
  var resultEl = doc.getElementById('filterResult');

  // 예전 공유 링크·버튼 호환용 별칭 (?cat=mv / short / ad)
  var FILTER_ALIASES = { mv: 'mv-drama', short: '3d-short', ad: 'brand-ad' };

  function matchesFilter(card, f) {
    if (!f || f === 'all') return true;
    var cat = card.getAttribute('data-cat') || '';
    return cat.split(/\s+/).indexOf(f) !== -1;
  }

  // 필터 적용 뒤: 카드 수에 맞춰 유형 그룹·비율 섹션의 개수를 갱신하고
  // 남은 카드가 없는 그룹/섹션은 숨겨 빈칸이 생기지 않게 합니다.
  // 세로 9:16 처럼 유형을 한 그리드로 합친 묶음은 남은 카드 유형에 따라 제목·설명이 바뀝니다.
  function syncGroups() {
    doc.querySelectorAll('.ratio-section').forEach(function (section) {
      var ratioShown = 0;
      var groups = section.querySelectorAll('.type-group');
      groups.forEach(function (group) {
        var n = 0;
        var types = [];
        group.querySelectorAll('[data-work]').forEach(function (card) {
          if (!card.classList.contains('is-hidden')) {
            n += 1;
            var t = card.getAttribute('data-type');
            if (t && types.indexOf(t) === -1) types.push(t);
          }
        });
        group.hidden = n === 0;
        var tc = group.querySelector('[data-type-count]');
        if (tc) tc.textContent = n;
        var titleEl = group.querySelector('[data-group-title]');
        if (titleEl) {
          var key = types.length === 1 ? types[0] : 'all';
          var title = group.getAttribute('data-title-' + key) || group.getAttribute('data-title-all');
          var desc = group.getAttribute('data-desc-' + key) || group.getAttribute('data-desc-all');
          var descEl = group.querySelector('[data-group-desc]');
          if (title) titleEl.textContent = title;
          if (descEl && desc) descEl.textContent = desc;
        }
        ratioShown += n;
      });
      if (!groups.length) {
        section.querySelectorAll('[data-work]').forEach(function (card) {
          if (!card.classList.contains('is-hidden')) ratioShown += 1;
        });
      }
      section.hidden = ratioShown === 0;
      var rc = section.querySelector('[data-ratio-count]');
      if (rc) rc.textContent = ratioShown;
    });
  }

  function applyFilter(raw) {
    if (!filterBtns.length) return;
    var f = FILTER_ALIASES[raw] || raw;
    var valid = filterBtns.some(function (b) { return b.getAttribute('data-filter') === f; });
    if (!valid) f = 'all';
    var shown = 0;
    workCards.forEach(function (card) {
      var on = matchesFilter(card, f);
      card.classList.toggle('is-hidden', !on);
      if (on) {
        card.classList.add('in-view');
        shown += 1;
      }
    });
    filterBtns.forEach(function (b) {
      var key = b.getAttribute('data-filter');
      b.setAttribute('aria-pressed', key === f ? 'true' : 'false');
    });
    syncGroups();
    if (resultEl) {
      resultEl.innerHTML = '<strong>' + shown + '</strong>편 표시';
    }
  }

  if (filterBtns.length) {
    filterBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-filter');
        applyFilter(key);
        try {
          window.history.replaceState(null, '', window.location.pathname + (key === 'all' ? '' : '?cat=' + encodeURIComponent(key)));
        } catch (e) { /* file:// — ignore */ }
      });
    });
    var params = new URLSearchParams(window.location.search);
    applyFilter(params.get('cat') || 'all');
  }

  var theater = doc.getElementById('theater');
  var theaterVideo = doc.getElementById('theaterVideo');
  var activeCard = null;
  var lastFocus = null;

  function visibleCards() {
    return workCards.filter(function (c) { return !c.classList.contains('is-hidden'); });
  }

  function setTheaterText(id, text) {
    var el = doc.getElementById(id);
    if (el) el.textContent = text || '';
  }

  function updateTheaterNav(card) {
    var list = visibleCards();
    var idx = list.indexOf(card);
    setTheaterText('theaterIdx', list.length ? (idx + 1) + ' / ' + list.length : '');
    var prev = doc.getElementById('theaterPrev');
    var next = doc.getElementById('theaterNext');
    if (prev) prev.disabled = list.length < 2;
    if (next) next.disabled = list.length < 2;
  }

  function openTheater(card) {
    if (!theater || !card) return;
    var alreadyOpen = !theater.hidden;
    if (!alreadyOpen) {
      lastFocus = doc.activeElement;
    }
    activeCard = card;
    var d = card.dataset;

    theater.setAttribute('data-ratio', d.ratio || '16:9');
    theater.hidden = false;
    theater.classList.add('is-open');

    if (theaterVideo) {
      if (d.poster) theaterVideo.setAttribute('poster', d.poster);
      if (theaterVideo.getAttribute('src') !== d.video) {
        theaterVideo.setAttribute('src', d.video);
        theaterVideo.load();
      }
      var p = theaterVideo.play();
      if (p && p.catch) p.catch(function () { /* autoplay blocked → user presses play */ });
    }

    setTheaterText('theaterLabel', d.label);
    setTheaterText('theaterRatio', d.ratio);
    setTheaterText('theaterTitle', d.title);
    setTheaterText('theaterLine', d.line);
    setTheaterText('theaterDesc', d.desc && d.desc !== d.line ? d.desc : '');

    var tagsEl = doc.getElementById('theaterTags');
    if (tagsEl) {
      tagsEl.innerHTML = '';
      (d.tags || '').split('|').filter(Boolean).forEach(function (t) {
        var li = doc.createElement('li');
        li.className = 'chip';
        li.textContent = t;
        tagsEl.appendChild(li);
      });
    }

    updateTheaterNav(card);
    doc.body.classList.add('modal-open');

    var panel = theater.querySelector('.theater-panel');
    if (panel) panel.scrollTop = 0;
    var closeBtn = theater.querySelector('.theater-close');
    if (closeBtn) closeBtn.focus({ preventScroll: true });

    try {
      window.history.replaceState(null, '', '#work-' + d.id);
    } catch (e) { /* file:// or sandboxed context — ignore */ }
  }

  function closeTheater() {
    if (!theater || theater.hidden) return;
    theater.hidden = true;
    theater.classList.remove('is-open');
    doc.body.classList.remove('modal-open');
    if (theaterVideo) {
      theaterVideo.pause();
      theaterVideo.removeAttribute('src');
      theaterVideo.load();
    }
    if (window.location.hash.indexOf('#work-') === 0) {
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch (e) { /* ignore */ }
    }
    activeCard = null;
    if (lastFocus && typeof lastFocus.focus === 'function') {
      lastFocus.focus({ preventScroll: true });
    }
    lastFocus = null;
  }

  function stepTheater(dir) {
    if (!activeCard) return;
    var list = visibleCards();
    if (list.length < 2) return;
    var i = list.indexOf(activeCard);
    if (i === -1) return;
    var next = list[(i + dir + list.length) % list.length];
    openTheater(next);
  }

  if (theater) {
    theater.querySelectorAll('[data-theater-close]').forEach(function (el) {
      el.addEventListener('click', closeTheater);
    });
    var prevBtn = doc.getElementById('theaterPrev');
    var nextBtn = doc.getElementById('theaterNext');
    if (prevBtn) prevBtn.addEventListener('click', function () { stepTheater(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { stepTheater(1); });

    // Open from card (whole card is clickable; inner links are respected)
    workCards.forEach(function (card) {
      card.addEventListener('click', function (e) {
        if (e.target.closest('a')) return;
        openTheater(card);
      });
    });

    // Open from buttons elsewhere on the page (e.g. hero showreel)
    doc.querySelectorAll('[data-work-open]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-work-open');
        var card = workCards.filter(function (c) { return c.dataset.id === id; })[0];
        if (!card) return;
        if (card.classList.contains('is-hidden')) applyFilter('all');
        lastFocus = btn;
        openTheater(card);
      });
    });

    // Deep link: #work-for-you
    var openFromHash = function () {
      var m = /^#work-(.+)$/.exec(window.location.hash);
      if (!m) return;
      var id = m[1];
      workCards.forEach(function (c) {
        if (c.dataset.id === id) {
          if (c.classList.contains('is-hidden')) applyFilter('all');
          openTheater(c);
        }
      });
    };
    if (window.location.hash) openFromHash();
    window.addEventListener('hashchange', openFromHash);

    // Keyboard: Esc to close, arrows to browse, Tab trapped inside modal
    doc.addEventListener('keydown', function (e) {
      if (!theater.hidden) {
        if (e.key === 'Escape') { e.preventDefault(); closeTheater(); return; }
        if (e.key === 'ArrowRight') { e.preventDefault(); stepTheater(1); return; }
        if (e.key === 'ArrowLeft') { e.preventDefault(); stepTheater(-1); return; }
        if (e.key === 'Tab') {
          var focusables = Array.prototype.slice.call(
            theater.querySelectorAll('button:not([disabled]), [href], video[controls], [tabindex]:not([tabindex="-1"])')
          ).filter(function (el) { return el.offsetParent !== null || el === theaterVideo; });
          if (!focusables.length) return;
          var first = focusables[0];
          var last = focusables[focusables.length - 1];
          if (e.shiftKey && (doc.activeElement === first || !theater.contains(doc.activeElement))) {
            e.preventDefault(); last.focus();
          } else if (!e.shiftKey && doc.activeElement === last) {
            e.preventDefault(); first.focus();
          }
        }
        return;
      }
      if (e.key === 'Escape' && drawer && drawer.classList.contains('is-open')) {
        setDrawer(false);
      }
    });
  }

  /* ---------------------------------------------------------------
     5. Copy email address
     --------------------------------------------------------------- */
  function legacyCopy(text) {
    var ta = doc.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    doc.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
    doc.body.removeChild(ta);
    return ok;
  }

  doc.querySelectorAll('[data-copy]').forEach(function (btn) {
    var original = btn.textContent;
    var timer = null;
    var done = function () {
      var fb = doc.getElementById('copyFeedback');
      if (fb) {
        fb.textContent = '이메일 주소가 복사되었습니다 ✓';
        window.clearTimeout(fb._t);
        fb._t = window.setTimeout(function () { fb.textContent = ''; }, 3000);
      }
      btn.textContent = '복사됨 ✓';
      window.clearTimeout(timer);
      timer = window.setTimeout(function () { btn.textContent = original; }, 2200);
    };
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () {
          if (legacyCopy(text)) done();
        });
      } else if (legacyCopy(text)) {
        done();
      }
    });
  });

  /* ---------------------------------------------------------------
     6. FAQ accordion (one open at a time)
     --------------------------------------------------------------- */
  var faqItems = Array.prototype.slice.call(doc.querySelectorAll('.faq-item'));
  faqItems.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (!item.open) return;
      faqItems.forEach(function (other) {
        if (other !== item && other.open) other.open = false;
      });
    });
  });
})();
