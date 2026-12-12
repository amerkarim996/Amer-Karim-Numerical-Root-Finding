// Amer Karim Numerical Root Finding - solving f(x) = 0 by halving an interval and by Newton's tangent, with the
// iteration table, the tolerance and the reason a method gives up (no DOM)
(function (root) {
  'use strict';

  function num(v, name) {
    var n = Number(v);
    if (!isFinite(n)) throw new Error(name + ' لازم يكون رقم');
    return n;
  }
  function positive(v, name) {
    var n = num(v, name);
    if (n <= 0) throw new Error(name + ' لازم يكون أكبر من صفر');
    return n;
  }

  // a small set of functions from the course, with their derivatives, so nothing is evaluated from text
  var FUNCTIONS = [
    { id: 'cube', label: 'x^3 - 2x - 5', f: function (x) { return x * x * x - 2 * x - 5; }, d: function (x) { return 3 * x * x - 2; }, root: 2.0945514815 },
    { id: 'sqrt2', label: 'x^2 - 2', f: function (x) { return x * x - 2; }, d: function (x) { return 2 * x; }, root: 1.4142135624 },
    { id: 'cosx', label: 'cos x - x', f: function (x) { return Math.cos(x) - x; }, d: function (x) { return -Math.sin(x) - 1; }, root: 0.7390851332 },
    { id: 'expm', label: 'e^(-x) - x', f: function (x) { return Math.exp(-x) - x; }, d: function (x) { return -Math.exp(-x) - 1; }, root: 0.5671432904 },
    { id: 'cube2', label: 'x^3 + x - 1', f: function (x) { return x * x * x + x - 1; }, d: function (x) { return 3 * x * x + 1; }, root: 0.6823278038 }
  ];

  function list() {
    var out = [], i;
    for (i = 0; i < FUNCTIONS.length; i++) out.push({ id: FUNCTIONS[i].id, label: FUNCTIONS[i].label });
    return out;
  }

  function pick(id) {
    var key = String(id === null || id === undefined ? '' : id).trim(), i;
    if (!key) throw new Error('اختر دالة أولاً');
    for (i = 0; i < FUNCTIONS.length; i++) if (FUNCTIONS[i].id === key) return FUNCTIONS[i];
    throw new Error('دالة غير معروفة: ' + id);
  }

  // halving an interval whose ends straddle the root, which always works but slowly
  function bisect(opts) {
    var o = opts || {};
    var fn = pick(o.id);
    var a = num(o.a, 'طرف الفترة الأول');
    var b = num(o.b, 'طرف الفترة الثاني');
    var tol = positive(o.tolerance === undefined ? 1e-6 : o.tolerance, 'الدقة');
    var maxIter = o.maxIterations === undefined ? 60 : num(o.maxIterations, 'عدد التكرارات');
    if (maxIter < 1) throw new Error('عدد التكرارات لازم يكون واحد على الأقل');
    if (a >= b) throw new Error('الطرف الأول لازم يكون أصغر من الثاني');
    var fa = fn.f(a), fb = fn.f(b);
    if (fa === 0) return { id: fn.id, root: a, f: 0, iterations: [], converged: true, note: 'الطرف الأول نفسه جذر' };
    if (fb === 0) return { id: fn.id, root: b, f: 0, iterations: [], converged: true, note: 'الطرف الثاني نفسه جذر' };
    if (fa * fb > 0) throw new Error('الدالة مش بتتغير إشارتها على الفترة دي، فطريقة التنصيف مش هتلاقي جذر');
    var rows = [], n, mid, fmid;
    for (n = 1; n <= maxIter; n++) {
      mid = (a + b) / 2;
      fmid = fn.f(mid);
      rows.push({ n: n, a: a, b: b, mid: mid, fmid: fmid, width: (b - a) / 2 });
      if (Math.abs(fmid) < tol || (b - a) / 2 < tol) {
        return { id: fn.id, root: mid, f: fmid, iterations: rows, converged: true, note: 'وصلنا للدقة المطلوبة بعد ' + n + ' تكرار' };
      }
      if (fa * fmid < 0) { b = mid; fb = fmid; } else { a = mid; fa = fmid; }
    }
    return { id: fn.id, root: (a + b) / 2, f: fn.f((a + b) / 2), iterations: rows, converged: false, note: 'خلصت التكرارات قبل ما نوصل للدقة' };
  }

  // Newton's tangent: fast when it works, and it gives up honestly when the tangent is flat
  function newton(opts) {
    var o = opts || {};
    var fn = pick(o.id);
    var x = num(o.x0, 'نقطة البداية');
    var tol = positive(o.tolerance === undefined ? 1e-6 : o.tolerance, 'الدقة');
    var maxIter = o.maxIterations === undefined ? 30 : num(o.maxIterations, 'عدد التكرارات');
    if (maxIter < 1) throw new Error('عدد التكرارات لازم يكون واحد على الأقل');
    var rows = [], n, fx, dx, next;
    for (n = 1; n <= maxIter; n++) {
      fx = fn.f(x);
      dx = fn.d(x);
      if (Math.abs(dx) < 1e-12) throw new Error('المماس أفقي عند ' + x + '، فطريقة نيوتن مش هتكمل من هنا');
      next = x - fx / dx;
      rows.push({ n: n, x: x, fx: fx, dfx: dx, next: next });
      if (Math.abs(next - x) < tol) {
        return { id: fn.id, root: next, f: fn.f(next), iterations: rows, converged: true, note: 'وصلنا للدقة المطلوبة بعد ' + n + ' تكرار' };
      }
      x = next;
    }
    return { id: fn.id, root: x, f: fn.f(x), iterations: rows, converged: false, note: 'خلصت التكرارات قبل ما نوصل للدقة' };
  }

  // the same problem by both methods, which is the comparison the exam question asks for
  function compare(opts) {
    var o = opts || {};
    var b = bisect({ id: o.id, a: o.a, b: o.b, tolerance: o.tolerance });
    var n = newton({ id: o.id, x0: o.x0, tolerance: o.tolerance });
    var fn = pick(o.id);
    return {
      id: fn.id,
      bisection: { root: b.root, steps: b.iterations.length },
      newton: { root: n.root, steps: n.iterations.length },
      exact: fn.root,
      bisectionError: Math.abs(b.root - fn.root),
      newtonError: Math.abs(n.root - fn.root),
      faster: n.iterations.length <= b.iterations.length ? 'نيوتن' : 'التنصيف'
    };
  }

  var api = {
    list: list,
    pick: pick,
    bisect: bisect,
    newton: newton,
    compare: compare
  };

  if (typeof module === 'object' && module.exports) module.exports = api;
  root.RootFinding = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);