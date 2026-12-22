/* The two pages share one layout. The portfolio combines the site configuration with standalone projects. */
(function () {
  'use strict';
  const site = window.STRATA_SITE;
  if (!site || !site.profile || !Array.isArray(site.works)) return;

  const byId = id => document.getElementById(id);
  const english = document.documentElement.lang === 'en';
  const tr = (zh, en) => english ? en : zh;
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function optional(id, text) {
    const node = byId(id);
    node.textContent = text || '';
    node.hidden = !text;
  }
  function populateList(id, values) {
    const list = byId(id);
    (values || []).forEach(value => list.append(element('li', '', value)));
    list.parentElement.hidden = !list.childElementCount;
  }

  const profile = site.profile;
  byId('profile-name').textContent = byId('copyright-name').textContent = profile.name;
  optional('profile-affiliation', profile.affiliation);
  optional('profile-tagline', profile.tagline);
  optional('intro-title', profile.introTitle);
  optional('works-title', site.worksTitle || tr('代表性研究', 'Selected Research'));
  optional('works-intro', site.worksIntro);
  const avatar = byId('profile-avatar');
  if (profile.avatar) {
    avatar.addEventListener('error', () => {
      byId('avatar-wrap').hidden = true;
      byId('profile-monogram').hidden = false;
    });
    avatar.src = profile.avatar;
    byId('avatar-wrap').hidden = false;
    byId('profile-monogram').hidden = true;
  }
  const email = byId('profile-email');
  email.hidden = !profile.email;
  if (profile.email) {
    email.querySelector('span').textContent = profile.email;
    email.href = 'mailto:' + profile.email;
  }

  // Use a complete sentence for the short mobile bio, keeping the rest accessible.
  const intro = profile.intro || '';
  const cut = intro.indexOf(english ? '. ' : '。') + 1;
  optional('profile-intro', intro);
  if (cut > 0 && cut < intro.length) {
    const more = element('span', '', intro.slice(cut));
    more.id = 'intro-more';
    byId('profile-intro').textContent = intro.slice(0, cut);
    byId('profile-intro').append(more);
    const expand = byId('expand-bio');
    const mobile = window.matchMedia('(max-width: 700px)');
    function syncBio() {
      expand.hidden = !mobile.matches;
      more.hidden = mobile.matches && expand.getAttribute('aria-expanded') === 'false';
    }
    expand.addEventListener('click', () => {
      expand.setAttribute('aria-expanded', String(more.hidden));
      syncBio();
    });
    if (mobile.addEventListener) mobile.addEventListener('change', syncBio);
    else mobile.addListener(syncBio);
    syncBio();
  }

  populateList('research-list', profile.research);
  populateList('platform-list', profile.platforms);
  byId('background').hidden = byId('background-nav').hidden = byId('platform-block').hidden;
  if (site.publications && site.publications.length) {
    byId('three').hidden = byId('publication-nav').hidden = false;
    site.publications.forEach(paper => {
      const item = element('li');
      item.append(element('strong', '', paper.title));
      const meta = [paper.venue, paper.status].filter(Boolean).join(' · ');
      if (meta) item.append(element('p', '', meta));
      byId('publication-list').append(item);
    });
  }

  const dialog = byId('video-dialog');
  const video = byId('portfolio-video');
  const preview = byId('cover-preview');
  const direct = byId('video-direct');
  const fullscreen = byId('video-fullscreen');
  const closeButton = byId('video-close');
  let trigger;
  let playbackSession = 0;
  function message(text) { optional('video-status', text); }
  function openMedia(work, button, play) {
    const url = play ? work.video : work.cover;
    if (!dialog.showModal) {
      if (url) window.open(url, '_blank', 'noopener');
      return;
    }
    trigger = button;
    const session = ++playbackSession;
    const name = work.shortName || work.paper || work.title;
    byId('video-title').textContent = name;
    optional('video-paper', work.paper !== name ? work.paper : '');
    optional('video-meta', work.meta);
    optional('video-description', work.description);
    message('');
    video.hidden = !play;
    preview.hidden = play || !work.cover;
    if (!preview.hidden) {
      preview.alt = work.title || work.shortName;
      preview.src = work.cover;
    }
    byId('video-empty').hidden = !!work.video || !preview.hidden;
    byId('video-actions').hidden = !url;
    fullscreen.hidden = !play;
    direct.textContent = play ? tr('直接打开视频 ↗', 'Open video ↗') : tr('打开原图 ↗', 'Open full image ↗');
    if (url) direct.href = url;
    else direct.removeAttribute('href');
    dialog.showModal();
    document.body.classList.add('video-open');
    dialog.scrollTop = 0;
    closeButton.focus({ preventScroll: true });
    if (!play) return;
    video.poster = work.cover || '';
    video.src = work.video;
    video.load();
    const playing = video.play();
    if (playing) playing.catch(error => {
      if (dialog.open && session === playbackSession && error.name === 'NotAllowedError') {
        message(tr('请点击视频画面中的播放按钮。', 'Use the play button in the video to start playback.'));
      }
    });
  }
  closeButton.addEventListener('click', () => dialog.close());
  // Escape and native focus trapping are provided by <dialog>.
  dialog.addEventListener('close', () => {
    ++playbackSession;
    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.load();
    preview.removeAttribute('src');
    document.body.classList.remove('video-open');
    if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true });
  });
  function onBackdrop(event) {
    const rect = dialog.getBoundingClientRect();
    return event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom);
  }
  let outside = false;
  dialog.addEventListener('pointerdown', event => { outside = onBackdrop(event); });
  dialog.addEventListener('click', event => {
    if (outside && onBackdrop(event)) dialog.close();
    outside = false;
  });
  video.addEventListener('error', () => {
    if (!dialog.open || !video.getAttribute('src')) return;
    message(tr('视频暂时无法播放，可尝试直接打开。', 'Unable to play this video. Try opening it directly.'));
  });
  video.addEventListener('playing', () => message(''));
  fullscreen.addEventListener('click', async () => {
    try {
      if (video.requestFullscreen) return await video.requestFullscreen();
      if (video.webkitEnterFullscreen) return video.webkitEnterFullscreen();
    } catch { /* The platform may only support its own controls. */ }
    message(tr('请使用播放器自带的全屏按钮，或直接打开视频。', 'Use the player’s fullscreen button or open the video directly.'));
  });

  function mediaButton(work, className, play, label) {
    const button = element('button', className);
    button.type = 'button';
    button.setAttribute('aria-label', label + ' · ' + (work.shortName || work.paper || work.title));
    button.setAttribute('aria-controls', 'video-dialog');
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => openMedia(work, button, play));
    return button;
  }
  // Compact venue label in the gallery. The complete citation stays in the dialog.
  function citation(meta) {
    const node = element('p', 'work-meta');
    const [venue, status] = meta.split('·').map(value => value.trim());
    const match = venue.match(/\(([^)]+)\)(.*)$/);
    node.append(element('span', 'venue', match ? match[1] + match[2] : venue));
    if (status) {
      const state = element('span', 'state', status);
      state.classList.toggle('review', /在审|under review/i.test(status));
      node.append(state);
    }
    node.title = meta;
    return node;
  }
  const grid = byId('work-grid');
  const playLabel = tr('播放视频', 'Play video');
  const zoomLabel = tr('查看大图', 'View cover');
  // Standalone bilingual project with a dedicated page and a full-size cover.
  const wam = {
    paper: "How Should World Action Models Learn from Failure?",
    title: tr("WAM 后训练 · 失败恢复 · 非对称学习", "WAM Post-Training · Failure Recovery · Asymmetric Learning"),
    meta: tr("在研", "Research in progress"),
    description: tr(
      "世界模型可以从失败轨迹中学习预测动作后果，策略却需要避免重复错误动作。我们研究如何通过梯度投影与样本权重退火，让机器人学会在失误后恢复操作。",
      "How can a world action model learn what went wrong without repeating the mistake? We study how gradient projection and sample weight annealing can help robots recover from failed attempts."
    ),
    cover: "images/IMG/wam-failure.webp",
    project: tr("wam-failure/", "wam-failure/index-en.html")
  };
  const works = site.works.slice();
  if (!works.some(work => work.paper === wam.paper)) {
    const anchor = works.findIndex(work => work.shortName === 'Beyond Parallel Rollouts');
    works.splice(anchor + 1, 0, wam);
  }
  works.forEach((work, index) => {
    const item = element('article', 'work-item');
    const name = work.shortName || work.paper || work.title;
    item.setAttribute('aria-label', name);
    const play = Boolean(work.video);
    const thumb = mediaButton(work, 'video-thumb', play, play ? playLabel : zoomLabel);
    thumb.append(element('span', 'cover-placeholder', name));
    if (work.cover) {
      const image = element('img');
      image.alt = '';
      image.loading = index < 2 ? 'eager' : 'lazy';
      image.decoding = 'async';
      image.addEventListener('error', () => { image.hidden = true; });
      image.src = work.cover;
      thumb.append(image);
    }

    const body = element('div', 'work-body');
    const heading = element('div', 'work-heading');
    const title = element('h3');
    if (work.project) {
      item.classList.add('has-project');
      const link = element('a', '', name);
      link.href = work.project;
      title.append(link);
    } else {
      title.textContent = name;
    }
    heading.append(title);
    const action = mediaButton(work, 'work-action', play, play ? playLabel : zoomLabel);
    action.append(element('span', play ? 'play-icon' : 'zoom-icon'), play ? playLabel : zoomLabel);
    if (play && work.cover) {
      const zoom = mediaButton(work, 'zoom', false, zoomLabel);
      zoom.title = zoomLabel;
      zoom.append(element('span', 'zoom-icon'));
      heading.append(action, zoom);
    } else {
      heading.append(action);
    }
    body.append(heading);
    if (work.meta || work.project) {
      const meta = work.meta ? citation(work.meta) : element('p', 'work-meta');
      if (work.project) {
        const link = element('a', 'project-link', tr('项目主页', 'Project page'));
        link.href = work.project;
        const arrow = element('span', '', ' →');
        arrow.setAttribute('aria-hidden', 'true');
        link.append(arrow);
        meta.append(link);
      }
      body.append(meta);
    }
    if (work.paper && work.paper !== name) {
      const title = work.paper.startsWith(name + ':') ? work.paper.slice(name.length + 1).trim() : work.paper;
      const line = element('p', 'paper-name', title);
      line.lang = 'en';
      body.append(line);
    }
    if (work.description) body.append(element('p', 'work-description', work.description));
    if (work.title) {
      const tags = element('ul', 'work-tags');
      work.title.split('·').map(tag => tag.trim()).filter(Boolean).forEach(tag => tags.append(element('li', '', tag)));
      body.append(tags);
    }
    item.append(thumb, body);
    grid.append(item);
  });

  const views = document.querySelector('.views');
  const buttons = views.querySelectorAll('button');
  function setView(view) {
    grid.dataset.view = view;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
  }
  views.hidden = false;
  buttons.forEach(button => button.addEventListener('click', () => setView(button.dataset.view)));

  // Fresh visits and reloads always start in list mode. Carry a manual
  // gallery selection across the language switch only, then discard it.
  const language = document.querySelector('.language-switch a');
  const switchKey = 'galleryForLanguageSwitch';
  try {
    const nextLanguage = sessionStorage.getItem(switchKey);
    sessionStorage.removeItem(switchKey);
    if (nextLanguage === document.documentElement.lang) setView('gallery');
  } catch { /* Storage is optional. */ }
  language.addEventListener('click', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (grid.dataset.view !== 'gallery') return;
    try { sessionStorage.setItem(switchKey, language.hreflang); } catch { /* Local preview. */ }
  });
  language.hash = window.location.hash;
  const links = [...document.querySelectorAll('.profile-nav a:not([hidden])')];
  const sections = links.map(link => document.querySelector(link.hash));
  const header = byId('header');
  let active = -1;
  function syncNavigation() {
    const line = header.offsetHeight + 50;
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    let current = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= line || atEnd) current = i;
    });
    if (current === active) return;
    active = current;
    language.hash = current ? links[current].hash : '';
    links.forEach((link, i) => {
      if (i === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', syncNavigation, { passive: true });
  window.addEventListener('resize', syncNavigation);
  byId('config-error').hidden = true;
  syncNavigation();
})();
