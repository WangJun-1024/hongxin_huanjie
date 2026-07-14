/* ============================================
   红心公益 · 换届资料库 - 交互脚本
   ============================================ */

(function () {
  'use strict';

  // 全局状态
  let gallery = [];
  let currentIdx = 0;

  /* ---------- 主题切换 ---------- */
  const THEME_KEY = 'rhg-theme';
  const root = document.documentElement;
  const themeBtn = document.getElementById('themeToggle');

  function applyTheme(theme) {
    if (theme === 'dark') {
      root.setAttribute('data-theme', 'dark');
    } else {
      root.removeAttribute('data-theme');
    }
  }
  applyTheme(localStorage.getItem(THEME_KEY) ||
    (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const isDark = root.getAttribute('data-theme') === 'dark';
      applyTheme(isDark ? 'light' : 'dark');
      localStorage.setItem(THEME_KEY, isDark ? 'light' : 'dark');
    });
  }

  /* ---------- 页面路由（使用事件委托） ---------- */
  const pages = document.querySelectorAll('.page');

  function showPage(pageId) {
    if (!pageId) pageId = 'home';
    pages.forEach((p) => {
      p.classList.toggle('is-active', p.dataset.page === pageId);
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (pageId === 'home') {
      history.replaceState(null, '', location.pathname + location.search);
    } else {
      history.replaceState(null, '', '#' + pageId);
    }
  }

  // 用事件委托：所有 [data-nav] 元素的点击都走这里
  document.addEventListener('click', (e) => {
    const navEl = e.target.closest('[data-nav]');
    if (navEl) {
      e.preventDefault();
      e.stopPropagation();
      const target = navEl.getAttribute('data-nav');
      console.log('[nav]', target);
      showPage(target);
      return;
    }
  });

  window.addEventListener('hashchange', () => {
    const hash = (location.hash || '#home').slice(1);
    showPage(hash);
  });

  // 初始：根据 hash 显示
  const initialHash = (location.hash || '').slice(1) || 'home';
  showPage(initialHash);

  /* ---------- Tab 切换 ---------- */
  document.querySelectorAll('.tabbar').forEach((bar) => {
    const tabs = bar.querySelectorAll('.tab');
    tabs.forEach((tab) => {
      tab.addEventListener('click', (e) => {
        e.stopPropagation();
        const tabId = tab.dataset.tab;
        tabs.forEach((t) => t.classList.toggle('is-active', t === tab));
        const owner = bar.parentElement;
        owner.querySelectorAll('.tab-pane').forEach((p) => {
          p.classList.toggle('is-active', p.dataset.pane === tabId);
        });
      });
    });
  });

  /* ---------- 时间戳 ---------- */
  const lu = document.getElementById('lastUpdate');
  if (lu) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    lu.textContent = `${y}-${m}-${d}`;
  }

  /* ---------- Lightbox ---------- */
  const lb = document.getElementById('lightbox');
  const lbImg = document.getElementById('lbImg');
  const lbCap = document.getElementById('lbCap');

  function buildGallery() {
    gallery = Array.from(document.querySelectorAll('.zoomable')).map((el) => ({
      src: el.dataset.zoomSrc || (el.querySelector('img') && el.querySelector('img').src) || '',
      caption: el.dataset.zoomCaption || (el.querySelector('.sf-cap') && el.querySelector('.sf-cap').textContent) || '',
    })).filter((g) => g.src);
  }

  function showImage() {
    const item = gallery[currentIdx];
    if (!item) return;
    lbImg.src = item.src;
    lbImg.alt = item.caption;
    lbCap.textContent = item.caption;
    document.querySelectorAll('[data-lb-prev]').forEach(b => b.disabled = currentIdx <= 0);
    document.querySelectorAll('[data-lb-next]').forEach(b => b.disabled = currentIdx >= gallery.length - 1);
    let counter = lb.querySelector('.lb-counter');
    if (!counter) {
      counter = document.createElement('div');
      counter.className = 'lb-counter';
      lb.appendChild(counter);
    }
    counter.textContent = `${currentIdx + 1} / ${gallery.length}`;
  }

  function openLightbox(idx) {
    if (!gallery.length) buildGallery();
    if (idx < 0 || idx >= gallery.length) return;
    currentIdx = idx;
    showImage();
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function nav(delta) {
    const next = currentIdx + delta;
    if (next < 0 || next >= gallery.length) return;
    currentIdx = next;
    showImage();
  }

  // 用事件委托处理 lightbox 和图片缩放（与导航分离）
  document.addEventListener('click', (e) => {
    // 跳过已经被 [data-nav] 处理过的点击
    if (e.defaultPrevented) return;

    const zoomable = e.target.closest('.zoomable');
    if (zoomable) {
      e.preventDefault();
      if (!gallery.length) buildGallery();
      const src = zoomable.dataset.zoomSrc || (zoomable.querySelector('img') && zoomable.querySelector('img').src);
      const idx = gallery.findIndex((g) => g.src === src);
      openLightbox(idx >= 0 ? idx : 0);
      return;
    }

    if (e.target.closest('[data-lb-close]')) { closeLightbox(); return; }
    if (e.target.closest('[data-lb-prev]')) { nav(-1); return; }
    if (e.target.closest('[data-lb-next]')) { nav(1); return; }
  });

  document.addEventListener('dblclick', (e) => {
    const zoomable = e.target.closest('.zoomable');
    if (zoomable) {
      e.preventDefault();
      if (!gallery.length) buildGallery();
      const src = zoomable.dataset.zoomSrc || (zoomable.querySelector('img') && zoomable.querySelector('img').src);
      const idx = gallery.findIndex((g) => g.src === src);
      openLightbox(idx >= 0 ? idx : 0);
    }
  });

  if (lb) {
    lb.addEventListener('click', (e) => {
      if (e.target === lb) closeLightbox();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (!lb || !lb.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') nav(-1);
    if (e.key === 'ArrowRight') nav(1);
  });

  // 滚动出现动画
  const revealEls = document.querySelectorAll('.tile, .content-card, .callout, .drafting-banner, .rule-card, .step-li, .emerg-card, .copy-card, .q-item, .ff-item, .ch-card, .ms-row, .duty-card, .tip-card');
  revealEls.forEach((el) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.6s var(--ease), transform 0.6s var(--ease)';
  });

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    // Fallback: just show everything
    revealEls.forEach((el) => {
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
    });
  }

  // Build gallery
  buildGallery();
  console.log('[init] script.js loaded, gallery:', gallery.length);
})();
