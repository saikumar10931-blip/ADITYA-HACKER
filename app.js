(() => {
  'use strict';

  // Existing Aditya photo endpoints retained from the supplied website.
  const STUDENT_BASE_URL = 'https://info.aec.edu.in/adityacentral/StudentPhotos/';
  const EMPLOYEE_BASE_URL = 'https://info.aec.edu.in/aus/employeephotos/';
  const TOTAL_EMPLOYEES = 10000;

  const $ = (id) => document.getElementById(id);
  const state = { request: 0, lastFocused: null };

  // Matrix rain background. It is decorative and automatically slows on small screens.
  function startMatrix() {
    const canvas = $('matrixCanvas');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;
    const isSmallScreen = window.matchMedia('(max-width: 600px)').matches;
    const chars = 'アカサタナハマヤラワ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ$#@%';
    const fontSize = isSmallScreen ? 19 : 15;
    let columns = 0;
    let drops = [];
    let frame = 0;
    let width = 0;
    let height = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, isSmallScreen ? 1 : 1.25);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      columns = Math.ceil(width / fontSize);
      drops = Array.from({ length: columns }, () => Math.random() * (height / fontSize));
    }

    function draw() {
      if (document.hidden) { window.setTimeout(draw, 500); return; }
      frame += 1;
      if (frame % (isSmallScreen ? 5 : 2) === 0) {
        ctx.fillStyle = 'rgba(2, 7, 3, 0.11)';
        ctx.fillRect(0, 0, width, height);
        ctx.font = `${fontSize}px Share Tech Mono, monospace`;
        for (let i = 0; i < drops.length; i += 1) {
          const char = chars[Math.floor(Math.random() * chars.length)];
          ctx.fillStyle = Math.random() > 0.975 ? '#b7ffbe' : '#21a83d';
          ctx.fillText(char, i * fontSize, drops[i] * fontSize);
          if (drops[i] * fontSize > height && Math.random() > 0.975) drops[i] = 0;
          drops[i] += 0.7;
        }
      }
      window.setTimeout(draw, isSmallScreen ? 85 : 55);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });
    draw();
  }

  function setMode(mode) {
    const student = mode === 'student';
    $('btnStudentMode').classList.toggle('active', student);
    $('btnEmployeeMode').classList.toggle('active', !student);
    $('btnStudentMode').setAttribute('aria-selected', String(student));
    $('btnEmployeeMode').setAttribute('aria-selected', String(!student));
    $('studentSection').classList.toggle('active', student);
    $('employeeSection').classList.toggle('active', !student);
    $('studentSection').hidden = !student;
    $('employeeSection').hidden = student;
    // Avoid auto-focusing on mode changes: it unexpectedly opens the mobile keyboard.
  }

  function showIdle(target, type) {
    target.innerHTML = `<div class="idle-state"><span class="idle-icon">[ _ ]</span><p>AWAITING ${type} IDENTIFIER</p><small>ENTER AN ID TO RETRIEVE PHOTO</small></div>`;
  }

  function showLoading(target, id) {
    target.innerHTML = `<div class="loading-state" role="status">&gt; QUERYING DATABASE FOR ${escapeHtml(id)}...</div>`;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  }

  function lookupPhoto({ id, type, url, target }) {
    const requestId = ++state.request;
    showLoading(target, id);
    const img = new Image();
    img.alt = `${type} photo ${id}`;
    img.onload = () => {
      if (requestId !== state.request) return;
      target.innerHTML = `
        <article class="photo-result">
          <div class="photo-frame"><img src="${url}" alt="${escapeHtml(type)} photo ${escapeHtml(id)}"></div>
          <div class="result-id">${escapeHtml(type.toUpperCase())} // ${escapeHtml(id)}</div>
          <div class="result-meta">PHOTO RECORD RETRIEVED</div>
          <button class="expand-button" type="button" id="expandPhoto">[ VIEW FULLSCREEN ]</button>
        </article>`;
      $('expandPhoto').addEventListener('click', () => openLightbox(url, `${type.toUpperCase()} // ${id}`));
      target.querySelector('.photo-frame').addEventListener('click', () => openLightbox(url, `${type.toUpperCase()} // ${id}`));
    };
    img.onerror = () => {
      if (requestId !== state.request) return;
      target.innerHTML = `<div class="error-state"><strong>[ RECORD NOT FOUND ]</strong>NO PHOTO WAS RETURNED FOR ${escapeHtml(id)}.<br>CHECK THE ID AND TRY AGAIN.</div>`;
    };
    img.src = url;
  }

  function openLightbox(url, caption) {
    state.lastFocused = document.activeElement;
    $('lightboxImg').src = url;
    $('lightboxCaption').textContent = caption;
    $('lightboxModal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    $('lightboxClose').focus();
  }

  function closeLightbox() {
    $('lightboxModal').classList.add('hidden');
    $('lightboxImg').removeAttribute('src');
    document.body.style.overflow = '';
    if (state.lastFocused && typeof state.lastFocused.focus === 'function') state.lastFocused.focus();
  }

  $('btnStudentMode').addEventListener('click', () => setMode('student'));
  $('btnEmployeeMode').addEventListener('click', () => setMode('employee'));

  $('studentForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const pin = $('studentPinInput').value.trim().toUpperCase();
    if (!pin) return;
    lookupPhoto({ id: pin, type: 'student', url: `${STUDENT_BASE_URL}${encodeURIComponent(pin)}.jpg`, target: $('studentResultArea') });
  });

  $('employeeForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const raw = $('employeeIdInput').value.trim();
    const id = Number(raw);
    if (!raw || !Number.isInteger(id) || id < 1 || id > TOTAL_EMPLOYEES) {
      $('employeeResultArea').innerHTML = `<div class="error-state"><strong>[ INVALID EMPLOYEE ID ]</strong>ENTER A WHOLE NUMBER BETWEEN 1 AND ${TOTAL_EMPLOYEES.toLocaleString('en-IN')}.</div>`;
      return;
    }
    lookupPhoto({ id: String(id), type: 'employee', url: `${EMPLOYEE_BASE_URL}${id}.jpg`, target: $('employeeResultArea') });
  });

  $('lightboxClose').addEventListener('click', closeLightbox);
  $('lightboxModal').addEventListener('click', (event) => {
    if (event.target === $('lightboxModal')) closeLightbox();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !$('lightboxModal').classList.contains('hidden')) closeLightbox();
  });

  startMatrix();
})();
