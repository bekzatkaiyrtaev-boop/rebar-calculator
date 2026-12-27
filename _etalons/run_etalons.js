// Прогон эталонных примеров: node _etalons/run_etalons.js  (из корня проекта)
// Берёт функции расчёта прямо из страниц (по маркерам в тексте) и сравнивает
// 1) с числами, посчитанными вручную (см. ETALONY.md),
// 2) с независимой «учебной» реализацией формул СП РК EN 1992-1-1 (ref* ниже).
// Если страница изменила маркеры/названия функций — прогон скажет, что не нашёл их.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const TF = 9.80665; // тс -> кН (как в prodavlivanie-fundament.html)
let fails = 0, total = 0;

function check(name, got, want, tol) {
  total++;
  const abs = Math.abs(got - want);
  const ok = abs <= tol * Math.max(1, Math.abs(want));
  if (!ok) fails++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}: получено ${got.toFixed(4)}, ожидалось ${want.toFixed(4)} (допуск ${(tol * 100).toFixed(1)} %)`);
}

function sliceBetween(text, a, b) {
  const i = text.indexOf(a), j = text.indexOf(b, i + 1);
  if (i < 0 || j < 0) throw new Error(`Не найдены маркеры «${a}» … «${b}» — страница изменилась, обновите run_etalons.js`);
  return text.slice(i, j);
}

// ---------- независимая реализация EC2 §6.4 (внутренняя колонна, фундамент) ----------
function refInternal({ c, B, d, Nkn, fck, rho, a }) {
  const p = Nkn / ((B / 1000) ** 2);                       // кПа, нетто-отпор
  const u = 4 * c + 2 * Math.PI * a;                       // мм
  const A = c * c + 4 * c * a + Math.PI * a * a;           // мм2
  const Vred = Nkn - p * A / 1e6;                          // кН
  const vEd = Vred * 1000 / (u * d);                       // МПа, β = 1 при M = 0
  const k = Math.min(1 + Math.sqrt(200 / d), 2);
  const vRdc = Math.max(0.12 * k * Math.cbrt(100 * rho * fck), 0.035 * Math.pow(k, 1.5) * Math.sqrt(fck));
  return vEd / (vRdc * 2 * d / a);
}
function refGoverning(args) {
  let best = 0, bestA = 0;
  for (let i = 4; i <= 40; i++) {
    const a = 2 * args.d * i / 40;
    const util = refInternal({ ...args, a });
    if (util > best) { best = util; bestA = a; }
  }
  return { util: best, a: bestA };
}

// =============== 1. prodavlivanie-fundament.html ===============
{
  const html = fs.readFileSync(path.join(root, 'prodavlivanie-fundament.html'), 'utf8');
  const src = sliceBetween(html, 'function parseRuNumber', '/* ==== Обвязка интерфейса');
  const { calculatePunching, getVRdMax, getBeta } = new Function(src + '\nreturn {calculatePunching, getVRdMax, getBeta};')();
  console.log('\n--- prodavlivanie-fundament.html ---');

  // 1.1 vRd,max для C25/30: 0,5·0,54·0,85·25/1,5 = 3,825 МПа
  check('vRd,max C25/30, МПа', getVRdMax(25), 3.825, 0.001);

  // 1.2 внутренняя колонна, M = 0: три случая (ρ = 0,2 %, C25/30, p = N/B²)
  const cases = [
    { c: 300, B: 2000, d: 298, Ntf: 110, wantUtil: 1.13, wantA: 1.15 },
    { c: 300, B: 1600, d: 248, Ntf: 90, wantUtil: 1.09, wantA: 1.10 },
    { c: 400, B: 2400, d: 348, Ntf: 140, wantUtil: 1.05, wantA: 1.15 },
  ];
  for (const t of cases) {
    const N = t.Ntf * TF;
    const r = calculatePunching({
      c1: t.c, c2: t.c, position: 'internal', towardInterior: true,
      p: N / ((t.B / 1000) ** 2), d: t.d, fck: 25, N, Mx: 0, My: 0,
      rholx: 0.002, rholy: 0.002, fykPlate: 500, betaMethod: 'formula', manualBeta: 1, u1Override: NaN,
    });
    const ref = refGoverning({ c: t.c, B: t.B, d: t.d, Nkn: N, fck: 25, rho: 0.002 });
    const util = r.critical.vEd / r.vRdc;
    check(`c=${t.c} B=${t.B} d=${t.d} N=${t.Ntf} тс: использование (страница)`, util, t.wantUtil, 0.01);
    check(`  то же, независимая реализация`, ref.util, util, 0.001);
    check(`  критический a/d`, r.critical.r / t.d, t.wantA, 0.03);
  }

  // 1.3 β крайней/угловой колонны (c = 400, d = 200, M = 0): u1/u1*
  //   край:  u1 = 2·400+400+π·400 = 2456,6; u1* = 400+2·200+2π·200 = 2056,6  → 1,1945
  //   угол:  u1 = 400+400+π/2·400 = 1428,3; u1* = 200+200+π·200 = 1028,3     → 1,3890
  const edge = getBeta({ position: 'edge', c1: 400, c2: 400, d: 200, u1: 2456.637, ex: 0, ey: 0, towardInterior: true });
  const corner = getBeta({ position: 'corner', c1: 400, c2: 400, d: 200, u1: 1428.319, ex: 0, ey: 0, towardInterior: true });
  check('β крайней колонны, M = 0', edge.beta, 1.1945, 0.002);
  check('β угловой колонны, M = 0', corner.beta, 1.3890, 0.002);
  // знак момента не должен влиять на β
  const e1 = getBeta({ position: 'edge', c1: 400, c2: 400, d: 200, u1: 2456.637, ex: 0, ey: 100, towardInterior: true });
  const e2 = getBeta({ position: 'edge', c1: 400, c2: 400, d: 200, u1: 2456.637, ex: 0, ey: -100, towardInterior: true });
  check('β крайней колонны: +e и −e одинаковы', e1.beta, e2.beta, 1e-9);
}

// =============== 2. fundament-pod-kolonnu.js ===============
{
  const js = fs.readFileSync(path.join(root, 'fundament-pod-kolonnu.js'), 'utf8');
  const src = sliceBetween(js, '// ==================== ПРОДАВЛИВАНИЕ', '// ==================== ВАЛИДАЦИЯ');
  const { calculatePunching, getBeta } = new Function('function clamp(x,lo,hi){return Math.max(lo,Math.min(hi,x));}\n' + src + '\nreturn {calculatePunching, getBeta};')();
  console.log('\n--- fundament-pod-kolonnu.js ---');
  const G = 9.81;
  const rho = (dia, sp, d) => Math.PI * dia * dia / 4 * (1000 / sp) / (1000 * d);

  function run(N_tf, B, L, hf, Mx, My, c1, c2) {
    const cover = 50, dia = 12, sp = 200;
    const dx = hf - cover - dia / 2, dy = hf - cover - dia - dia / 2, d = (dx + dy) / 2;
    const sig = N_tf / (B * L / 1e6);
    return {
      d, r: calculatePunching({
        c1, c2, p: sig * G, d, fck: 25, N: N_tf * G, Mx: Mx * G, My: My * G,
        rholx: rho(dia, sp, dx), rholy: rho(dia, sp, dy), fykPlate: 500, footingAreaMm2: B * L,
      }),
    };
  }

  // 2.1 симметрия: для квадратной колонны Mx и My дают одинаковый результат
  const a = run(60, 1800, 1800, 500, 5, 0, 400, 400), b = run(60, 1800, 1800, 500, 0, 5, 400, 400);
  check('квадратная колонна: Mx=5 и My=5 дают одинаковое использование', a.r.vEdCrit / a.r.vRdc, b.r.vEdCrit / b.r.vRdc, 1e-9);

  // 2.2 вытянутая колонна 300×900 (c1 = 300 вдоль B, c2 = 900 вдоль L), d = 200 мм (a = 400), u1 = 2·1200+2π·400 = 4913,3:
  //     момент вдоль короткой стороны (Mx, e1 = 100 мм): k = 0,45 (c1/c2 → 0,5), W1 = 2 051 991 → β = 1,1077
  //     момент вдоль длинной стороны (My, e2 = 100 мм):  k = 0,80 (c/c = 3),  W1 = 2 685 973 → β = 1,1463
  const bx = getBeta(300, 900, 200, 4913.274, 100, 0, 400);
  const by = getBeta(300, 900, 200, 4913.274, 0, 100, 400);
  check('β (6.39), 300×900, момент вдоль c1 (Mx)', bx.beta, 1.1077, 0.001);
  check('β (6.39), 300×900, момент вдоль c2 (My)', by.beta, 1.1463, 0.001);

  // 2.3 при M = 0 β = 1 и совпадение с независимой реализацией (внутренний периметр, подошва с запасом по размерам)
  const z = run(110, 3000, 3000, 400, 0, 0, 300, 300);
  const refZ = refGoverning({ c: 300, B: 3000, d: z.d, Nkn: 110 * G, fck: 25, rho: 0.002 });
  // ρl в этом примере не 0,2 % — пересчитываем независимую реализацию с фактическим ρ ядра
  const rhoReal = z.r.rhol;
  const refZ2 = refGoverning({ c: 300, B: 3000, d: z.d, Nkn: 110 * G, fck: 25, rho: rhoReal });
  check('c=300 B=3000 hf=400 N=110 тс, M=0: использование (страница vs независимая реализация)',
        z.r.vEdCrit / z.r.vRdc, refZ2.util, 0.001);
  void refZ;

  // 2.4 vRd,max C25/30 (αcc = 0,85)
  check('vRd,max C25/30, МПа', z.r.vRdMax, 3.825, 0.001);
}

console.log(`\nИтог: ${total - fails} из ${total} проверок пройдено${fails ? `, ПРОВАЛЕНО: ${fails}` : ''}.`);
process.exit(fails ? 1 : 0);
