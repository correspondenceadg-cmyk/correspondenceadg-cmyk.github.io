
(function(){
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  /* ---------- boot terminal ---------- */
  (function boot(){
    var el = document.getElementById('boot'), lines = document.getElementById('boot-lines');
    if (!el) return;
    var seen = false; try { seen = sessionStorage.getItem('booted') === '1'; } catch(e){}
    if (reduced || seen) { el.remove(); return; }
    root.classList.add('booting');
    var seq = [
      {cmd:'whoami', out:'dean — software engineer', ok:false},
      {cmd:'ls ~/work', out:'missbullets  redaffair  xochi  toci  luvd1s  git-with-the-wind', ok:false},
      {cmd:'./portfolio --open', out:'ready.', ok:true}
    ];
    var done = false, timers = [];
    function stopTimers(){ timers.forEach(clearTimeout); timers = []; }
    function finish(){
      if (done) return; done = true; stopTimers();
      try { sessionStorage.setItem('booted','1'); } catch(e){}
      el.classList.add('gone'); root.classList.remove('booting');
      setTimeout(function(){ el.remove(); }, 500);
    }
    function skip(){
      if (done) return;
      lines.innerHTML = '';
      seq.forEach(function(s){
        var c = document.createElement('div'); c.className = 'boot-line cmd';
        c.innerHTML = '<span class="p">$</span> ' + s.cmd; lines.appendChild(c);
        var o = document.createElement('div'); o.className = 'boot-line out' + (s.ok ? ' ok' : '');
        o.textContent = s.out; lines.appendChild(o);
      });
      timers.push(setTimeout(finish, 220));
    }
    addEventListener('keydown', skip, {once:true});
    el.addEventListener('click', skip, {once:true});

    var activeLine = null, caret = null;
    function setCaret(line){
      if (caret) caret.remove();
      caret = document.createElement('span'); caret.className = 'boot-cursor'; line.appendChild(caret);
    }
    var si = 0;
    function nextCmd(){
      if (done) return;
      if (si >= seq.length) { timers.push(setTimeout(finish, 420)); return; }
      var s = seq[si];
      var c = document.createElement('div'); c.className = 'boot-line cmd';
      c.innerHTML = '<span class="p">$</span> ';
      lines.appendChild(c); activeLine = c; setCaret(c);
      var i = 0;
      (function typeCmd(){
        if (done) return;
        if (i <= s.cmd.length) {
          c.insertBefore(document.createTextNode(s.cmd[i-1] || ''), caret);
          if (i > 0 && s.cmd[i-1]) {}
          i++;
          if (i <= s.cmd.length) { timers.push(setTimeout(typeCmd, 26)); }
          else {
            if (caret) caret.remove();
            timers.push(setTimeout(function(){
              var o = document.createElement('div');
              o.className = 'boot-line out' + (s.ok ? ' ok' : '');
              o.textContent = s.out; lines.appendChild(o);
              si++; timers.push(setTimeout(nextCmd, 240));
            }, 260));
          }
        }
      })();
    }
    nextCmd();
  })();

  /* ---------- theme ---------- */
  var tbtn = document.getElementById('theme');
  var saved = null; try { saved = localStorage.getItem('theme'); } catch(e){}
  if (saved) root.dataset.theme = saved;
  function readAccent(){
    accent = getComputedStyle(root).getPropertyValue('--accent-rgb').trim() || accent;
  }
  tbtn.addEventListener('click', function(){
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch(e){}
    readAccent();
  });

  /* ---------- scroll progress + nav state ---------- */
  var bar = document.getElementById('progress'), nav = document.getElementById('nav');
  function onScroll(){
    var h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')';
    nav.classList.toggle('stuck', scrollY > 8);
  }
  addEventListener('scroll', onScroll, {passive:true});
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- reveal on scroll ---------- */
  var reveals = document.querySelectorAll('[data-r]');
  if (reduced || !('IntersectionObserver' in window)) {
    reveals.forEach(function(el){ el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, {rootMargin:'0px 0px -8% 0px', threshold:.08});
    reveals.forEach(function(el){ io.observe(el); });
  }

  /* ---------- active nav link ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav-links a'));
  var secs = ['work','about','contact'].map(function(id){ return document.getElementById(id); });
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (en.isIntersecting) {
          links.forEach(function(a){ a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id); });
        }
      });
    }, {rootMargin:'-45% 0px -50% 0px'});
    secs.forEach(function(s){ if (s) spy.observe(s); });
  }

  /* ---------- count-up stats ---------- */
  function fmt(n){ return n.toLocaleString('en-US'); }
  function runCount(el){
    var target = parseInt(el.dataset.count, 10), t0 = null, dur = 1400;
    if (reduced) { el.textContent = fmt(target); return; }
    function step(ts){
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(target * e));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var nums = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if (en.isIntersecting) { runCount(en.target); cio.unobserve(en.target); } });
    }, {threshold:.6});
    nums.forEach(function(n){ cio.observe(n); });
  } else { nums.forEach(runCount); }

  /* ---------- typing roles ---------- */
  var phrases = ['Android engineer.', 'back-end developer.', 'security-minded builder.'];
  var out = document.getElementById('typed');
  if (reduced || !out) {
    if (out) out.textContent = phrases[0];
  } else {
    var pi = 0, ci = 0, del = false;
    (function type(){
      var p = phrases[pi];
      out.textContent = p.slice(0, ci);
      if (!del && ci < p.length) { ci++; setTimeout(type, 62); }
      else if (!del) { del = true; setTimeout(type, 1700); }
      else if (ci > 0) { ci--; setTimeout(type, 28); }
      else { del = false; pi = (pi + 1) % phrases.length; setTimeout(type, 400); }
    })();
  }

  /* ---------- flip cards ---------- */
  var touch = window.matchMedia('(hover: none)').matches;
  document.querySelectorAll('.card').forEach(function(card){
    card.addEventListener('pointermove', function(e){
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
    if (touch) {
      card.addEventListener('click', function(e){
        if (e.target.closest('a')) return;
        card.classList.toggle('flipped');
      });
    }
    card.addEventListener('keydown', function(e){
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.classList.toggle('flipped'); }
    });
  });

  /* ---------- cursor blob ---------- */
  var blob = document.getElementById('blob');
  if (blob && !reduced && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var bx = innerWidth/2, by = innerHeight/2, tx = bx, ty = by, started = false;
    addEventListener('pointermove', function(e){
      tx = e.clientX; ty = e.clientY;
      if (!started) { started = true; bx = tx; by = ty; blob.classList.add('on'); }
    }, {passive:true});
    (function loop(){
      bx += (tx - bx) * 0.12; by += (ty - by) * 0.12;
      blob.style.transform = 'translate(' + (bx - 230) + 'px,' + (by - 230) + 'px)';
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- canvas node network ---------- */
  var cvs = document.getElementById('net'), ctx = cvs.getContext('2d');
  var W = 0, H = 0, pts = [], accent = '143,191,159', raf = null;
  readAccent();
  function size(){
    var dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cvs.width = W * dpr; cvs.height = H * dpr;
    cvs.style.width = W + 'px'; cvs.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
  }
  function seed(){
    var n = Math.max(18, Math.min(70, Math.round(W * H / 26000)));
    pts = [];
    for (var i = 0; i < n; i++) {
      pts.push({x: Math.random()*W, y: Math.random()*H,
        vx: (Math.random()-.5)*.22, vy: (Math.random()-.5)*.22,
        r: Math.random()*1.5 + .6});
    }
  }
  function frame(){
    ctx.clearRect(0, 0, W, H);
    var maxD = 130, i, j, p;
    for (i = 0; i < pts.length; i++) {
      p = pts[i];
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
      for (j = i + 1; j < pts.length; j++) {
        var q = pts[j], dx = p.x - q.x, dy = p.y - q.y, d = Math.sqrt(dx*dx + dy*dy);
        if (d < maxD) {
          ctx.strokeStyle = 'rgba(' + accent + ',' + (0.16 * (1 - d/maxD)).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
      }
    }
    for (i = 0; i < pts.length; i++) {
      p = pts[i];
      ctx.fillStyle = 'rgba(' + accent + ',.5)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }
  if (!reduced) {
    size();
    addEventListener('resize', size);
    document.addEventListener('visibilitychange', function(){
      if (document.hidden) { cancelAnimationFrame(raf); raf = null; }
      else if (!raf) raf = requestAnimationFrame(frame);
    });
    raf = requestAnimationFrame(frame);
  }

  document.getElementById('yr').textContent = new Date().getFullYear();
})();
