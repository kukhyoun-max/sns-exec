// 실장 요약 보드 계산(2026-11-27). 보드 서버 응답(D)을 받아 화면에 쓸 숫자만 만든다. 브라우저·node 둘 다 씀
(function (root) {
  const OWN = ['인스타그램', '유튜브', 'hong._.video'];
  const add = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const mx = (a, b) => a == null ? b : b == null ? a : Math.max(a, b);
  const views = it => { let v = null; for (let i = it.h.length - 1; i >= 0; i--) if (it.h[i]) { v = it.h[i][0]; break; } return it.L ? mx(it.L[0], v) : v; };
  // 뺄 것: 스토리·광고 집행·보관·인스타 과거 기록·유튜브 비공개
  const ok = it => OWN.includes(it.c) && it.t !== '스토리' && !it.ad && !it.arc && !it.x && !it.hid;
  function folSeries(D, ch) {
    if (ch === '유튜브') return (D.acct || []).filter(a => a.ch === '유튜브' && a.m && a.m['Channel total subscribers'] != null).map(a => [a.d, a.m['Channel total subscribers']]).sort((a, b) => a[0] < b[0] ? -1 : 1);
    return (D.fol || []).filter(r => r[1] === ch).map(r => [r[0], r[2]]);
  }
  function fol(D, ch, U) {
    const S = folSeries(D, ch); if (!S.length) return null;
    const now = S[S.length - 1], from = add(U, -30), past = S.find(r => r[0] >= from);
    return { now: now[1], d: past && past !== now ? now[1] - past[1] : null };
  }
  function model(D) {
    const U = D.updated, scopes = { '전체': OWN, '인스타그램': ['인스타그램'], '유튜브': ['유튜브'], 'hong._.video': ['hong._.video'] };
    const all = D.items.filter(ok), out = { updated: U, arcN: D.items.filter(it => OWN.includes(it.c) && it.arc).length, sc: {} };
    // 비교는 직전 3개월(2026-12-04 담당자 「3개월로」): 작년 같은 기간은 1년 동안 쌓인 조회라 올해가 크게 불리하게 나옴
    const curF = add(U, -89), prevT = add(U, -90), prevF = add(U, -179);
    const months = []; { const [y, m] = U.split('-').map(Number); for (let i = 11; i >= 0; i--) { const dt = new Date(Date.UTC(y, m - 1 - i, 1)); months.push(dt.toISOString().slice(0, 7)); } }
    Object.entries(scopes).forEach(([k, chs]) => {
      const L = all.filter(it => chs.includes(it.c));
      const inR = (f, t) => L.filter(it => it.d >= f && it.d <= t);
      const cur = inR(curF, U), prev = inR(prevF, prevT);
      const sumV = A => A.reduce((s, it) => s + (views(it) || 0), 0);
      const F = chs.map(c => fol(D, c, U)).filter(Boolean);
      out.sc[k] = {
        v: sumV(cur), vPrev: prev.length ? sumV(prev) : null, n: cur.length, nPrev: prev.length,
        fol: F.length === chs.length ? F.reduce((s, f) => s + f.now, 0) : null,
        folD: F.length === chs.length && F.every(f => f.d != null) ? F.reduce((s, f) => s + f.d, 0) : null,
        mon: months.map(mo => { const A = L.filter(it => it.d.slice(0, 7) === mo); return { m: mo, v: sumV(A), n: A.length }; }),
        top: L.filter(it => it.d >= add(U, -29)).map(it => ({ n: String(it.n || '').split(/\n|⠀/)[0].trim().slice(0, 60), c: it.c, d: it.d, v: views(it), u: it.u })).sort((a, b) => (b.v || 0) - (a.v || 0)).slice(0, 3),
      };
    });
    out.wk = week(D, scopes);
    return out;
  }
  // 이번 주·직전 주(2026-12-04 담당자 「이번주, 직전주 데이터를 상단에」): 일별 합계(D.daily) 누적 조회의 차 = 그 주에 늘어난 조회(모든 게시물).
  // 광고 등 뺀 값(r[9])이 있으면 그것. 보관한 게시물은 값이 멈춰 있어 증가에 안 들어감. 이번 주는 진행 중이라 직전 주는 같은 요일까지와 견줌
  function week(D, scopes) {
    // 한 채널 안에서 두 열을 섞지 않음: 광고 뺀 값(r[9])이 있는 채널은 그 값이 있는 날만 씀(오늘 줄은 r[9]가 비어 있어 섞으면 유튜브 전체 누적이 증가로 잡힘, 12-04)
    const rows = {}, has9 = {}; (D.daily || []).forEach(r => { if (OWN.includes(r[1]) && r[9] != null) has9[r[1]] = 1; });
    (D.daily || []).forEach(r => { if (!OWN.includes(r[1])) return; const v = has9[r[1]] ? r[9] : r[3]; if (v != null) (rows[r[1]] = rows[r[1]] || []).push([r[0], v]); });
    Object.values(rows).forEach(L => L.sort((a, b) => a[0] < b[0] ? -1 : 1));
    const lasts = OWN.map(c => rows[c] && rows[c].length ? rows[c][rows[c].length - 1][0] : null).filter(Boolean);
    if (!lasts.length) return null;
    const last = lasts.sort()[0], dow = (new Date(last + 'T00:00:00Z').getUTCDay() + 6) % 7; // 월 = 0
    const ws = add(last, -dow), ps = add(ws, -7), pSame = add(last, -7), pEnd = add(ws, -1);
    const at = (c, d) => { let v = null; for (const r of rows[c] || []) { if (r[0] <= d) v = r[1]; else break; } return v; };
    const inc = (chs, a, b) => { let s = 0; for (const c of chs) { const x = at(c, b), y = at(c, add(a, -1)); if (x == null || y == null) return null; s += Math.max(0, x - y); } return s; };
    const fAt = (c, d) => { let v = null; for (const r of folSeries(D, c)) { if (r[0] <= d) v = r[1]; else break; } return v; };
    const fInc = (chs, a, b) => { let s = 0; for (const c of chs) { const x = fAt(c, b), y = fAt(c, add(a, -1)); if (x == null || y == null) return null; s += x - y; } return s; };
    const all = D.items.filter(ok), o = { last, ws, ps, pSame, pEnd, sc: {} };
    Object.entries(scopes).forEach(([k, chs]) => {
      const cnt = (a, b) => all.filter(it => chs.includes(it.c) && it.d >= a && it.d <= b).length;
      o.sc[k] = { v: inc(chs, ws, last), vPrev: inc(chs, ps, pSame), vPrevAll: inc(chs, ps, pEnd), n: cnt(ws, last), nPrev: cnt(ps, pSame), f: fInc(chs, ws, last), fPrev: fInc(chs, ps, pSame) };
    });
    return o;
  }
  root.execModel = model;
  if (typeof module !== 'undefined') module.exports = model;
})(typeof window !== 'undefined' ? window : globalThis);
