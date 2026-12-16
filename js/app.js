(function () {
  'use strict';

  var portfolio = window.PORTFOLIO_DATA;
  var state = {
    route: parseRouteFromHash(),
    activeCategory: 'ALL',
    mobileMenuOpen: false,
    lightbox: {
      photos: [],
      index: null,
      zoomed: false,
      panX: 0,
      panY: 0,
      dragging: false,
      didDrag: false,
      dragStartX: 0,
      dragStartY: 0,
    },
  };

  var stageEl = document.getElementById('app-stage');
  var headerNavButtons = Array.prototype.slice.call(document.querySelectorAll('[data-nav-page]'));
  var mobileDrawer = document.getElementById('mobile-drawer');
  var mobileMenuBtn = document.getElementById('mobile-menu-btn');
  var mobileMenuIconOpen = document.getElementById('menu-icon-open');
  var mobileMenuIconClose = document.getElementById('menu-icon-close');
  var footerLinksEl = document.getElementById('footer-links');

  var lightboxEl = document.getElementById('lightbox-modal');
  var lightboxCounterEl = document.getElementById('lightbox-counter');
  var lightboxStageEl = document.getElementById('lightbox-stage');
  var lightboxImageBoxEl = document.getElementById('lightbox-image-box');
  var lightboxImgEl = document.getElementById('lightbox-img');
  var lightboxTitleEl = document.getElementById('lightbox-title');
  var lightboxCaptionEl = document.getElementById('lightbox-caption');
  var lightboxZoomBtn = document.getElementById('lightbox-zoom-btn');
  var lightboxZoomLabel = document.getElementById('lightbox-zoom-label');
  var lightboxZoomInIcon = document.getElementById('lightbox-zoom-in-icon');
  var lightboxZoomOutIcon = document.getElementById('lightbox-zoom-out-icon');
  var lightboxCloseBtn = document.getElementById('lightbox-close-btn');
  var lightboxPrevBtn = document.getElementById('lightbox-prev-btn');
  var lightboxNextBtn = document.getElementById('lightbox-next-btn');

  var activeStageAnim = null;
  var transitionToken = 0;
  var activeCategoryAnim = null;
  var categoryToken = 0;
  var activeRevealObserver = null;

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function parseRouteFromHash() {
    var hash = window.location.hash.replace(/^#\/?/, '').trim();
    if (!hash || hash === 'home') return { page: 'home' };
    if (hash === 'works') return { page: 'works' };
    if (hash === 'about') return { page: 'about' };
    if (hash === 'contact') return { page: 'contact' };
    if (hash.indexOf('works/') === 0) {
      var projectId = decodeURIComponent(hash.slice('works/'.length));
      if (projectId) return { page: 'project', projectId: projectId };
    }
    return { page: 'home' };
  }

  function routeToHash(route) {
    switch (route.page) {
      case 'home':
        return '#/home';
      case 'works':
        return '#/works';
      case 'project':
        return '#/works/' + encodeURIComponent(route.projectId);
      case 'about':
        return '#/about';
      case 'contact':
        return '#/contact';
      default:
        return '#/home';
    }
  }

  function getRouteKey(route) {
    return route.page === 'project' ? 'project:' + route.projectId : route.page;
  }

  function getProjectCover(project) {
    if (!project || !project.photos || project.photos.length === 0) return null;
    if (project.coverPhotoId) {
      for (var i = 0; i < project.photos.length; i++) {
        if (project.photos[i].id === project.coverPhotoId) {
          return project.photos[i];
        }
      }
    }
    return project.photos[0];
  }

  function arrowRightSvg(className) {
    return (
      '<svg class="' +
      (className || 'arrow-icon') +
      '" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>'
    );
  }

  function arrowLeftSvg(className) {
    return (
      '<svg class="' +
      (className || 'arrow-icon') +
      '" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="m12 19-7-7 7-7"></path><path d="M19 12H5"></path></svg>'
    );
  }

  function renderArtworkFrame(options) {
    var photo = options.photo || null;
    var label = options.placeholderLabel || '';
    var aspect = options.placeholderAspect || 'portrait';
    var priority = Boolean(options.priority);
    var hoverZoom = options.hoverZoom !== false;
    var actionAttr = options.actionAttr || '';

    var aspectClass =
      aspect === 'landscape'
        ? 'aspect-landscape'
        : aspect === 'editorial'
        ? 'aspect-editorial'
        : 'aspect-portrait';

    if (!photo || !photo.url) {
      var plateHtml =
        '<div class="artwork-plate ' +
        aspectClass +
        '">' +
        '<div class="plate-rule plate-rule-top" aria-hidden="true"></div>' +
        '<p class="plate-label">' +
        escapeHtml(label) +
        '</p>' +
        '<p class="plate-sub">Archival Plate</p>' +
        '<div class="plate-rule plate-rule-bottom" aria-hidden="true"></div>' +
        '</div>';

      if (actionAttr) {
        return (
          '<button type="button" class="artwork-trigger" ' +
          actionAttr +
          ' aria-label="' +
          escapeHtml(label) +
          '">' +
          plateHtml +
          '</button>'
        );
      }
      return '<div>' + plateHtml + '</div>';
    }

    var widthAttr = photo.width ? ' width="' + escapeHtml(photo.width) + '"' : '';
    var heightAttr = photo.height ? ' height="' + escapeHtml(photo.height) + '"' : '';
    var imgHtml =
      '<div class="artwork-image-wrap' +
      (hoverZoom ? ' artwork-hover-zoom' : '') +
      '">' +
      '<img src="' +
      escapeHtml(photo.url) +
      '" alt="' +
      escapeHtml(photo.alt || photo.title || label) +
      '"' +
      widthAttr +
      heightAttr +
      ' loading="' +
      (priority ? 'eager' : 'lazy') +
      '" decoding="async" class="artwork-image" />' +
      '</div>';

    if (actionAttr) {
      return (
        '<button type="button" class="artwork-trigger" ' +
        actionAttr +
        ' aria-label="' +
        escapeHtml(photo.alt || photo.title || label) +
        '">' +
        imgHtml +
        '</button>'
      );
    }
    return '<div class="artwork-box">' + imgHtml + '</div>';
  }

  function renderHomePage() {
    var heroPhoto = portfolio.heroPhoto;
    var projects = portfolio.projects || [];

    var spreadOneHtml = '';
    if (projects.length > 0) {
      var first = projects[0];
      var second = projects[1];
      spreadOneHtml += '<div class="grid-12">';

      if (first) {
        spreadOneHtml +=
          '<div class="reveal-block md-col-7">' +
          '<article>' +
          renderArtworkFrame({
            photo: getProjectCover(first),
            placeholderLabel: first.number + '. ' + first.title,
            placeholderAspect: 'editorial',
            actionAttr: 'data-open-project="' + escapeHtml(first.id) + '"',
          }) +
          '<div class="project-card-meta-row">' +
          '<div>' +
          '<p class="eyebrow">' +
          escapeHtml(first.number) +
          ' · ' +
          escapeHtml(first.category) +
          '</p>' +
          '<h3 class="project-card-title">' +
          '<button type="button" class="project-card-link" data-open-project="' +
          escapeHtml(first.id) +
          '">' +
          escapeHtml(first.title) +
          '</button>' +
          '</h3>' +
          '</div>' +
          '<span class="eyebrow tabular-nums">' +
          escapeHtml(first.year) +
          '</span>' +
          '</div>' +
          '<p class="project-card-desc">' +
          escapeHtml(first.description) +
          '</p>' +
          '</article>' +
          '</div>';
      }

      if (second) {
        spreadOneHtml +=
          '<div class="reveal-block md-col-5-offset" data-reveal-delay="120">' +
          '<article>' +
          renderArtworkFrame({
            photo: getProjectCover(second),
            placeholderLabel: second.number + '. ' + second.title,
            placeholderAspect: 'portrait',
            actionAttr: 'data-open-project="' + escapeHtml(second.id) + '"',
          }) +
          '<div style="margin-top: 1.25rem;">' +
          '<p class="eyebrow">' +
          escapeHtml(second.number) +
          ' · ' +
          escapeHtml(second.category) +
          '</p>' +
          '<h3 class="project-card-title">' +
          '<button type="button" class="project-card-link" data-open-project="' +
          escapeHtml(second.id) +
          '">' +
          escapeHtml(second.title) +
          '</button>' +
          '</h3>' +
          '<p class="project-card-desc">' +
          escapeHtml(second.description) +
          '</p>' +
          '</div>' +
          '</article>' +
          '</div>';
      }

      spreadOneHtml += '</div>';
    }

    var restHtml = '';
    for (var i = 2; i < projects.length; i++) {
      var proj = projects[i];
      var isEven = (i - 2) % 2 === 0;
      var mediaClass = isEven ? 'md-col-7-start-2' : 'md-col-6-start-6';
      var textClass = isEven ? 'md-col-4-start-9' : 'md-col-4-start-1';
      restHtml +=
        '<div class="reveal-block">' +
        '<div class="grid-12 grid-12-center">' +
        '<div class="' +
        mediaClass +
        '">' +
        renderArtworkFrame({
          photo: getProjectCover(proj),
          placeholderLabel: proj.number + '. ' + proj.title,
          placeholderAspect: isEven ? 'landscape' : 'editorial',
          actionAttr: 'data-open-project="' + escapeHtml(proj.id) + '"',
        }) +
        '</div>' +
        '<div class="' +
        textClass +
        '">' +
        '<p class="eyebrow">' +
        escapeHtml(proj.number) +
        ' · ' +
        escapeHtml(proj.category) +
        '</p>' +
        '<h3 class="project-card-title" style="margin-top: 0.5rem; font-size: 2.15rem;">' +
        '<button type="button" class="project-card-link" data-open-project="' +
        escapeHtml(proj.id) +
        '">' +
        escapeHtml(proj.title) +
        '</button>' +
        '</h3>' +
        '<div class="gold-rule gold-rule-sm" style="margin: 1.25rem 0;" aria-hidden="true"></div>' +
        '<p class="project-card-desc" style="line-height: 1.85;">' +
        escapeHtml(proj.description) +
        '</p>' +
        '<button type="button" class="view-exhibition-link" data-open-project="' +
        escapeHtml(proj.id) +
        '">' +
        '<span>View Exhibition</span>' +
        arrowRightSvg('') +
        '</button>' +
        '</div>' +
        '</div>' +
        '</div>';
    }

    return (
      '<section class="container hero-section">' +
      '<div class="hero-grid">' +
      '<div class="hero-copy">' +
      '<div>' +
      '<p class="eyebrow-hero">THE ART OF SEEING</p>' +
      '<h1 class="hero-title">Beyond <br />' +
      '<span style="font-style: italic; font-weight: 400;">the Frame.</span></h1>' +
      '</div>' +
      '<div class="gold-rule gold-rule-lg" aria-hidden="true"></div>' +
      '<p class="hero-quote">A collection of quiet moments,<br />timeless beauty and untold stories.</p>' +
      '<div style="padding-top: 0.5rem;">' +
      '<button type="button" class="btn-outline-dark" data-nav-action="works">' +
      '<span>VIEW MY WORKS</span>' +
      arrowRightSvg('arrow-icon') +
      '</button>' +
      '</div>' +
      '</div>' +
      '<div class="hero-media">' +
      '<div class="hero-media-frame">' +
      renderArtworkFrame({
        photo: heroPhoto,
        placeholderLabel: 'Featured Portrait · Classical Dress Study',
        placeholderAspect: 'editorial',
        priority: true,
        hoverZoom: false,
      }) +
      '</div>' +
      '</div>' +
      '</div>' +
      '</section>' +
      '<div class="container"><div class="section-divider"></div></div>' +
      '<section class="container selected-works-section">' +
      '<div class="reveal-block">' +
      '<div class="selected-header">' +
      '<div>' +
      '<p class="eyebrow">Curated Monograph</p>' +
      '<h2 class="selected-title">Selected Works</h2>' +
      '</div>' +
      '<button type="button" class="link-underline" data-nav-action="works">' +
      '<span>Explore All Series</span>' +
      arrowRightSvg('') +
      '</button>' +
      '</div>' +
      '</div>' +
      '<div class="spread-stack">' +
      spreadOneHtml +
      restHtml +
      '</div>' +
      '</section>'
    );
  }

  function getCategories() {
    var set = {};
    var list = ['ALL'];
    var projects = portfolio.projects || [];
    for (var i = 0; i < projects.length; i++) {
      var cat = (projects[i].category || '').trim();
      if (cat && !set[cat]) {
        set[cat] = true;
        list.push(cat);
      }
    }
    return list;
  }

  function renderWorksListMarkup(category) {
    var projects = portfolio.projects || [];
    var filtered =
      category === 'ALL'
        ? projects
        : projects.filter(function (p) {
            return (p.category || '').trim() === category;
          });

    if (filtered.length === 0) {
      return (
        '<div style="padding: 5rem 1.5rem; text-align: center; border: 1px solid rgba(181,163,141,0.35); background: rgba(228,218,203,0.25);">' +
        '<p class="font-display" style="font-style: italic; font-size: 1.5rem; color: var(--color-warm-taupe);">' +
        '선택한 분류에 해당하는 전시 프로젝트가 없습니다.' +
        '</p></div>'
      );
    }

    var html = '';
    for (var i = 0; i < filtered.length; i++) {
      var project = filtered[i];
      var cover = getProjectCover(project);
      var reversed = i % 2 === 1;
      var countText =
        project.photos && project.photos.length > 0
          ? project.photos.length + ' Photographs'
          : 'Archive Plates';

      var articleHtml =
        '<article class="works-item">' +
        '<div class="works-media' +
        (reversed ? ' is-reversed' : '') +
        '">' +
        renderArtworkFrame({
          photo: cover,
          placeholderLabel: project.number + '. ' + project.title,
          placeholderAspect: i === 2 ? 'landscape' : 'editorial',
          actionAttr: 'data-open-project="' + escapeHtml(project.id) + '"',
        }) +
        '</div>' +
        '<div class="works-body' +
        (reversed ? ' is-reversed' : '') +
        '">' +
        '<div class="meta-line">' +
        '<span class="tabular-nums">' +
        escapeHtml(project.number) +
        '</span>' +
        '<span aria-hidden="true">·</span>' +
        '<span>' +
        escapeHtml(project.category) +
        '</span>' +
        '<span aria-hidden="true">·</span>' +
        '<span class="tabular-nums">' +
        escapeHtml(project.year) +
        '</span>' +
        '</div>' +
        '<h2 class="works-title">' +
        '<button type="button" class="project-card-link" data-open-project="' +
        escapeHtml(project.id) +
        '">' +
        escapeHtml(project.title) +
        '</button>' +
        '</h2>' +
        '<div class="gold-rule gold-rule-md" aria-hidden="true"></div>' +
        '<p class="works-desc">' +
        escapeHtml(project.description) +
        '</p>' +
        '<div class="works-footer-row">' +
        '<span class="eyebrow tabular-nums" style="letter-spacing: 0.16em;">' +
        escapeHtml(countText) +
        '</span>' +
        '<button type="button" class="open-exhibition-btn" data-open-project="' +
        escapeHtml(project.id) +
        '">' +
        '<span>Open Exhibition</span>' +
        arrowRightSvg('arrow-icon') +
        '</button>' +
        '</div>' +
        '</div>' +
        '</article>';

      if (i === 0) {
        html += '<div>' + articleHtml + '</div>';
      } else {
        html += '<div class="reveal-block">' + articleHtml + '</div>';
      }
    }
    return html;
  }

  function renderWorksPage() {
    var categories = getCategories();
    var tabsHtml = '';
    if (categories.length > 2) {
      tabsHtml += '<div class="category-tabs" role="tablist" aria-label="작품 분류 필터">';
      for (var i = 0; i < categories.length; i++) {
        var cat = categories[i];
        var active = state.activeCategory === cat;
        tabsHtml +=
          '<button type="button" role="tab" aria-selected="' +
          (active ? 'true' : 'false') +
          '" class="category-tab' +
          (active ? ' is-active' : '') +
          '" data-category-tab="' +
          escapeHtml(cat) +
          '">' +
          escapeHtml(cat === 'ALL' ? 'All Works' : cat) +
          '</button>';
      }
      tabsHtml += '</div>';
    }

    return (
      '<div class="container page-wrap">' +
      '<header class="page-header page-header-narrow">' +
      '<p class="eyebrow">Exhibitions &amp; Series</p>' +
      '<h1 class="page-title">The Gallery</h1>' +
      '<p class="page-subtitle">A collection of stories told through light, form and emotion.</p>' +
      '</header>' +
      tabsHtml +
      '<div id="works-list-container" class="works-list">' +
      renderWorksListMarkup(state.activeCategory) +
      '</div>' +
      '</div>'
    );
  }

  function renderProjectDetailPage(projectId) {
    var projects = portfolio.projects || [];
    var projectIndex = -1;
    for (var i = 0; i < projects.length; i++) {
      if (projects[i].id === projectId) {
        projectIndex = i;
        break;
      }
    }
    var project = projectIndex >= 0 ? projects[projectIndex] : projects[0];
    if (!project) {
      return (
        '<div class="container" style="padding: 6rem 1.5rem; text-align: center;">' +
        '<p class="font-display" style="font-size: 1.875rem;">전시를 찾을 수 없습니다.</p>' +
        '<button type="button" class="btn-outline-dark" style="margin-top: 1.5rem;" data-nav-action="works">Back to The Gallery</button>' +
        '</div>'
      );
    }

    var safeIdx = projectIndex >= 0 ? projectIndex : 0;
    var prevProject =
      projects.length > 1 ? projects[(safeIdx - 1 + projects.length) % projects.length] : null;
    var nextProject =
      projects.length > 1 ? projects[(safeIdx + 1) % projects.length] : null;

    var photos = project.photos || [];
    var coverIdx = 0;
    if (project.coverPhotoId && photos.length > 0) {
      for (var j = 0; j < photos.length; j++) {
        if (photos[j].id === project.coverPhotoId) {
          coverIdx = j;
          break;
        }
      }
    }
    var leadPhoto = photos.length > 0 ? photos[coverIdx] : null;
    var remaining = [];
    for (var k = 0; k < photos.length; k++) {
      if (k !== coverIdx) {
        remaining.push({ photo: photos[k], index: k });
      }
    }

    var leadCaptionHtml = '';
    if (leadPhoto) {
      leadCaptionHtml =
        '<div class="plate-caption-row">' +
        '<div>' +
        '<h2 class="font-display" style="font-size: 1.5rem; font-weight: 400;">' +
        escapeHtml(leadPhoto.title || project.title + ' I') +
        '</h2>' +
        (leadPhoto.caption
          ? '<p class="font-serif-kr" style="margin-top: 0.25rem; font-size: 0.875rem; color: var(--color-warm-taupe);">' +
            escapeHtml(leadPhoto.caption) +
            '</p>'
          : '') +
        '</div>' +
        '<span class="eyebrow tabular-nums">Plate 01</span>' +
        '</div>';
    }

    var galleryBodyHtml = '';
    if (photos.length === 0) {
      galleryBodyHtml =
        '<div class="grid-12">' +
        '<div class="md-col-5-start-2">' +
        renderArtworkFrame({
          placeholderLabel: project.title + ' — Plate II',
          placeholderAspect: 'portrait',
        }) +
        '</div>' +
        '<div class="md-col-5-mt-20">' +
        renderArtworkFrame({
          placeholderLabel: project.title + ' — Plate III',
          placeholderAspect: 'landscape',
        }) +
        '</div>' +
        '</div>' +
        '<p class="empty-plates-note">원본 고화질 사진은 /assets/photos/ 폴더 및 js/data.js 파일에 등록하면 비율과 화질 그대로 전시됩니다.</p>';
    } else {
      galleryBodyHtml += '<div class="plate-list">';
      for (var r = 0; r < remaining.length; r++) {
        var entry = remaining[r];
        var ph = entry.photo;
        var isLandscape = (ph.width || 1200) >= (ph.height || 1600);
        var alignRight = r % 2 === 1;
        var plateNum = String(r + 2).padStart(2, '0');
        var colClass = isLandscape
          ? alignRight
            ? 'md-col-9-start-4'
            : 'md-col-9-start-1'
          : alignRight
          ? 'md-col-6-start-6'
          : 'md-col-6-start-2';

        galleryBodyHtml +=
          '<div class="reveal-block">' +
          '<div class="grid-12 grid-12-end">' +
          '<figure class="' +
          colClass +
          '">' +
          renderArtworkFrame({
            photo: ph,
            placeholderLabel: ph.title,
            actionAttr:
              'data-open-lightbox-project="' +
              escapeHtml(project.id) +
              '" data-open-lightbox-index="' +
              entry.index +
              '"',
          }) +
          '<figcaption class="plate-caption-row plate-caption-bordered">' +
          '<div>' +
          (ph.title
            ? '<h3 class="font-display" style="font-size: 1.5rem; font-weight: 400;">' +
              escapeHtml(ph.title) +
              '</h3>'
            : '') +
          (ph.caption
            ? '<p class="font-serif-kr" style="margin-top: 0.25rem; font-size: 0.875rem; color: var(--color-warm-taupe); line-height: 1.6;">' +
              escapeHtml(ph.caption) +
              '</p>'
            : '') +
          '</div>' +
          '<span class="eyebrow tabular-nums" style="flex-shrink: 0;">Plate ' +
          plateNum +
          '</span>' +
          '</figcaption>' +
          '</figure>' +
          '</div>' +
          '</div>';
      }
      galleryBodyHtml += '</div>';
    }

    return (
      '<div class="container detail-wrap">' +
      '<div class="back-row">' +
      '<button type="button" class="back-btn" data-nav-action="works">' +
      arrowLeftSvg('') +
      '<span>Back to The Gallery</span>' +
      '</button>' +
      '</div>' +
      '<header class="detail-header">' +
      '<div class="detail-header-left">' +
      '<div class="meta-line">' +
      '<span class="tabular-nums">Exhibition ' +
      escapeHtml(project.number) +
      '</span>' +
      '<span aria-hidden="true">·</span>' +
      '<span>' +
      escapeHtml(project.category) +
      '</span>' +
      '<span aria-hidden="true">·</span>' +
      '<span class="tabular-nums">' +
      escapeHtml(project.year) +
      '</span>' +
      '</div>' +
      '<h1 class="detail-title">' +
      escapeHtml(project.title) +
      '</h1>' +
      '</div>' +
      '<div class="detail-header-right">' +
      '<p class="eyebrow" style="margin-bottom: 0.75rem;">Curatorial Note</p>' +
      '<p class="curatorial-note">' +
      escapeHtml(project.description) +
      '</p>' +
      '</div>' +
      '</header>' +
      '<section class="lead-plate-section">' +
      '<div class="reveal-block">' +
      '<div class="lead-plate-inner">' +
      renderArtworkFrame({
        photo: leadPhoto,
        placeholderLabel: project.title + ' — Plate I',
        placeholderAspect: 'editorial',
        priority: true,
        actionAttr: leadPhoto
          ? 'data-open-lightbox-project="' +
            escapeHtml(project.id) +
            '" data-open-lightbox-index="' +
            coverIdx +
            '"'
          : '',
      }) +
      leadCaptionHtml +
      '</div>' +
      '</div>' +
      '</section>' +
      '<section class="plate-gallery-section">' +
      galleryBodyHtml +
      '</section>' +
      '<nav aria-label="Exhibition Navigation" class="exhibition-nav">' +
      '<div>' +
      (prevProject
        ? '<button type="button" class="exhibition-nav-btn" data-open-project="' +
          escapeHtml(prevProject.id) +
          '">' +
          '<span class="meta-line">' +
          arrowLeftSvg('') +
          '<span>Previous Project</span></span>' +
          '<span class="exhibition-nav-title">' +
          escapeHtml(prevProject.number) +
          '. ' +
          escapeHtml(prevProject.title) +
          '</span></button>'
        : '') +
      '</div>' +
      '<div class="exhibition-nav-center">' +
      '<button type="button" class="all-works-pill-btn" data-nav-action="works">All Works</button>' +
      '</div>' +
      '<div class="exhibition-nav-right">' +
      (nextProject
        ? '<button type="button" class="exhibition-nav-btn-right" data-open-project="' +
          escapeHtml(nextProject.id) +
          '">' +
          '<span class="meta-line">' +
          '<span>Next Project</span>' +
          arrowRightSvg('') +
          '</span>' +
          '<span class="exhibition-nav-title">' +
          escapeHtml(nextProject.number) +
          '. ' +
          escapeHtml(nextProject.title) +
          '</span></button>'
        : '') +
      '</div>' +
      '</nav>' +
      '</div>'
    );
  }

  function renderAboutPage() {
    var about = portfolio.about;
    var paragraphsHtml = '';
    for (var i = 0; i < about.statementParagraphs.length; i++) {
      paragraphsHtml += '<p class="about-paragraph">' + escapeHtml(about.statementParagraphs[i]) + '</p>';
    }

    var sectionsHtml = '';
    for (var s = 0; s < about.sections.length; s++) {
      var sec = about.sections[s];
      var itemsHtml = '';
      if (sec.items && sec.items.length > 0) {
        itemsHtml += '<ul class="cv-list">';
        for (var j = 0; j < sec.items.length; j++) {
          itemsHtml += '<li class="cv-item">' + escapeHtml(sec.items[j]) + '</li>';
        }
        itemsHtml += '</ul>';
      } else {
        itemsHtml +=
          '<p class="cv-empty">등록된 이력이 아직 없습니다. (js/data.js에서 자유롭게 추가할 수 있습니다.)</p>';
      }

      sectionsHtml +=
        '<div class="reveal-block" data-reveal-delay="' +
        (s % 2) * 80 +
        '">' +
        '<div class="cv-card">' +
        '<div class="cv-card-header">' +
        '<h3 class="cv-card-title">' +
        escapeHtml(sec.titleKo) +
        '</h3>' +
        '<span class="eyebrow">' +
        escapeHtml(sec.titleEn) +
        '</span>' +
        '</div>' +
        itemsHtml +
        '</div>' +
        '</div>';
    }

    return (
      '<div class="container page-wrap">' +
      '<header class="page-header">' +
      '<p class="eyebrow">Artist Profile &amp; Interview</p>' +
      '<h1 class="page-title page-title-xl">Behind <span style="font-style: italic; font-weight: 400;">the Lens.</span></h1>' +
      '</header>' +
      '<section class="about-split">' +
      '<div class="about-portrait-col">' +
      renderArtworkFrame({
        photo: about.portraitPhoto,
        placeholderLabel: 'Artist Portrait · Han Seungyeon',
        placeholderAspect: 'portrait',
        priority: true,
        hoverZoom: false,
      }) +
      '<div class="about-portrait-meta"><span>Han Seungyeon</span><span>Seoul</span></div>' +
      '</div>' +
      '<div class="about-statement-col">' +
      '<div>' +
      '<h2 class="about-name">HAN SEUNGYEON</h2>' +
      '<p class="eyebrow" style="margin-top: 0.5rem; font-size: 11px; letter-spacing: 0.26em;">Photographer &amp; Visual Creator</p>' +
      '</div>' +
      '<div class="gold-rule gold-rule-lg" aria-hidden="true"></div>' +
      '<div class="about-paragraphs">' +
      paragraphsHtml +
      '</div>' +
      '</div>' +
      '</section>' +
      '<section class="cv-section">' +
      '<div class="reveal-block">' +
      '<div style="margin-bottom: 3.5rem;">' +
      '<p class="eyebrow">Background &amp; Craft</p>' +
      '<h2 class="selected-title" style="margin-top: 0.5rem;">Curriculum &amp; Capabilities</h2>' +
      '</div>' +
      '</div>' +
      '<div class="cv-grid">' +
      sectionsHtml +
      '</div>' +
      '</section>' +
      '</div>'
    );
  }

  function renderContactPage() {
    var contact = portfolio.contact;
    var emailVal = (contact.email || '').trim();
    var igUrl = (contact.instagramUrl || '').trim();
    var igHandle = (contact.instagramHandle || '').trim();
    var instagramHref = igUrl
      ? igUrl
      : igHandle
      ? 'https://instagram.com/' + igHandle.replace(/^@/, '')
      : '';
    var phoneVal = (contact.phone || '').trim();
    var locVal = (contact.location || '').trim();

    return (
      '<div class="container page-wrap">' +
      '<header class="page-header page-header-narrow">' +
      '<p class="eyebrow">Photography &amp; Creative Collaboration</p>' +
      '<h1 class="page-title">Let\'s Create <br /><span style="font-style: italic; font-weight: 400;">Something Beautiful.</span></h1>' +
      '</header>' +
      '<div class="contact-grid">' +
      '<div class="contact-info-col">' +
      '<p class="contact-intro">화보 촬영, 브랜드 캠페인, 예술 협업 및 전시 관련 문의를 환영합니다. 아래 연락처 또는 문의 양식을 통해 편히 말씀 남겨주세요.</p>' +
      '<dl class="contact-dl">' +
      '<div>' +
      '<dt class="eyebrow">Email</dt>' +
      '<dd class="contact-dd">' +
      (emailVal
        ? '<a href="mailto:' +
          escapeHtml(emailVal) +
          '" class="contact-link">' +
          escapeHtml(emailVal) +
          '</a>'
        : '<span class="contact-muted">이메일 미등록</span>') +
      '</dd>' +
      '</div>' +
      '<div>' +
      '<dt class="eyebrow">Instagram</dt>' +
      '<dd class="contact-dd">' +
      (instagramHref
        ? '<a href="' +
          escapeHtml(instagramHref) +
          '" target="_blank" rel="noopener noreferrer" class="contact-link">' +
          escapeHtml(igHandle || instagramHref) +
          '</a>'
        : '<span class="contact-muted">인스타그램 미등록 (js/data.js에서 설정 가능)</span>') +
      '</dd>' +
      '</div>' +
      '<div>' +
      '<dt class="eyebrow">Contact</dt>' +
      '<dd class="contact-dd">' +
      (phoneVal
        ? '<span>' + escapeHtml(phoneVal) + '</span>'
        : '<span class="contact-muted">연락처 미등록 (js/data.js에서 설정 가능)</span>') +
      '</dd>' +
      '</div>' +
      (locVal
        ? '<div>' +
          '<dt class="eyebrow">Studio Base</dt>' +
          '<dd class="contact-dd font-sans-en" style="font-size: 0.875rem; letter-spacing: 0.06em;">' +
          escapeHtml(locVal) +
          '</dd></div>'
        : '') +
      '</dl>' +
      '</div>' +
      '<div class="contact-form-col">' +
      '<form id="netlify-contact-form" name="contact" method="POST" data-netlify="true" netlify-honeypot="bot-field" class="contact-form">' +
      '<input type="hidden" name="form-name" value="contact" />' +
      '<p class="sr-only"><label>Don\'t fill this out: <input name="bot-field" /></label></p>' +
      '<div class="contact-form-row">' +
      '<div>' +
      '<label for="contact-name" class="field-label">문의자 이름 · Name</label>' +
      '<input id="contact-name" name="name" type="text" required placeholder="성함을 입력해 주세요" class="field-input" />' +
      '</div>' +
      '<div>' +
      '<label for="contact-email" class="field-label">문의자 이메일 · Email</label>' +
      '<input id="contact-email" name="email" type="email" required placeholder="reply@example.com" class="field-input field-input-en" />' +
      '</div>' +
      '</div>' +
      '<div>' +
      '<label for="contact-subject" class="field-label">문의 제목 · Subject</label>' +
      '<input id="contact-subject" name="subject" type="text" required placeholder="촬영 또는 협업 프로젝트의 주제를 입력해 주세요" class="field-input" />' +
      '</div>' +
      '<div>' +
      '<label for="contact-message" class="field-label">문의 내용 · Message</label>' +
      '<textarea id="contact-message" name="message" rows="5" required placeholder="촬영 일정, 콘셉트, 레퍼런스 등 자세한 내용을 남겨주세요" class="field-input field-textarea"></textarea>' +
      '</div>' +
      '<div id="contact-feedback" role="status" hidden></div>' +
      '<div style="padding-top: 0.5rem;">' +
      '<button id="contact-submit-btn" type="submit" class="submit-btn">Send Message</button>' +
      '</div>' +
      '</form>' +
      '</div>' +
      '</div>' +
      '</div>'
    );
  }

  function renderFooterLinks() {
    if (!footerLinksEl) return;
    var contact = portfolio.contact;
    var emailVal = (contact.email || '').trim();
    var igUrl = (contact.instagramUrl || '').trim();
    var igHandle = (contact.instagramHandle || '').trim();
    var instagramHref = igUrl
      ? igUrl
      : igHandle
      ? 'https://instagram.com/' + igHandle.replace(/^@/, '')
      : '';

    var emailHtml = emailVal
      ? '<a href="mailto:' + escapeHtml(emailVal) + '" class="footer-link">Email</a>'
      : '<button type="button" class="footer-link" data-nav-action="contact">Email</button>';

    var igHtml = instagramHref
      ? '<a href="' +
        escapeHtml(instagramHref) +
        '" target="_blank" rel="noopener noreferrer" class="footer-link">Instagram</a>'
      : '<button type="button" class="footer-link" data-nav-action="contact">Instagram</button>';

    footerLinksEl.innerHTML =
      emailHtml + '<span aria-hidden="true" class="footer-sep">·</span>' + igHtml;
  }

  function updateActiveNavIndicators() {
    var currentPage = state.route.page;
    for (var i = 0; i < headerNavButtons.length; i++) {
      var btn = headerNavButtons[i];
      var targetPage = btn.getAttribute('data-nav-page');
      var active =
        targetPage === currentPage || (targetPage === 'works' && currentPage === 'project');
      if (active) {
        btn.classList.add('is-active');
      } else {
        btn.classList.remove('is-active');
      }
    }
  }

  function setMobileMenu(open) {
    state.mobileMenuOpen = open;
    if (mobileDrawer) mobileDrawer.hidden = !open;
    if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (mobileMenuIconOpen) mobileMenuIconOpen.style.display = open ? 'none' : 'block';
    if (mobileMenuIconClose) mobileMenuIconClose.style.display = open ? 'block' : 'none';
  }

  function setupRevealObservers() {
    if (activeRevealObserver) {
      activeRevealObserver.disconnect();
      activeRevealObserver = null;
    }

    var blocks = stageEl.querySelectorAll('.reveal-block');
    if (!blocks.length) return;

    var prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      for (var i = 0; i < blocks.length; i++) {
        blocks[i].classList.add('is-visible');
      }
      return;
    }

    activeRevealObserver = new IntersectionObserver(
      function (entries) {
        for (var j = 0; j < entries.length; j++) {
          if (entries[j].isIntersecting) {
            var target = entries[j].target;
            var delay = Number(target.getAttribute('data-reveal-delay') || 0);
            if (delay > 0) {
              target.style.transitionDelay = delay + 'ms';
            }
            target.classList.add('is-visible');
            activeRevealObserver.unobserve(target);
          }
        }
      },
      { threshold: 0.02, rootMargin: '80px 0px -16px 0px' }
    );

    for (var k = 0; k < blocks.length; k++) {
      activeRevealObserver.observe(blocks[k]);
    }
  }

  function bindContactForm() {
    var form = document.getElementById('netlify-contact-form');
    if (!form) return;

    var submitBtn = document.getElementById('contact-submit-btn');
    var feedbackEl = document.getElementById('contact-feedback');

    function showFeedback(text, isError) {
      if (!feedbackEl) return;
      feedbackEl.hidden = false;
      feedbackEl.className = 'form-feedback' + (isError ? ' is-error' : '');
      feedbackEl.textContent = text;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var host = window.location.hostname;
      var isLocal =
        window.location.protocol === 'file:' ||
        host === 'localhost' ||
        host === '127.0.0.1';

      if (isLocal) {
        showFeedback(
          '로컬 미리보기 환경에서는 Netlify Forms 서버가 동작하지 않습니다. GitHub에 푸시 후 Netlify에 배포하면 자동으로 문의 메일이 접수됩니다.',
          true
        );
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }

      var formData = new FormData(form);
      var encoded = new URLSearchParams(formData).toString();

      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: encoded,
      })
        .then(function (res) {
          if (!res.ok) {
            throw new Error('HTTP ' + res.status);
          }
          showFeedback('문의 메시지가 정상적으로 접수되었습니다. 확인 후 회신드리겠습니다.', false);
          form.reset();
        })
        .catch(function () {
          showFeedback(
            '문의 전송 중 일시적인 오류가 발생했습니다. 왼쪽 이메일 주소로 직접 연락해 주세요.',
            true
          );
        })
        .finally(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Send Message';
          }
        });
    });
  }

  function renderCurrentRoute() {
    var route = state.route;
    var html = '';
    if (route.page === 'home') {
      html = renderHomePage();
    } else if (route.page === 'works') {
      html = renderWorksPage();
    } else if (route.page === 'project') {
      html = renderProjectDetailPage(route.projectId);
    } else if (route.page === 'about') {
      html = renderAboutPage();
    } else if (route.page === 'contact') {
      html = renderContactPage();
    }

    stageEl.innerHTML = html;
    updateActiveNavIndicators();
    setupRevealObservers();
    if (route.page === 'contact') {
      bindContactForm();
    }
  }

  function performDissolveTransition(nextRoute, updateUrl) {
    var token = ++transitionToken;

    if (updateUrl) {
      var targetHash = routeToHash(nextRoute);
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }
    }

    if (!stageEl || typeof stageEl.animate !== 'function') {
      state.route = nextRoute;
      renderCurrentRoute();
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    if (activeStageAnim) {
      activeStageAnim.cancel();
    }

    var fadeOut = stageEl.animate(
      [
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        { opacity: 0, transform: 'translate3d(0, -6px, 0)' },
      ],
      {
        duration: 320,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        fill: 'forwards',
      }
    );
    activeStageAnim = fadeOut;

    fadeOut.onfinish = function () {
      if (transitionToken !== token) return;
      state.route = nextRoute;
      renderCurrentRoute();
      window.scrollTo({ top: 0, behavior: 'auto' });

      requestAnimationFrame(function () {
        if (transitionToken !== token || !stageEl) {
          fadeOut.cancel();
          return;
        }
        var fadeIn = stageEl.animate(
          [
            { opacity: 0, transform: 'translate3d(0, 10px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          ],
          {
            duration: 580,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          }
        );
        fadeOut.cancel();
        activeStageAnim = fadeIn;
      });
    };
  }

  function navigate(nextRoute) {
    setMobileMenu(false);
    if (getRouteKey(nextRoute) === getRouteKey(state.route)) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    performDissolveTransition(nextRoute, true);
  }

  function handleCategorySwitch(cat) {
    if (cat === state.activeCategory) return;
    var token = ++categoryToken;
    var listEl = document.getElementById('works-list-container');

    var tabButtons = document.querySelectorAll('[data-category-tab]');
    for (var i = 0; i < tabButtons.length; i++) {
      var btn = tabButtons[i];
      var isMatch = btn.getAttribute('data-category-tab') === cat;
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
      if (isMatch) {
        btn.classList.add('is-active');
      } else {
        btn.classList.remove('is-active');
      }
    }

    if (!listEl || typeof listEl.animate !== 'function') {
      state.activeCategory = cat;
      if (listEl) {
        listEl.innerHTML = renderWorksListMarkup(cat);
        setupRevealObservers();
      }
      return;
    }

    if (activeCategoryAnim) {
      activeCategoryAnim.cancel();
    }

    var fadeOut = listEl.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 240,
      easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      fill: 'forwards',
    });
    activeCategoryAnim = fadeOut;

    fadeOut.onfinish = function () {
      if (categoryToken !== token) return;
      state.activeCategory = cat;
      var targetEl = document.getElementById('works-list-container');
      if (!targetEl) {
        fadeOut.cancel();
        return;
      }
      targetEl.innerHTML = renderWorksListMarkup(cat);
      setupRevealObservers();

      requestAnimationFrame(function () {
        if (categoryToken !== token) {
          fadeOut.cancel();
          return;
        }
        var fadeIn = targetEl.animate(
          [
            { opacity: 0, transform: 'translate3d(0, 8px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          ],
          {
            duration: 480,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          }
        );
        fadeOut.cancel();
        activeCategoryAnim = fadeIn;
      });
    };
  }

  /* Lightbox Controls */
  function updateLightboxTransform() {
    if (!lightboxImgEl || !lightboxImageBoxEl) return;
    if (state.lightbox.zoomed) {
      lightboxImgEl.style.transform =
        'translate(' + state.lightbox.panX + 'px, ' + state.lightbox.panY + 'px) scale(1.85)';
      lightboxImageBoxEl.classList.add('is-zoomed');
    } else {
      lightboxImgEl.style.transform = 'translate(0px, 0px) scale(1)';
      lightboxImageBoxEl.classList.remove('is-zoomed');
      lightboxImageBoxEl.classList.remove('is-dragging');
    }
    if (lightboxZoomLabel) {
      lightboxZoomLabel.textContent = state.lightbox.zoomed ? 'Reset' : 'Zoom';
    }
    if (lightboxZoomInIcon) {
      lightboxZoomInIcon.style.display = state.lightbox.zoomed ? 'none' : 'block';
    }
    if (lightboxZoomOutIcon) {
      lightboxZoomOutIcon.style.display = state.lightbox.zoomed ? 'block' : 'none';
    }
  }

  function renderLightboxSlide() {
    var photos = state.lightbox.photos;
    var index = state.lightbox.index;
    if (index === null || !photos[index]) return;

    var photo = photos[index];
    state.lightbox.zoomed = false;
    state.lightbox.panX = 0;
    state.lightbox.panY = 0;

    if (lightboxCounterEl) {
      lightboxCounterEl.textContent =
        String(index + 1).padStart(2, '0') + ' / ' + String(photos.length).padStart(2, '0');
    }
    if (lightboxImgEl) {
      lightboxImgEl.src = photo.url;
      lightboxImgEl.alt = photo.alt || photo.title || '';
    }
    if (lightboxTitleEl) {
      lightboxTitleEl.textContent = photo.title || '';
      lightboxTitleEl.style.display = photo.title ? 'block' : 'none';
    }
    if (lightboxCaptionEl) {
      lightboxCaptionEl.textContent = photo.caption || '';
      lightboxCaptionEl.style.display = photo.caption ? 'block' : 'none';
    }
    if (lightboxPrevBtn) lightboxPrevBtn.hidden = photos.length <= 1;
    if (lightboxNextBtn) lightboxNextBtn.hidden = photos.length <= 1;

    if (lightboxImageBoxEl) {
      lightboxImageBoxEl.classList.remove('lightbox-image-enter');
      void lightboxImageBoxEl.offsetWidth;
      lightboxImageBoxEl.classList.add('lightbox-image-enter');
    }
    updateLightboxTransform();
  }

  function openLightbox(projectId, index) {
    var projects = portfolio.projects || [];
    var project = null;
    for (var i = 0; i < projects.length; i++) {
      if (projects[i].id === projectId) {
        project = projects[i];
        break;
      }
    }
    if (!project || !project.photos || !project.photos[index]) return;

    state.lightbox.photos = project.photos;
    state.lightbox.index = index;
    document.body.style.overflow = 'hidden';
    lightboxEl.hidden = false;
    renderLightboxSlide();
  }

  function closeLightbox() {
    if (lightboxEl.hidden) return;
    lightboxEl.hidden = true;
    state.lightbox.index = null;
    state.lightbox.photos = [];
    document.body.style.overflow = '';
  }

  /* Event Delegation */
  document.addEventListener('click', function (e) {
    var navPageBtn = e.target.closest('[data-nav-page]');
    if (navPageBtn) {
      navigate({ page: navPageBtn.getAttribute('data-nav-page') });
      return;
    }

    var navActionBtn = e.target.closest('[data-nav-action]');
    if (navActionBtn) {
      navigate({ page: navActionBtn.getAttribute('data-nav-action') });
      return;
    }

    var projectBtn = e.target.closest('[data-open-project]');
    if (projectBtn) {
      navigate({
        page: 'project',
        projectId: projectBtn.getAttribute('data-open-project'),
      });
      return;
    }

    var categoryBtn = e.target.closest('[data-category-tab]');
    if (categoryBtn) {
      handleCategorySwitch(categoryBtn.getAttribute('data-category-tab'));
      return;
    }

    var lightboxBtn = e.target.closest('[data-open-lightbox-project]');
    if (lightboxBtn) {
      openLightbox(
        lightboxBtn.getAttribute('data-open-lightbox-project'),
        Number(lightboxBtn.getAttribute('data-open-lightbox-index') || 0)
      );
    }
  });

  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', function () {
      setMobileMenu(!state.mobileMenuOpen);
    });
  }

  if (lightboxCloseBtn) {
    lightboxCloseBtn.addEventListener('click', closeLightbox);
  }
  if (lightboxPrevBtn) {
    lightboxPrevBtn.addEventListener('click', function () {
      var len = state.lightbox.photos.length;
      if (len > 1 && state.lightbox.index !== null) {
        state.lightbox.index = (state.lightbox.index - 1 + len) % len;
        renderLightboxSlide();
      }
    });
  }
  if (lightboxNextBtn) {
    lightboxNextBtn.addEventListener('click', function () {
      var len = state.lightbox.photos.length;
      if (len > 1 && state.lightbox.index !== null) {
        state.lightbox.index = (state.lightbox.index + 1) % len;
        renderLightboxSlide();
      }
    });
  }
  if (lightboxZoomBtn) {
    lightboxZoomBtn.addEventListener('click', function () {
      state.lightbox.zoomed = !state.lightbox.zoomed;
      if (!state.lightbox.zoomed) {
        state.lightbox.panX = 0;
        state.lightbox.panY = 0;
      }
      updateLightboxTransform();
    });
  }
  if (lightboxStageEl) {
    lightboxStageEl.addEventListener('click', function (e) {
      if (e.target === lightboxStageEl && !state.lightbox.zoomed) {
        closeLightbox();
      }
    });
  }
  if (lightboxImageBoxEl) {
    lightboxImageBoxEl.addEventListener('mousedown', function (e) {
      if (!state.lightbox.zoomed) return;
      state.lightbox.dragging = true;
      state.lightbox.didDrag = false;
      state.lightbox.dragStartX = e.clientX - state.lightbox.panX;
      state.lightbox.dragStartY = e.clientY - state.lightbox.panY;
      lightboxImageBoxEl.classList.add('is-dragging');
    });
    window.addEventListener('mousemove', function (e) {
      if (!state.lightbox.zoomed || !state.lightbox.dragging) return;
      var nextX = e.clientX - state.lightbox.dragStartX;
      var nextY = e.clientY - state.lightbox.dragStartY;
      if (Math.abs(nextX - state.lightbox.panX) > 2 || Math.abs(nextY - state.lightbox.panY) > 2) {
        state.lightbox.didDrag = true;
      }
      state.lightbox.panX = nextX;
      state.lightbox.panY = nextY;
      updateLightboxTransform();
    });
    window.addEventListener('mouseup', function () {
      if (state.lightbox.dragging) {
        state.lightbox.dragging = false;
        lightboxImageBoxEl.classList.remove('is-dragging');
      }
    });
    lightboxImageBoxEl.addEventListener('click', function () {
      if (state.lightbox.didDrag) {
        state.lightbox.didDrag = false;
        return;
      }
      state.lightbox.zoomed = !state.lightbox.zoomed;
      if (!state.lightbox.zoomed) {
        state.lightbox.panX = 0;
        state.lightbox.panY = 0;
      }
      updateLightboxTransform();
    });
  }

  window.addEventListener('keydown', function (e) {
    if (lightboxEl.hidden) return;
    var len = state.lightbox.photos.length;
    if (e.key === 'Escape') {
      closeLightbox();
    } else if (e.key === 'ArrowLeft' && len > 1 && state.lightbox.index !== null) {
      state.lightbox.index = (state.lightbox.index - 1 + len) % len;
      renderLightboxSlide();
    } else if (e.key === 'ArrowRight' && len > 1 && state.lightbox.index !== null) {
      state.lightbox.index = (state.lightbox.index + 1) % len;
      renderLightboxSlide();
    } else if (e.key === '+' || e.key === '=') {
      state.lightbox.zoomed = true;
      updateLightboxTransform();
    } else if (e.key === '-') {
      state.lightbox.zoomed = false;
      state.lightbox.panX = 0;
      state.lightbox.panY = 0;
      updateLightboxTransform();
    }
  });

  window.addEventListener('hashchange', function () {
    var next = parseRouteFromHash();
    performDissolveTransition(next, false);
  });

  /* Initial Render */
  renderFooterLinks();
  renderCurrentRoute();
})();
