/* ═══════════════════════════════════════════════════════════════
   Новогоднее оформление сайта PSD PRO
   Подключается из site-header.js. Ничего не нужно включать вручную:
     • включается само в период NY_FROM … NY_TO (по умолчанию 15 декабря — 15 января);
     • после праздников выключается само;
     • посетитель может отключить кнопкой «❄» (запоминается в браузере);
     • для людей с включённым «уменьшением движения» в системе снег не падает;
     • на печать не влияет, клики не перехватывает.
   Предпросмотр вне периода: добавьте к адресу страницы ?newyear=1 (или ?newyear=0 — выключить).
   ═══════════════════════════════════════════════════════════════ */
(function () {
  const NY_FROM = [11, 15];   // [месяц 1–12, день] — начало
  const NY_TO   = [1, 15];    // конец (включительно, в следующем году)

  const qs = new URLSearchParams(location.search).get('newyear');
  const now = new Date(), y = now.getFullYear();
  const from = new Date(y, NY_FROM[0] - 1, NY_FROM[1]);
  const to   = new Date(y, NY_TO[0] - 1, NY_TO[1], 23, 59, 59);
  const inSeason = now >= from || now <= to;           // период пересекает границу года
  let off = false;
  try { off = localStorage.getItem('psdpro-newyear-off') === '1'; } catch (e) {}

  if (qs === '0') return;
  if (qs !== '1' && !inSeason) return;
  if (document.documentElement.classList.contains('embedded')) return;   // встроенные окна (калькулятор во всплывающем окне)

  const header = document.querySelector('.site-header');
  if (!header) return;

  /* ── Стили ── */
  const st = document.createElement('style');
  st.textContent = `
  .ny-garland{position:absolute;left:0;right:0;top:0;height:34px;pointer-events:none;z-index:5;overflow:hidden;border-radius:14px 14px 0 0;}
  .ny-garland svg{display:block;width:100%;height:34px;}
  .ny-bulb{animation:nyBlink 2.4s ease-in-out infinite;}
  .ny-bulb:nth-child(3n+1){animation-delay:-.8s}.ny-bulb:nth-child(3n+2){animation-delay:-1.6s}
  @keyframes nyBlink{0%,100%{opacity:1}50%{opacity:.35}}
  /* Ёлка в пустом поле слева от логотипа, надпись — под ней. На узких экранах (<=640px) — по центру под шапкой. */
  .ny-tree{position:absolute;left:1.8%;top:34px;width:19%;z-index:6;pointer-events:none;text-align:center;}
  .ny-tree svg{display:block;width:100%;height:auto;max-height:166px;margin:0 auto;filter:drop-shadow(0 3px 6px rgba(0,0,0,.45));}
  .ny-star{animation:nyStar 2.8s ease-in-out infinite;transform-origin:50px 10px;transform-box:view-box;}
  @keyframes nyStar{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.78;transform:scale(1.1)}}
  .ny-greet{display:inline-block;margin-top:4px;background:linear-gradient(90deg,#b91c1c,#dc2626);color:#fff;
    font:700 11.5px/1.25 'Segoe UI',Inter,sans-serif;letter-spacing:.3px;padding:5px 10px;border-radius:12px;
    border:1px solid rgba(255,255,255,.35);box-shadow:0 4px 14px rgba(0,0,0,.4);}
  /* Снеговик в пустом поле справа от логотипа */
  .ny-snowman{position:absolute;right:4.5%;top:58px;width:14.5%;z-index:6;pointer-events:none;}
  .ny-snowman svg{display:block;width:100%;height:auto;max-height:158px;margin:0 auto;filter:drop-shadow(0 3px 6px rgba(0,0,0,.45));}
  .ny-spark{animation:nySpark 2.2s ease-in-out infinite;transform-box:fill-box;transform-origin:center;}
  .ny-spark:nth-of-type(2){animation-delay:-.7s}.ny-spark:nth-of-type(3){animation-delay:-1.4s}
  @keyframes nySpark{0%,100%{opacity:.25;transform:scale(.6)}50%{opacity:1;transform:scale(1.1)}}
  /* Компактный режим (шапка уже ~940 px): ёлка и снеговик рядом по центру под меню — не перекрывают кнопки. Класс ставит JS по ширине шапки. */
  .ny-compact .ny-tree, .ny-compact .ny-snowman{position:static;display:inline-block;vertical-align:bottom;margin:8px 10px 0;}
  .ny-compact .ny-tree{width:118px;}
  .ny-compact .ny-tree svg{max-height:112px;}
  .ny-compact .ny-snowman{width:96px;}
  .ny-compact .ny-snowman svg{max-height:112px;}
  .ny-compact .ny-greet{font-size:11px;}
  @media (max-width:420px){ .ny-compact .ny-tree{width:104px;} .ny-compact .ny-snowman{width:84px;} }
  .ny-toggle{position:absolute;right:10px;bottom:8px;z-index:7;width:30px;height:30px;border-radius:50%;
    border:1px solid rgba(147,197,253,.5);background:rgba(15,23,42,.7);color:#bfdbfe;font-size:15px;line-height:1;cursor:pointer;opacity:.8;}
  .ny-toggle:hover{opacity:1;border-color:#93c5fd;}
  #ny-snow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:900;}
  html.ny-off .ny-garland, html.ny-off .ny-tree, html.ny-off .ny-snowman, html.ny-off #ny-snow{display:none!important;}
  @media print{ .ny-garland,.ny-tree,.ny-snowman,.ny-toggle,#ny-snow{display:none!important;} }
  `;
  document.head.appendChild(st);

  /* ── Гирлянда: провисающая нить и разноцветные лампочки ── */
  const colors = ['#ef4444', '#fbbf24', '#22c55e', '#3b82f6', '#f472b6'];
  const W = 960, N = 24;
  let bulbs = '', wire = 'M0,4';
  for (let i = 0; i <= N; i++) {
    const x = (W / N) * i;
    const sag = Math.sin((i % 4) / 4 * Math.PI) * 14;          // 6 провисающих «дуг» по 4 лампочки
    const yy = 5 + sag;
    wire += ` L${x.toFixed(1)},${yy.toFixed(1)}`;
    bulbs += `<g class="ny-bulb"><rect x="${(x - 1.5).toFixed(1)}" y="${yy.toFixed(1)}" width="3" height="4" fill="#475569"/>` +
             `<ellipse cx="${x.toFixed(1)}" cy="${(yy + 9).toFixed(1)}" rx="4" ry="5.5" fill="${colors[i % colors.length]}"/></g>`;
  }
  const garland = document.createElement('div');
  garland.className = 'ny-garland';
  garland.innerHTML = `<svg viewBox="0 0 ${W} 34" preserveAspectRatio="none" aria-hidden="true">` +
    `<path d="${wire}" fill="none" stroke="#334155" stroke-width="1.4"/>${bulbs}</svg>`;
  header.appendChild(garland);

  /* ── Ёлка: пушистые ярусы с «лапами», снег на ветвях, золотая гирлянда, блестящие шары, звезда, сугроб и подарки ── */
  // Ярус: вершина (50, top), основание шириной 2·hw на высоте bot, нижний край — «лапы» (n дуг)
  const tier = (top, bot, hw, n) => {
    const x0 = 50 - hw, step = (2 * hw) / n, drop = 5.2;
    let edge = '', snow = `M${x0},${bot}`;
    for (let i = 0; i < n; i++) {
      const xa = x0 + step * i, xb = xa + step;
      edge += ` Q${(xa + xb) / 2},${bot + drop} ${xb},${bot}`;
      snow += ` Q${(xa + xb) / 2},${bot + drop} ${xb},${bot}`;
    }
    const body = `M50,${top} Q${50 - hw * 0.62},${top + (bot - top) * 0.52} ${x0},${bot}${edge} Q${50 + hw * 0.62},${top + (bot - top) * 0.52} 50,${top} Z`;
    return { body, snow };
  };
  const t1 = tier(14, 46, 22, 4), t2 = tier(32, 74, 31, 5), t3 = tier(54, 104, 42, 6);
  const tierSvg = ([t, fill]) =>
    `<path d="${t.body}" fill="${fill}"/>` +
    `<path d="${t.body}" fill="url(#nyShade)"/>` +
    `<path d="${t.snow}" fill="none" stroke="#f8fafc" stroke-width="2.4" stroke-linecap="round" stroke-opacity=".92"/>`;
  // Спиральная золотая гирлянда
  const swag = `<path d="M33,40 Q50,49 67,38 M24,66 Q50,80 76,64 M16,96 Q50,113 84,94" fill="none" stroke="#fde68a" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="0.1 3.2"/>`;
  const ballColors = ['#ef4444', '#fbbf24', '#3b82f6', '#f472b6', '#a855f7', '#22d3ee'];
  const ballPos = [[42,43],[58,42],[34,67],[50,73],[66,68],[26,95],[44,100],[60,96],[76,93],[38,84]];
  const balls = ballPos.map(([x, yy], i) => {
    const c = ballColors[i % ballColors.length];
    return `<g class="ny-bulb"><circle cx="${x}" cy="${yy}" r="3.4" fill="${c}"/><circle cx="${x - 1}" cy="${yy - 1.1}" r="1" fill="#fff" fill-opacity=".75"/></g>`;
  }).join('');
  const tree = document.createElement('div');
  tree.className = 'ny-tree';
  tree.innerHTML = `
    <svg viewBox="0 0 100 126" aria-hidden="true">
      <defs>
        <linearGradient id="nyShade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#052e16" stop-opacity=".55"/><stop offset=".45" stop-color="#bbf7d0" stop-opacity=".16"/><stop offset="1" stop-color="#052e16" stop-opacity=".5"/>
        </linearGradient>
        <radialGradient id="nyGlow"><stop offset="0" stop-color="#fef08a" stop-opacity=".95"/><stop offset="1" stop-color="#fde047" stop-opacity="0"/></radialGradient>
      </defs>
      <ellipse cx="50" cy="118" rx="44" ry="6.5" fill="#e2e8f0" fill-opacity=".92"/>
      <ellipse cx="50" cy="116" rx="36" ry="4.5" fill="#fff"/>
      <rect x="45" y="104" width="10" height="12" rx="1.5" fill="#78350f"/>
      ${tierSvg([t3, '#15803d'])}${tierSvg([t2, '#16a34a'])}${tierSvg([t1, '#22c55e'])}
      ${swag}${balls}
      <circle class="ny-star" cx="50" cy="10" r="12" fill="url(#nyGlow)"/>
      <polygon class="ny-star" points="50,2 52.8,8.4 59.5,8.9 54.4,13.2 56.1,19.8 50,16.2 43.9,19.8 45.6,13.2 40.5,8.9 47.2,8.4" fill="#fde047" stroke="#f59e0b" stroke-width=".6"/>
      <g><rect x="15" y="109" width="15" height="11" rx="1" fill="#3b82f6"/><rect x="21.3" y="109" width="2.4" height="11" fill="#fde047"/><rect x="15" y="113.4" width="15" height="2.2" fill="#fde047"/>
         <path d="M22.5,109 q-4,-5 -6.5,-1.5 q2.5,2.4 6.5,1.5 q4,0.9 6.5,-1.5 q-2.5,-3.5 -6.5,1.5z" fill="#fde047"/></g>
      <g><rect x="71" y="111" width="17" height="9" rx="1" fill="#ef4444"/><rect x="78.4" y="111" width="2.4" height="9" fill="#fef9c3"/>
         <path d="M79.6,111 q-3.6,-4.4 -6,-1.2 q2.3,2.2 6,1.2 q3.7,1 6,-1.2 q-2.4,-3.2 -6,1.2z" fill="#fef9c3"/></g>
      <g fill="#fff" fill-opacity=".9"><circle cx="12" cy="40" r="1"/><circle cx="90" cy="52" r="1.1"/><circle cx="8" cy="78" r=".9"/><circle cx="94" cy="86" r=".9"/></g>
    </svg>
    <div class="ny-greet">С Новым ${y + (now.getMonth() === 0 ? 0 : 1)} годом!</div>`;
  header.appendChild(tree);

  /* ── Снеговик: три снежных кома, красный колпак с помпоном, полосатый шарфик, морковный нос, ветки-руки ── */
  const snowman = document.createElement('div');
  snowman.className = 'ny-snowman';
  snowman.innerHTML = `
    <svg viewBox="0 0 100 150" aria-hidden="true">
      <defs>
        <radialGradient id="nySnow" cx=".35" cy=".3" r=".85">
          <stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#e2ecff"/><stop offset="1" stop-color="#9db4dc"/>
        </radialGradient>
      </defs>
      <ellipse cx="50" cy="141" rx="42" ry="6.5" fill="#e2e8f0" fill-opacity=".92"/>
      <ellipse cx="50" cy="139" rx="34" ry="4.4" fill="#fff"/>
      <path d="M31,74 L9,57 M16,62 L11,53 M16,62 L7,64" stroke="#78350f" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <path d="M69,74 L91,59 M84,63 L90,54 M84,63 L93,66" stroke="#78350f" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <circle cx="50" cy="113" r="27" fill="url(#nySnow)"/>
      <circle cx="50" cy="73" r="20.5" fill="url(#nySnow)"/>
      <circle cx="50" cy="42" r="16" fill="url(#nySnow)"/>
      <circle cx="50" cy="82" r="2.3" fill="#1e293b"/><circle cx="50" cy="93" r="2.3" fill="#1e293b"/><circle cx="50" cy="104" r="2.6" fill="#1e293b"/>
      <circle cx="44" cy="40" r="2" fill="#0f172a"/><circle cx="56" cy="40" r="2" fill="#0f172a"/>
      <circle cx="44.6" cy="39.3" r=".6" fill="#fff"/><circle cx="56.6" cy="39.3" r=".6" fill="#fff"/>
      <polygon points="50,43.5 66,47 50,49.2" fill="#f97316"/><polygon points="50,43.5 66,47 50,46" fill="#fb923c"/>
      <g fill="#0f172a"><circle cx="42" cy="50.4" r="1.1"/><circle cx="45.4" cy="53" r="1.1"/><circle cx="50" cy="54" r="1.1"/><circle cx="54.6" cy="53" r="1.1"/><circle cx="58" cy="50.4" r="1.1"/></g>
      <circle cx="40" cy="46.5" r="2.6" fill="#fb7185" fill-opacity=".45"/><circle cx="60" cy="46.5" r="2.6" fill="#fb7185" fill-opacity=".45"/>
      <path d="M33,25 Q36,4 58,2 Q54,12 68,27 Q50,22 33,25 Z" fill="#dc2626"/>
      <path d="M33,25 Q36,4 58,2 Q54,12 68,27 Q50,22 33,25 Z" fill="url(#nyShade)" opacity=".5"/>
      <path d="M30,26 Q50,19 71,27 L70,33 Q50,28 31,33 Z" fill="#f8fafc"/>
      <circle cx="59" cy="4" r="5" fill="#fff"/>
      <path d="M33,57 Q50,67 67,57 L69,65 Q50,75 31,65 Z" fill="#dc2626"/>
      <path d="M38,60 l2,7 M46,64 l1.4,7 M54,64 l-1.4,7 M62,60 l-2,7" stroke="#fef9c3" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M58,68 L67,68 L69,92 L61,94 Z" fill="#dc2626"/><path d="M58.6,76 L67.6,76 M59.2,84 L68.4,84" stroke="#fef9c3" stroke-width="2.2"/>
      <g fill="#fde047"><path class="ny-spark" d="M10,26 l1.6,4.4 4.4,1.6 -4.4,1.6 -1.6,4.4 -1.6,-4.4 -4.4,-1.6 4.4,-1.6z"/>
        <path class="ny-spark" d="M90,30 l1.3,3.5 3.5,1.3 -3.5,1.3 -1.3,3.5 -1.3,-3.5 -3.5,-1.3 3.5,-1.3z"/>
        <path class="ny-spark" d="M88,100 l1.2,3.2 3.2,1.2 -3.2,1.2 -1.2,3.2 -1.2,-3.2 -3.2,-1.2 3.2,-1.2z"/></g>
    </svg>`;
  header.appendChild(snowman);

  // Компактный режим по ширине шапки
  const fit = () => header.classList.toggle('ny-compact', header.clientWidth < 940);
  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe(header); else window.addEventListener('resize', fit);

  /* ── Переключатель ── */
  const toggle = document.createElement('button');
  toggle.type = 'button'; toggle.className = 'ny-toggle'; toggle.textContent = '❄';
  toggle.title = 'Новогоднее оформление: вкл/выкл';
  toggle.setAttribute('aria-label', 'Включить или выключить новогоднее оформление');
  header.appendChild(toggle);
  const apply = () => document.documentElement.classList.toggle('ny-off', off);
  toggle.addEventListener('click', () => {
    off = !off; apply();
    try { localStorage.setItem('psdpro-newyear-off', off ? '1' : '0'); } catch (e) {}
    if (!off) startSnow(); else stopSnow();
  });
  apply();

  /* ── Снег: настоящие шестилучевые снежинки на лёгком canvas поверх страницы ──
     Несколько вариантов рисуются один раз в «заготовки» (offscreen canvas), дальше только drawImage. */
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let canvas, ctx, flakes = [], raf = 0, w = 0, h = 0, dpr = 1, sprites = [];

  // Одна снежинка: 6 лучей, на каждом по две пары веточек; вариант v меняет форму (с ромбиком в центре / с «лапками»)
  function makeSprite(size, variant) {
    const c = document.createElement('canvas');
    const px = Math.ceil(size * dpr);
    c.width = c.height = px;
    const g = c.getContext('2d');
    g.translate(px / 2, px / 2);
    const R = px / 2 - 1.5 * dpr;
    g.strokeStyle = '#fff'; g.fillStyle = '#fff';
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineWidth = Math.max(1, R * (variant === 1 ? 0.13 : 0.1));
    for (let i = 0; i < 6; i++) {
      g.save(); g.rotate(i * Math.PI / 3);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -R); g.stroke();                  // луч
      const br = (at, len) => {                                                    // пара веточек под 60° на расстоянии at от центра
        g.beginPath();
        g.moveTo(0, -R * at); g.lineTo(-R * len * 0.87, -R * at - R * len * 0.5);
        g.moveTo(0, -R * at); g.lineTo( R * len * 0.87, -R * at - R * len * 0.5);
        g.stroke();
      };
      br(0.52, 0.34); br(0.78, variant === 2 ? 0.2 : 0.26);
      if (variant === 1) { g.beginPath(); g.arc(0, -R, R * 0.09, 0, Math.PI * 2); g.fill(); }   // «бусинка» на конце луча
      g.restore();
    }
    if (variant === 2) { g.beginPath(); for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3; g.lineTo(Math.sin(an) * R * 0.22, -Math.cos(an) * R * 0.22); } g.closePath(); g.stroke(); }   // шестиугольник в центре
    return c;
  }
  function buildSprites() {
    sprites = [];
    [14, 20, 28].forEach(sz => [0, 1, 2].forEach(v => sprites.push({ img: makeSprite(sz, v), size: sz })));
  }
  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  function startSnow() {
    if (reduce || raf || off) return;
    if (!canvas) {
      canvas = document.createElement('canvas'); canvas.id = 'ny-snow'; canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas); ctx = canvas.getContext('2d');
      resize(); buildSprites();
      window.addEventListener('resize', () => { resize(); buildSprites(); });
      const count = Math.round(Math.min(46, Math.max(18, window.innerWidth / 30)));   // крупные снежинки — их нужно меньше; на телефонах ещё меньше
      for (let i = 0; i < count; i++) {
        const sp = sprites[Math.floor(Math.random() * sprites.length)];
        const k = 0.75 + Math.random() * 0.7;                                   // разброс размера
        flakes.push({
          sp, k, x: Math.random() * w, y: Math.random() * h,
          v: 0.35 + k * 0.45, a: Math.random() * Math.PI * 2, s: 0.004 + Math.random() * 0.01,
          rot: Math.random() * Math.PI * 2, rv: (Math.random() - 0.5) * 0.02, op: 0.55 + Math.random() * 0.4
        });
      }
    }
    const tick = () => {
      if (document.hidden) { raf = requestAnimationFrame(tick); return; }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const f of flakes) {
        f.y += f.v; f.a += f.s; f.x += Math.sin(f.a) * 0.5; f.rot += f.rv;
        const sz = f.sp.size * f.k;
        if (f.y > h + sz) { f.y = -sz; f.x = Math.random() * w; }
        ctx.setTransform(dpr, 0, 0, dpr, f.x * dpr, f.y * dpr);
        ctx.rotate(f.rot);
        ctx.globalAlpha = f.op;
        ctx.drawImage(f.sp.img, -sz / 2, -sz / 2, sz, sz);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  function stopSnow() { cancelAnimationFrame(raf); raf = 0; if (ctx) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); } }
  startSnow();
})();
