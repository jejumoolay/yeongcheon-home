/* ==========================================================================
   영천 고향집 — 수묵화 가족 갤러리
   의존성 없는 정적 사이트 스크립트
   구성: 1) 데이터/렌더링  2) 라우팅  3) 배경음악  4) 라이트박스(확대/이동)
        5) 동영상 모달(MP4 / YouTube)  6) 초기화
   ========================================================================== */
(function () {
  'use strict';

  var MAX_SCALE = 4;
  var DEFAULT_MAX_DISPLAY = 30;
  var DEFAULT_BAND_URL = 'https://www.band.us/band/59761282/post';
  var DEFAULT_BAND_ALBUM_URL = 'https://www.band.us/band/59761282/album';
  var doc = document;

  function $(sel, root) { return (root || doc).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }
  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  function el(tag, className, text) {
    var node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  var state = {
    site: {},
    config: {
      bandUrl: DEFAULT_BAND_URL,
      bandAlbumUrl: DEFAULT_BAND_ALBUM_URL,
      maxDisplayCount: DEFAULT_MAX_DISPLAY
    },
    gallery: [],
    videos: [],
    posts: {},
    view: 'gallery',
    mode: 'flow',
    videoMode: 'flow',
    mediaLoaded: false,
    marqueeBuilt: false,
    videoMarqueeBuilt: false,
    reducedMotion: false,
    lb: {
      open: false, index: 0, scale: 1, tx: 0, ty: 0,
      lastFocus: null, drag: null, pinch: null, pointers: {},
      lastTap: 0, lastTapX: 0, lastTapY: 0
    },
    vm: { open: false, lastFocus: null }
  };

  /* ========================================================================
     1) 데이터 & 렌더링
     ======================================================================== */

  var LOAD_ERROR_TEXT = '사진첩 정보를 불러오지 못했습니다. 잠시 후 새로고침해 주세요. ' +
    '컴퓨터에서 파일을 직접 열었다면 간단한 웹 서버(예: python3 -m http.server)로 열어 주세요.';

  function photoAlt(item) {
    var title = item.title || '고향집 사진';
    return item.caption ? (title + ' — ' + item.caption) : title;
  }

  function postIdFromUrl(url) {
    var m = String(url || '').match(/\/post\/(\d+)/);
    return m ? m[1] : '';
  }

  function normalizeGallery(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(function (it) { return it && it.src; }).map(function (it, i) {
      var bandUrl = it.bandUrl ? String(it.bandUrl) : '';
      return {
        id: it.id ? String(it.id) : ('photo-' + (i + 1)),
        src: String(it.src),
        thumb: it.thumb ? String(it.thumb) : String(it.src),
        title: it.title ? String(it.title) : '',
        caption: it.caption ? String(it.caption) : '',
        date: it.date ? String(it.date) : '',
        bandUrl: bandUrl,
        postId: it.postId ? String(it.postId) : postIdFromUrl(bandUrl)
      };
    });
  }

  function normalizeVideos(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(function (it) { return it && (it.src || it.id); }).map(function (it, i) {
      var bandPostUrl = (it.bandPostUrl || it.bandUrl) ? String(it.bandPostUrl || it.bandUrl) : '';
      return {
        id: it.id ? String(it.id) : ('video-' + (i + 1)),
        type: it.type ? String(it.type).toLowerCase() : 'mp4',
        src: it.src ? String(it.src) : '',
        thumb: it.thumb ? String(it.thumb) : '',
        title: it.title ? String(it.title) : '',
        caption: it.caption ? String(it.caption) : '',
        duration: it.duration ? String(it.duration) : '',
        date: it.date ? String(it.date) : '',
        bandPostUrl: bandPostUrl,
        postId: it.postId ? String(it.postId) : postIdFromUrl(bandPostUrl)
      };
    });
  }

  function applySourceLink(anchor, url) {
    if (!anchor) return;
    if (url) {
      anchor.setAttribute('href', url);
      anchor.hidden = false;
    } else {
      anchor.removeAttribute('href');
      anchor.hidden = true;
    }
  }

  function parseMaxDisplayCount(value) {
    var n = parseInt(value, 10);
    if (!isFinite(n) || n < 1) return DEFAULT_MAX_DISPLAY;
    return n;
  }

  function dateTimestamp(item) {
    if (!item || !item.date) return null;
    var t = Date.parse(item.date);
    return isNaN(t) ? null : t;
  }

  /* date 기준 최신순 정렬. 날짜가 없는 항목은 뒤로 보내고, 같으면 원래 순서를 유지한다. */
  function sortByDateDesc(list) {
    if (!Array.isArray(list)) return [];
    return list.map(function (item, index) {
      return { item: item, index: index, time: dateTimestamp(item) };
    }).sort(function (a, b) {
      if (a.time === null && b.time === null) return a.index - b.index;
      if (a.time === null) return 1;
      if (b.time === null) return -1;
      if (a.time !== b.time) return b.time - a.time;
      return a.index - b.index;
    }).map(function (entry) { return entry.item; });
  }

  function readConfig(data) {
    var cfg = state.config;
    var bandUrl = (typeof data.bandUrl === 'string') ? data.bandUrl.trim() : '';
    var bandAlbumUrl = (typeof data.bandAlbumUrl === 'string') ? data.bandAlbumUrl.trim() : '';
    cfg.bandUrl = bandUrl || DEFAULT_BAND_URL;
    cfg.bandAlbumUrl = bandAlbumUrl || DEFAULT_BAND_ALBUM_URL;
    cfg.maxDisplayCount = parseMaxDisplayCount(data.maxDisplayCount);
  }

  function applyBandLinks() {
    var cfg = state.config;
    var links = [
      { selector: '#galleryBandLink', href: cfg.bandAlbumUrl || cfg.bandUrl },
      { selector: '#videosBandLink', href: cfg.bandUrl }
    ];
    links.forEach(function (entry) {
      var node = $(entry.selector);
      if (!node || !entry.href) return;
      node.setAttribute('href', entry.href);
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    });
  }

  function loadMedia() {
    var errBox = $('#loadError');
    if (!window.fetch) {
      showLoadError();
      return;
    }
    fetch('data/media.json', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        data = data || {};
        state.site = data.site || {};
        state.posts = (data.posts && typeof data.posts === 'object' && !Array.isArray(data.posts)) ? data.posts : {};
        readConfig(data);
        state.gallery = sortByDateDesc(normalizeGallery(data.gallery)).slice(0, state.config.maxDisplayCount);
        state.videos = sortByDateDesc(normalizeVideos(data.videos)).slice(0, state.config.maxDisplayCount);
        state.mediaLoaded = true;
        if (errBox) errBox.hidden = true;
        applySite();
        applyBandLinks();
        renderAll();
      })
      .catch(function (err) {
        if (window.console && console.error) console.error('[media]', err);
        showLoadError();
      });
  }

  function showLoadError() {
    var errBox = $('#loadError');
    if (errBox) {
      errBox.hidden = false;
      errBox.textContent = LOAD_ERROR_TEXT;
    }
    showEmpty('#galleryEmpty', '사진첩을 불러오지 못했습니다.');
    showEmpty('#videoEmpty', '동영상방을 불러오지 못했습니다.');
    var stage = $('#marqueeStage');
    if (stage) stage.hidden = true;
  }

  function showEmpty(selector, message) {
    var node = $(selector);
    if (!node) return;
    node.hidden = false;
    node.textContent = message;
  }

  function applySite() {
    var s = state.site || {};
    $$('[data-site]').forEach(function (node) {
      var key = node.getAttribute('data-site');
      if (typeof s[key] === 'string' && s[key].trim() !== '') {
        node.textContent = s[key];
      }
    });
    if (s.description) {
      var meta = $('meta[name="description"]');
      if (meta) meta.setAttribute('content', s.description);
    }
    var year = $('#footerYear');
    if (year) year.textContent = String(new Date().getFullYear());
    updateTitle();
  }

  function renderAll() {
    renderGallery();
    renderVideos();
    if (state.view === 'gallery' && state.mode === 'flow') {
      state.marqueeBuilt = false;
    }
    if (state.view === 'videos' && state.videoMode === 'flow') {
      state.videoMarqueeBuilt = false;
    }
    applyModeUI();
    applyVideoModeUI();
  }

  function createPhotoCard(item, index, opts) {
    opts = opts || {};
    var btn = el('button', 'photo-card');
    btn.type = 'button';
    btn.setAttribute('data-index', String(index));
    btn.setAttribute('aria-label', '사진 크게 보기: ' + (item.title || ('사진 ' + (index + 1))));
    if (opts.cloneMode) {
      btn.tabIndex = -1;
      btn.setAttribute('aria-hidden', 'true');
    }
    var img = el('img');
    img.src = opts.flowMode ? item.src : (item.thumb || item.src);
    img.alt = opts.cloneMode ? '' : photoAlt(item);
    img.loading = opts.eager ? 'eager' : 'lazy';
    img.decoding = 'async';
    img.draggable = false;
    btn.appendChild(img);
    if (item.title) btn.appendChild(el('span', 'photo-caption', item.title));
    return btn;
  }

  function renderGallery() {
    var grid = $('#galleryGrid');
    var stage = $('#marqueeStage');
    var empty = $('#galleryEmpty');
    if (!grid) return;
    grid.innerHTML = '';
    if (empty) empty.hidden = true;
    if (!state.gallery.length) {
      if (stage) stage.hidden = true;
      grid.hidden = true;
      showEmpty('#galleryEmpty', '아직 올라온 사진이 없습니다. data/media.json의 gallery에 사진을 추가해 주세요.');
      return;
    }
    state.gallery.forEach(function (item, i) {
      grid.appendChild(createPhotoCard(item, i, {}));
    });
    state.marqueeBuilt = false;
  }

  function buildMarquee() {
    var stage = $('#marqueeStage');
    if (!stage || !state.gallery.length) return;
    var row = $('.marquee-row', stage);
    if (!row) return;
    var track = $('.marquee-track', row);
    if (!track) return;
    var viewportW = window.innerWidth || 1200;
    track.innerHTML = '';
    row.hidden = false;
    var group = el('div', 'marquee-group');
    state.gallery.forEach(function (item, i) {
      group.appendChild(createPhotoCard(item, i, { eager: true, flowMode: true }));
    });
    track.appendChild(group);
    var gw = group.getBoundingClientRect().width;
    if (!gw || gw < 50) {
      state.marqueeBuilt = false;
      return;
    }
    var copies = Math.max(3, Math.ceil((viewportW * 2) / gw) + 1);
    for (var c = 1; c < copies; c++) {
      var clone = group.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      $$('button', clone).forEach(function (b) { b.tabIndex = -1; });
      track.appendChild(clone);
    }
    var speed = viewportW < 768 ? 44 : 58; /* px/sec */
    var duration = Math.max(24, gw / speed);
    track.style.setProperty('--shift', gw.toFixed(1) + 'px');
    track.style.setProperty('--marquee-duration', duration.toFixed(1) + 's');
    state.marqueeBuilt = true;
  }

  function videoPosterForFlow(video) {
    if (video && video.id && /^video-\d+$/.test(video.id)) {
      return 'assets/videos/poster-' + video.id.replace('video-', '') + '.jpg';
    }
    return video && video.thumb ? video.thumb : '';
  }

  function createVideoCard(video, i, opts) {
    opts = opts || {};
    var card = el('button', 'video-card');
    card.type = 'button';
    card.setAttribute('data-video-index', String(i));
    card.setAttribute('aria-label', '영상 재생: ' + (video.title || ('영상 ' + (i + 1))));

    var thumb = el('span', 'video-thumb');
    var imgSrc = opts.flowMode ? videoPosterForFlow(video) : video.thumb;
    if (imgSrc) {
      var img = el('img');
      img.src = imgSrc;
      img.alt = '';
      img.loading = opts.eager ? 'eager' : 'lazy';
      img.decoding = 'async';
      img.draggable = false;
      thumb.appendChild(img);
    }
    var badge = el('span', 'play-badge');
    badge.setAttribute('aria-hidden', 'true');
    badge.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.2v13.6L19 12z" fill="currentColor"/></svg>';
    thumb.appendChild(badge);
    if (video.duration) thumb.appendChild(el('span', 'video-duration', video.duration));
    card.appendChild(thumb);

    if (video.title) {
      var info = el('span', 'video-info');
      info.appendChild(el('span', 'video-title', video.title));
      card.appendChild(info);
    }
    return card;
  }

  function buildVideoMarquee() {
    var stage = $('#videoMarqueeStage');
    if (!stage || !state.videos.length) return;
    var row = $('.marquee-row', stage);
    if (!row) return;
    var track = $('.marquee-track', row);
    if (!track) return;
    var viewportW = window.innerWidth || 1200;
    track.innerHTML = '';
    row.hidden = false;
    var group = el('div', 'marquee-group');
    state.videos.forEach(function (video, i) {
      group.appendChild(createVideoCard(video, i, { eager: true, flowMode: true }));
    });
    track.appendChild(group);
    var gw = group.getBoundingClientRect().width;
    if (!gw || gw < 50) {
      state.videoMarqueeBuilt = false;
      return;
    }
    var copies = Math.max(3, Math.ceil((viewportW * 2) / gw) + 1);
    for (var c = 1; c < copies; c++) {
      var clone = group.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      $$('button', clone).forEach(function (b) { b.tabIndex = -1; });
      track.appendChild(clone);
    }
    var speed = viewportW < 768 ? 44 : 58; /* px/sec */
    var duration = Math.max(24, gw / speed);
    track.style.setProperty('--shift', gw.toFixed(1) + 'px');
    track.style.setProperty('--marquee-duration', duration.toFixed(1) + 's');
    state.videoMarqueeBuilt = true;
  }

  function applyVideoModeUI() {
    var stage = $('#videoMarqueeStage');
    var grid = $('#videoGrid');
    if (!stage || !grid) return;
    var isGrid = state.videoMode === 'grid';
    if (state.videos.length) {
      stage.hidden = isGrid;
      grid.hidden = !isGrid;
    }
    $$('.video-mode-btn').forEach(function (btn) {
      var active = btn.getAttribute('data-video-mode') === state.videoMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (!isGrid && state.view === 'videos' && state.videos.length) {
      if (!state.videoMarqueeBuilt) requestAnimationFrame(buildVideoMarquee);
    }
  }

  function setVideoMode(mode) {
    state.videoMode = (mode === 'grid') ? 'grid' : 'flow';
    if (state.view === 'videos') applyVideoModeUI();
  }

  function applyModeUI() {
    var stage = $('#marqueeStage');
    var grid = $('#galleryGrid');
    if (!stage || !grid) return;
    var isGrid = state.mode === 'grid';
    if (state.gallery.length) {
      stage.hidden = isGrid;
      grid.hidden = !isGrid;
    }
    $$('.mode-btn:not(.video-mode-btn)').forEach(function (btn) {
      var active = btn.getAttribute('data-mode') === state.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (!isGrid && state.view === 'gallery' && state.gallery.length) {
      if (!state.marqueeBuilt) requestAnimationFrame(buildMarquee);
    }
  }

  function setMode(mode) {
    state.mode = (mode === 'grid') ? 'grid' : 'flow';
    if (state.view === 'gallery') applyModeUI();
  }

  function renderVideos() {
    var grid = $('#videoGrid');
    var stage = $('#videoMarqueeStage');
    var empty = $('#videoEmpty');
    if (!grid) return;
    grid.innerHTML = '';
    if (empty) empty.hidden = true;
    if (!state.videos.length) {
      if (stage) stage.hidden = true;
      grid.hidden = true;
      showEmpty('#videoEmpty', '아직 올라온 영상이 없습니다. data/media.json의 videos에 영상을 추가해 주세요.');
      return;
    }
    state.videos.forEach(function (video, i) {
      grid.appendChild(createVideoCard(video, i, {}));
    });
    state.videoMarqueeBuilt = false;
  }

  /* ========================================================================
     2) 해시 라우팅 (사진첩=첫 화면 / 동영상방)
     ======================================================================== */

  var VIEWS = ['gallery', 'videos'];

  function routeFromHash(initial) {
    var raw = (location.hash || '').replace(/^#\/?/, '').toLowerCase();
    var view = VIEWS.indexOf(raw) !== -1 ? raw : 'gallery';
    showView(view, { scroll: !initial });
  }

  function showView(view, opts) {
    opts = opts || {};
    if (VIEWS.indexOf(view) === -1) view = 'gallery';
    var changed = state.view !== view;
    state.view = view;

    $$('.view').forEach(function (sec) {
      sec.hidden = sec.getAttribute('data-view') !== view;
    });
    $$('.nav-link').forEach(function (link) {
      var active = link.getAttribute('data-view') === view;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    updateTitle();

    if (view === 'gallery' && state.mediaLoaded) {
      state.marqueeBuilt = false;
      applyModeUI();
    }
    if (view === 'videos' && state.mediaLoaded) {
      state.videoMarqueeBuilt = false;
      applyVideoModeUI();
    }

    if (changed && opts.scroll !== false) {
      window.scrollTo(0, 0);
      var activeView = $('.view[data-view="' + view + '"]');
      if (activeView) {
        activeView.classList.remove('view-enter');
        void activeView.offsetWidth;
        activeView.classList.add('view-enter');
      }
    }
  }

  function updateTitle() {
    var base = (state.site && state.site.title) || '영천 고향집';
    doc.title = state.view === 'videos' ? ('동영상방 · ' + base) : base;
  }

  /* ========================================================================
     3) 배경음악 (기본 10%, 무한 반복, 첫 클릭/터치 시 자연스러운 재생)
     ======================================================================== */

  var audioEl = $('#bgm');
  var music = {
    playing: false,
    targetVolume: 0.10,
    ducked: false,
    pendingAutoplay: true,
    failed: false,
    fadeId: 0,
    gestureArmed: false
  };
  var GESTURE_EVENTS = ['pointerdown', 'touchstart', 'touchend', 'pointerup', 'keydown', 'click'];

  function effectiveVolume() {
    return clamp(music.ducked ? music.targetVolume * 0.15 : music.targetVolume, 0, 1);
  }

  function updateMusicUI() {
    var btn = $('#musicToggle');
    var pct = Math.round(music.targetVolume * 100);

    if (btn) {
      btn.classList.toggle('is-playing', music.playing);
      btn.setAttribute('aria-pressed', music.playing ? 'true' : 'false');
      var btnLabel = music.failed ? '배경음악을 불러올 수 없습니다' : (music.playing ? '배경음악 끄기' : '배경음악 켜기');
      btn.setAttribute('aria-label', btnLabel);
      btn.title = btnLabel;
      btn.disabled = music.failed;
    }
    var slider = $('#volumeSlider');
    if (slider) {
      slider.disabled = music.failed;
      slider.value = String(pct);
      slider.style.setProperty('--vol', pct + '%');
      slider.setAttribute('aria-valuetext', pct + '%');
    }
  }

  function stopFade() {
    if (music.fadeId) {
      cancelAnimationFrame(music.fadeId);
      music.fadeId = 0;
    }
  }

  function fadeVolume(to, ms) {
    stopFade();
    if (!audioEl) return;
    var from = audioEl.volume;
    var t0 = performance.now();
    function step(now) {
      var p = Math.min(1, (now - t0) / ms);
      try { audioEl.volume = clamp(from + (to - from) * p, 0, 1); } catch (err) {}
      if (p < 1) music.fadeId = requestAnimationFrame(step);
      else music.fadeId = 0;
    }
    music.fadeId = requestAnimationFrame(step);
  }

  function onFirstGesture(e) {
    if (e && e.target && e.target.closest && e.target.closest('.music-control')) return;
    if (!music.pendingAutoplay || music.playing || music.failed) {
      disarmGesture();
      return;
    }
    startMusic(true);
  }

  function armGesture() {
    if (music.gestureArmed) return;
    music.gestureArmed = true;
    GESTURE_EVENTS.forEach(function (ev) {
      doc.addEventListener(ev, onFirstGesture, { capture: true, passive: true });
    });
  }

  function disarmGesture() {
    if (!music.gestureArmed) return;
    music.gestureArmed = false;
    GESTURE_EVENTS.forEach(function (ev) {
      doc.removeEventListener(ev, onFirstGesture, { capture: true });
    });
  }

  function startMusic(fromGesture) {
    if (!audioEl || music.failed) return;
    if (!fromGesture) music.pendingAutoplay = false;
    stopFade();
    var target = effectiveVolume();
    try { audioEl.volume = 0; } catch (err) {}
    var promise = null;
    try { promise = audioEl.play(); } catch (err) { promise = null; }

    if (promise && typeof promise.then === 'function') {
      promise.then(function () {
        music.playing = true;
        music.pendingAutoplay = false;
        disarmGesture();
        fadeVolume(effectiveVolume(), 1000);
        updateMusicUI();
      }).catch(function () {
        music.playing = false;
        try { audioEl.volume = target; } catch (err) {}
        updateMusicUI();
        if (music.pendingAutoplay) armGesture();
      });
    } else {
      music.playing = !audioEl.paused;
      music.pendingAutoplay = false;
      try { audioEl.volume = target; } catch (err) {}
      updateMusicUI();
    }
  }

  function pauseMusic() {
    if (!audioEl) return;
    stopFade();
    audioEl.pause();
    music.playing = false;
    music.pendingAutoplay = false;
    disarmGesture();
    updateMusicUI();
  }

  function toggleMusic() {
    if (music.failed) return;
    if (music.playing || (audioEl && !audioEl.paused)) pauseMusic();
    else startMusic(false);
  }

  function duckMusic(on) {
    music.ducked = !!on;
    if (music.playing) fadeVolume(effectiveVolume(), 280);
    else if (audioEl) { try { audioEl.volume = effectiveVolume(); } catch (err) {} }
  }

  function onAudioError() {
    music.failed = true;
    music.playing = false;
    music.pendingAutoplay = false;
    disarmGesture();
    updateMusicUI();
  }

  function initMusic() {
    if (!audioEl) return;
    audioEl.loop = true;
    audioEl.preload = 'auto';
    music.targetVolume = 0.10;
    try { audioEl.volume = music.targetVolume; } catch (err) {}
    updateMusicUI();

    audioEl.addEventListener('error', onAudioError);
    audioEl.addEventListener('play', function () { music.playing = true; updateMusicUI(); });
    audioEl.addEventListener('pause', function () { music.playing = false; updateMusicUI(); });
    if (audioEl.error) onAudioError();

    var toggle = $('#musicToggle');
    if (toggle) toggle.addEventListener('click', toggleMusic);

    var slider = $('#volumeSlider');
    if (slider) {
      slider.addEventListener('input', function (e) {
        var v = parseInt(e.target.value, 10) / 100;
        if (!isFinite(v)) return;
        music.targetVolume = clamp(v, 0, 1);
        stopFade();
        if (audioEl) { try { audioEl.volume = effectiveVolume(); } catch (err) {} }
        updateMusicUI();
      });
    }

    /* 페이지 진입 시 자동재생을 먼저 시도하고, 막히면 첫 클릭/터치/키 입력에서 시작 */
    startMusic(true);
  }

  /* ========================================================================
     4) 사진 크게 보기 (라이트박스 + 확대/축소 + 이동 + 스와이프)
     ======================================================================== */

  var lbEls = {
    root: $('#lightbox'),
    stage: $('#lbStage'),
    zoom: $('#lbZoom'),
    img: $('#lbImage'),
    title: $('#lbTitle'),
    caption: $('#lbCaption'),
    counter: $('#lbCounter'),
    source: $('#lbSource'),
    postPanel: $('#lbPostPanel'),
    zoomLabel: $('#lbZoomLabel'),
    zoomIn: $('#lbZoomIn'),
    zoomOut: $('#lbZoomOut'),
    zoomReset: $('#lbZoomReset'),
    close: $('#lbClose'),
    prev: $('#lbPrev'),
    next: $('#lbNext')
  };

  /* ========================================================================
     밴드 원글 본문·댓글 패널 (사진 라이트박스 / 동영상 모달 공용)
     모든 텍스트는 textContent 로만 넣는다 (innerHTML 사용 금지).
     ======================================================================== */

  function safeHttpUrl(url) {
    var s = String(url || '').trim();
    return /^https?:\/\//i.test(s) ? s : '';
  }

  function clearChildren(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function postDateText(post) {
    return String(post.datetimeText || post.datetime || post.date || '');
  }

  function commentDateText(comment) {
    return String(comment.dateText || comment.date || '');
  }

  function postForItem(item) {
    if (!item) return null;
    var posts = state.posts || {};
    var pid = item.postId || postIdFromUrl(item.bandUrl || item.bandPostUrl || '');
    if (!pid) return null;
    var post = posts[pid];
    return (post && typeof post === 'object') ? post : null;
  }

  function buildPostPanel(container, post, bandUrl) {
    clearChildren(container);

    var head = el('div', 'pp-head');
    if (post.author) head.appendChild(el('strong', 'pp-author', String(post.author)));
    var dt = postDateText(post);
    if (dt) {
      if (post.author) {
        var dot = el('span', 'pp-dot', '·');
        dot.setAttribute('aria-hidden', 'true');
        head.appendChild(dot);
      }
      var time = el('time', 'pp-date', dt);
      if (post.datetime) time.setAttribute('datetime', String(post.datetime));
      head.appendChild(time);
    }
    if (head.childNodes.length) container.appendChild(head);

    var text = (post.text === undefined || post.text === null) ? '' : String(post.text);
    if (text.trim() !== '') container.appendChild(el('p', 'pp-text', text));

    var comments = Array.isArray(post.comments) ? post.comments : [];
    var cWrap = el('div', 'pp-comments');
    var cTitle = el('h3', 'pp-comments-title');
    cTitle.appendChild(doc.createTextNode('댓글 '));
    cTitle.appendChild(el('span', 'pp-count', String(comments.length)));
    cWrap.appendChild(cTitle);

    if (!comments.length) {
      cWrap.appendChild(el('p', 'pp-empty', '아직 댓글이 없습니다.'));
    } else {
      var ul = el('ul', 'pp-comment-list');
      comments.forEach(function (c) {
        c = (c && typeof c === 'object') ? c : {};
        var li = el('li', 'pp-comment' + (c.replyTo ? ' is-reply' : ''));
        var cHead = el('div', 'pp-comment-head');
        if (c.author) cHead.appendChild(el('strong', 'pp-c-author', String(c.author)));
        var cd = commentDateText(c);
        if (cd) {
          var cTime = el('time', 'pp-c-date', cd);
          if (c.date) cTime.setAttribute('datetime', String(c.date));
          cHead.appendChild(cTime);
        }
        if (cHead.childNodes.length) li.appendChild(cHead);
        if (c.replyTo) li.appendChild(el('span', 'pp-reply-to', '↳ ' + String(c.replyTo) + '님께 답글'));
        var ct = (c.text === undefined || c.text === null) ? '' : String(c.text);
        if (ct !== '') li.appendChild(el('p', 'pp-c-text', ct));
        ul.appendChild(li);
      });
      cWrap.appendChild(ul);
    }
    container.appendChild(cWrap);

    var href = safeHttpUrl(bandUrl || post.bandUrl);
    if (href) {
      var foot = el('div', 'pp-foot');
      var link = el('a', 'pp-source');
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.appendChild(doc.createTextNode('밴드에서 보기 '));
      var arrow = el('span', 'pp-source-arrow', '→');
      arrow.setAttribute('aria-hidden', 'true');
      link.appendChild(arrow);
      foot.appendChild(link);
      container.appendChild(foot);
    }
    container.hidden = false;
  }

  function renderPostPanel(container, item) {
    if (!container) return;
    var post = postForItem(item);
    if (!post) {
      clearChildren(container);
      container.hidden = true;
      return;
    }
    var bandUrl = (item && (item.bandUrl || item.bandPostUrl)) || '';
    buildPostPanel(container, post, bandUrl);
  }

  function openLightbox(index) {
    if (!state.gallery.length || !lbEls.root) return;
    if (!state.gallery[index]) index = 0;
    var lb = state.lb;
    lb.open = true;
    lb.lastFocus = doc.activeElement;
    lbEls.root.hidden = false;
    doc.body.classList.add('no-scroll');
    var stage = $('#marqueeStage');
    if (stage) stage.classList.add('is-paused');
    showLightboxImage(index);
    try { lbEls.close.focus({ preventScroll: true }); } catch (err) { lbEls.close.focus(); }
  }

  function closeLightbox() {
    var lb = state.lb;
    if (!lb.open) return;
    lb.open = false;
    lb.pointers = {};
    lb.drag = null;
    lb.pinch = null;
    lbEls.root.hidden = true;
    doc.body.classList.remove('no-scroll');
    var stage = $('#marqueeStage');
    if (stage) stage.classList.remove('is-paused');
    if (lb.lastFocus && typeof lb.lastFocus.focus === 'function') {
      try { lb.lastFocus.focus({ preventScroll: true }); } catch (err) { lb.lastFocus.focus(); }
    }
  }

  function showLightboxImage(index) {
    var lb = state.lb;
    var n = state.gallery.length;
    if (!n) return;
    index = ((index % n) + n) % n;
    lb.index = index;
    var item = state.gallery[index];

    resetZoom();
    lbEls.title.textContent = item.title || '';
    lbEls.caption.textContent = item.caption || '';
    lbEls.caption.hidden = !item.caption;
    lbEls.counter.textContent = (index + 1) + ' / ' + n;
    applySourceLink(lbEls.source, item.bandUrl);
    renderPostPanel(lbEls.postPanel, item);
    lbEls.img.alt = photoAlt(item);
    lbEls.stage.classList.add('is-loading');
    lbEls.img.style.opacity = '0';

    /* 이웃 사진 미리 불러오기 */
    [1, -1].forEach(function (offset) {
      var neighbor = state.gallery[((index + offset) % n + n) % n];
      if (neighbor && neighbor.src !== item.src) {
        var pre = new Image();
        pre.src = neighbor.src;
      }
    });

    if (lbEls.img.getAttribute('data-src') === item.src && lbEls.img.complete && lbEls.img.naturalWidth > 0) {
      lbEls.stage.classList.remove('is-loading');
      lbEls.img.style.opacity = '1';
      return;
    }
    lbEls.img.setAttribute('data-src', item.src);
    lbEls.img.src = item.src;
  }

  function prevImage() {
    if (!state.lb.open) return;
    showLightboxImage(state.lb.index - 1);
  }

  function nextImage() {
    if (!state.lb.open) return;
    showLightboxImage(state.lb.index + 1);
  }

  function applyZoom() {
    var lb = state.lb;
    if (!lbEls.zoom) return;
    lbEls.zoom.style.transform = 'translate3d(' + lb.tx.toFixed(2) + 'px, ' + lb.ty.toFixed(2) + 'px, 0) scale(' + lb.scale.toFixed(4) + ')';
    lbEls.zoomLabel.textContent = Math.round(lb.scale * 100) + '%';
    lbEls.zoomOut.disabled = lb.scale <= 1.001;
    lbEls.zoomIn.disabled = lb.scale >= MAX_SCALE - 0.001;
    var grabbing = !!(lb.drag && lb.drag.active && lb.scale > 1);
    lbEls.stage.style.cursor = lb.scale > 1 ? (grabbing ? 'grabbing' : 'grab') : 'zoom-in';
  }

  function resetZoom() {
    var lb = state.lb;
    lb.scale = 1;
    lb.tx = 0;
    lb.ty = 0;
    applyZoom();
  }

  function clampPan() {
    var lb = state.lb;
    if (lb.scale <= 1) {
      lb.tx = 0;
      lb.ty = 0;
      return;
    }
    var availW = lbEls.zoom.clientWidth;
    var availH = lbEls.zoom.clientHeight;
    var imgW = lbEls.img.offsetWidth * lb.scale;
    var imgH = lbEls.img.offsetHeight * lb.scale;
    var maxX = Math.max(0, (imgW - availW) / 2);
    var maxY = Math.max(0, (imgH - availH) / 2);
    lb.tx = clamp(lb.tx, -maxX, maxX);
    lb.ty = clamp(lb.ty, -maxY, maxY);
  }

  /* ax, ay: 확대 중심점(스테이지 중심 기준 픽셀 오프셋) */
  function zoomTo(nextScale, ax, ay) {
    var lb = state.lb;
    ax = ax || 0;
    ay = ay || 0;
    nextScale = clamp(nextScale, 1, MAX_SCALE);
    var ratio = nextScale / lb.scale;
    if (nextScale <= 1) {
      lb.tx = 0;
      lb.ty = 0;
    } else {
      lb.tx = ax - (ax - lb.tx) * ratio;
      lb.ty = ay - (ay - lb.ty) * ratio;
    }
    lb.scale = nextScale;
    clampPan();
    applyZoom();
  }

  function zoomStep(factor) {
    zoomTo(state.lb.scale * factor, 0, 0);
  }

  function pointerList(lb) {
    return Object.keys(lb.pointers).map(function (id) { return lb.pointers[id]; });
  }

  function onStagePointerDown(e) {
    var lb = state.lb;
    if (!lb.open) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.preventDefault) e.preventDefault();
    try { lbEls.stage.setPointerCapture(e.pointerId); } catch (err) {}
    lb.pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(lb.pointers);
    if (ids.length === 1) {
      lb.drag = {
        active: true,
        moved: false,
        onImage: e.target === lbEls.img,
        startX: e.clientX,
        startY: e.clientY,
        startTx: lb.tx,
        startTy: lb.ty,
        startTime: performance.now()
      };
      applyZoom();
    } else if (ids.length >= 2) {
      if (lb.drag) lb.drag.active = false;
      var pts = pointerList(lb).slice(0, 2);
      lb.pinch = {
        dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1,
        scale: lb.scale,
        tx: lb.tx,
        ty: lb.ty,
        mx: (pts[0].x + pts[1].x) / 2,
        my: (pts[0].y + pts[1].y) / 2
      };
    }
  }

  function onStagePointerMove(e) {
    var lb = state.lb;
    if (!lb.open || !lb.pointers[e.pointerId]) return;
    lb.pointers[e.pointerId].x = e.clientX;
    lb.pointers[e.pointerId].y = e.clientY;
    var ids = Object.keys(lb.pointers);

    /* 두 손가락 핀치 확대 */
    if (ids.length >= 2 && lb.pinch) {
      var pts = pointerList(lb).slice(0, 2);
      var dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
      var rect = lbEls.stage.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var mx = (pts[0].x + pts[1].x) / 2;
      var my = (pts[0].y + pts[1].y) / 2;
      var nextScale = clamp(lb.pinch.scale * (dist / lb.pinch.dist), 1, MAX_SCALE);
      var ratio = nextScale / lb.pinch.scale;
      var ax0 = lb.pinch.mx - cx;
      var ay0 = lb.pinch.my - cy;
      var ax1 = mx - cx;
      var ay1 = my - cy;
      lb.scale = nextScale;
      lb.tx = ax1 - (ax0 - lb.pinch.tx) * ratio;
      lb.ty = ay1 - (ay0 - lb.pinch.ty) * ratio;
      if (lb.scale <= 1) { lb.tx = 0; lb.ty = 0; } else clampPan();
      if (lb.drag) lb.drag.moved = true;
      applyZoom();
      return;
    }

    var drag = lb.drag;
    if (!drag || !drag.active) return;
    var dx = e.clientX - drag.startX;
    var dy = e.clientY - drag.startY;
    if (Math.hypot(dx, dy) > 6) drag.moved = true;
    if (lb.scale > 1) {
      lb.tx = drag.startTx + dx;
      lb.ty = drag.startTy + dy;
      clampPan();
      applyZoom();
    }
  }

  function onStagePointerEnd(e) {
    var lb = state.lb;
    if (!lb.pointers[e.pointerId]) return;
    delete lb.pointers[e.pointerId];
    var ids = Object.keys(lb.pointers);
    if (ids.length < 2) lb.pinch = null;
    try { lbEls.stage.releasePointerCapture(e.pointerId); } catch (err) {}

    var drag = lb.drag;
    if (ids.length !== 0 || !drag) return;
    lb.drag = null;
    if (!lb.open) return;

    var dx = e.clientX - drag.startX;
    var dy = e.clientY - drag.startY;
    var elapsed = performance.now() - drag.startTime;
    applyZoom();

    if (drag.moved) {
      /* 확대 전(100%) 상태에서 좌우로 빠르게 쓸면 이전/다음 사진 */
      if (lb.scale === 1 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3 && elapsed < 800) {
        if (dx < 0) nextImage();
        else prevImage();
      }
      return;
    }

    /* 사진 바깥 배경을 누르면 닫기 */
    if (!drag.onImage) {
      closeLightbox();
      return;
    }

    /* 두 번 탭 / 두 번 클릭 → 확대·원래 크기 토글 */
    var now = performance.now();
    if (now - lb.lastTap < 320 && Math.hypot(e.clientX - lb.lastTapX, e.clientY - lb.lastTapY) < 32) {
      var rect = lbEls.stage.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      if (lb.scale > 1.01) zoomTo(1, 0, 0);
      else zoomTo(2.4, e.clientX - cx, e.clientY - cy);
      lb.lastTap = 0;
    } else {
      lb.lastTap = now;
      lb.lastTapX = e.clientX;
      lb.lastTapY = e.clientY;
    }
  }

  function initLightbox() {
    if (!lbEls.root) return;

    lbEls.img.addEventListener('load', function () {
      lbEls.stage.classList.remove('is-loading');
      lbEls.img.style.opacity = '1';
      resetZoom();
    });
    lbEls.img.addEventListener('error', function () {
      lbEls.stage.classList.remove('is-loading');
      lbEls.img.style.opacity = '0.25';
    });

    lbEls.close.addEventListener('click', closeLightbox);
    lbEls.prev.addEventListener('click', prevImage);
    lbEls.next.addEventListener('click', nextImage);
    lbEls.zoomIn.addEventListener('click', function () { zoomStep(1.35); });
    lbEls.zoomOut.addEventListener('click', function () { zoomStep(1 / 1.35); });
    lbEls.zoomReset.addEventListener('click', resetZoom);

    $$('[data-close]', lbEls.root).forEach(function (node) {
      node.addEventListener('click', closeLightbox);
    });

    lbEls.stage.addEventListener('wheel', function (e) {
      if (!state.lb.open) return;
      e.preventDefault();
      var rect = lbEls.stage.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var factor = Math.exp(-e.deltaY * 0.0016);
      zoomTo(state.lb.scale * clamp(factor, 0.75, 1.33), e.clientX - cx, e.clientY - cy);
    }, { passive: false });

    lbEls.stage.addEventListener('pointerdown', onStagePointerDown);
    lbEls.stage.addEventListener('pointermove', onStagePointerMove);
    lbEls.stage.addEventListener('pointerup', onStagePointerEnd);
    lbEls.stage.addEventListener('pointercancel', onStagePointerEnd);

    /* 사진 카드 클릭은 이벤트 위임으로 처리(복제된 마퀴 카드 포함) */
    doc.addEventListener('click', function (e) {
      if (state.lb.open) return;
      var card = e.target && e.target.closest ? e.target.closest('.photo-card[data-index]') : null;
      if (!card) return;
      var idx = parseInt(card.getAttribute('data-index'), 10);
      if (!isNaN(idx) && state.gallery[idx]) openLightbox(idx);
    });
  }

  /* ========================================================================
     5) 동영상 모달 (MP4 파일 / YouTube embed 모두 지원)
     ======================================================================== */

  function toYoutubeEmbed(src) {
    if (!src) return '';
    var s = String(src).trim();
    if (/^[\w-]{11}$/.test(s)) {
      return 'https://www.youtube-nocookie.com/embed/' + s + '?autoplay=1&rel=0';
    }
    var url;
    try { url = new URL(s, location.href); } catch (err) { return ''; }
    var host = url.hostname.replace(/^www\./, '').replace(/^m\./, '');
    var id = '';
    if (host === 'youtu.be') {
      id = url.pathname.slice(1).split('/')[0];
    } else if (host.indexOf('youtube') !== -1 || host.indexOf('youtube-nocookie.com') !== -1) {
      id = url.searchParams.get('v') || '';
      if (!id) {
        var m = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/);
        if (m) id = m[1];
      }
    }
    if (!/^[\w-]{11}$/.test(id)) return '';
    var embed = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&modestbranding=1';
    var t = url.searchParams.get('t') || url.searchParams.get('start');
    if (t && /^\d+$/.test(t)) embed += '&start=' + t;
    return embed;
  }

  function buildVideoElement(video) {
    var type = (video.type || 'mp4').toLowerCase();
    if (type === 'youtube') {
      var embedSrc = toYoutubeEmbed(video.src);
      if (!embedSrc) return null;
      var iframe = el('iframe');
      iframe.src = embedSrc;
      iframe.title = video.title || '영상';
      iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
      iframe.setAttribute('allowfullscreen', '');
      iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      iframe.loading = 'eager';
      return iframe;
    }
    if (type === 'mp4' || type === 'video' || type === 'file') {
      if (!video.src) return null;
      var v = el('video');
      v.src = video.src;
      v.controls = true;
      v.autoplay = true;
      v.playsInline = true;
      v.preload = 'metadata';
      v.setAttribute('playsinline', '');
      v.setAttribute('controlslist', 'nodownload');
      if (video.thumb) v.poster = video.thumb;
      return v;
    }
    return null;
  }

  function openVideo(video) {
    var modal = $('#videoModal');
    var player = $('#vmPlayer');
    if (!modal || !player || !video) return;
    state.vm.open = true;
    state.vm.lastFocus = doc.activeElement;
    var titleEl = $('#vmTitle');
    var capEl = $('#vmCaption');
    if (titleEl) titleEl.textContent = video.title || '고향집 영상';
    if (capEl) {
      capEl.textContent = video.caption || '';
      capEl.hidden = !video.caption;
    }
    applySourceLink($('#vmSource'), video.bandPostUrl);
    renderPostPanel($('#vmPostPanel'), video);
    player.innerHTML = '';
    var node = buildVideoElement(video);
    if (node) player.appendChild(node);
    else player.appendChild(el('p', 'vm-error', '영상을 불러올 수 없습니다. data/media.json의 src 주소를 확인해 주세요.'));

    modal.hidden = false;
    doc.body.classList.add('no-scroll');
    duckMusic(true);
    var closeBtn = $('#vmClose');
    if (closeBtn) {
      try { closeBtn.focus({ preventScroll: true }); } catch (err) { closeBtn.focus(); }
    }
  }

  function closeVideo() {
    if (!state.vm.open) return;
    state.vm.open = false;
    var modal = $('#videoModal');
    var player = $('#vmPlayer');
    if (player) player.innerHTML = ''; /* 재생 중지 */
    var vmPanel = $('#vmPostPanel');
    if (vmPanel) { clearChildren(vmPanel); vmPanel.hidden = true; }
    if (modal) modal.hidden = true;
    doc.body.classList.remove('no-scroll');
    duckMusic(false);
    var last = state.vm.lastFocus;
    if (last && typeof last.focus === 'function') {
      try { last.focus({ preventScroll: true }); } catch (err) { last.focus(); }
    }
  }

  function initVideoModal() {
    var modal = $('#videoModal');
    if (!modal) return;
    var closeBtn = $('#vmClose');
    if (closeBtn) closeBtn.addEventListener('click', closeVideo);
    $$('[data-close]', modal).forEach(function (node) {
      node.addEventListener('click', closeVideo);
    });
  }

  /* ========================================================================
     포커스 가둠 / 키보드
     ======================================================================== */

  function trapFocus(e, container) {
    var focusables = $$('a[href], button:not([disabled]), iframe, video[controls], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])', container)
      .filter(function (node) { return !node.hidden && (node.getClientRects().length > 0 || node === doc.activeElement); });
    if (!focusables.length) return;
    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    if (e.shiftKey && doc.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && doc.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function onKeyDown(e) {
    if (state.lb.open) {
      if (e.key === 'Escape') { e.preventDefault(); closeLightbox(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prevImage(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); nextImage(); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomStep(1.3); }
      else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomStep(1 / 1.3); }
      else if (e.key === '0') { e.preventDefault(); resetZoom(); }
      else if (e.key === 'Tab') trapFocus(e, lbEls.root);
      return;
    }
    if (state.vm.open) {
      if (e.key === 'Escape') { e.preventDefault(); closeVideo(); }
      else if (e.key === 'Tab') trapFocus(e, $('#videoModal'));
    }
  }

  /* ========================================================================
     6) 초기화
     ======================================================================== */

  function onResize() {
    if (!state.mediaLoaded) return;
    clearTimeout(onResize.timer);
    onResize.timer = setTimeout(function () {
      if (state.view === 'gallery' && state.mode === 'flow' && state.gallery.length) {
        buildMarquee();
      } else if (state.view === 'videos' && state.videoMode === 'flow' && state.videos.length) {
        buildVideoMarquee();
      }
    }, 180);
  }

  function init() {
    state.reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (state.reducedMotion) {
      state.mode = 'grid';
      state.videoMode = 'grid';
    }

    /* 마퀴 터치 일시정지: 손을 대는 동안 멈추고, 뗀 뒤 잠시 후 다시 흐름 */
    ['#marqueeStage', '#videoMarqueeStage'].forEach(function (sel) {
      var st = $(sel);
      if (!st) return;
      var resumeTimer = 0;
      st.addEventListener('touchstart', function () {
        clearTimeout(resumeTimer);
        st.classList.add('is-touching');
      }, { passive: true });
      var resume = function () {
        clearTimeout(resumeTimer);
        resumeTimer = setTimeout(function () { st.classList.remove('is-touching'); }, 2200);
      };
      st.addEventListener('touchend', resume, { passive: true });
      st.addEventListener('touchcancel', resume, { passive: true });
    });

    /* 동영상 카드 클릭 위임 (마퀴 복제본 포함) */
    var viewVideos = $('#view-videos');
    if (viewVideos) {
      viewVideos.addEventListener('click', function (e) {
        var card = e.target && e.target.closest ? e.target.closest('.video-card[data-video-index]') : null;
        if (!card) return;
        var idx = parseInt(card.getAttribute('data-video-index'), 10);
        if (isFinite(idx) && state.videos[idx]) openVideo(state.videos[idx]);
      });
    }

    $$('.mode-btn:not(.video-mode-btn)').forEach(function (btn) {
      btn.addEventListener('click', function () { setMode(btn.getAttribute('data-mode')); });
    });
    $$('.video-mode-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { setVideoMode(btn.getAttribute('data-video-mode')); });
    });

    /* 로고·현재 메뉴를 다시 누르면 첫 화면 맨 위로 */
    $$('.brand, .nav-link').forEach(function (link) {
      link.addEventListener('click', function () {
        var target = link.getAttribute('data-view') || 'gallery';
        if (state.view === target) window.scrollTo(0, 0);
      });
    });

    doc.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    window.addEventListener('hashchange', function () { routeFromHash(false); });

    initLightbox();
    initVideoModal();
    initMusic();
    applyBandLinks();

    routeFromHash(true);
    loadMedia();
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();
