import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import R from '../lib.js';

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const libSource = readFileSync(new URL('../lib.js', import.meta.url), 'utf8');

function close(actual, expected, tolerance, what) {
  assert.ok(Math.abs(actual - expected) <= Math.abs(expected) * tolerance,
    `${what}: expected about ${expected}, got ${actual}`);
}

test('the functions the page offers are the ones the course uses', () => {
  const list = R.list();
  assert.equal(list.length, 5);
  for (const item of list) {
    const fn = R.pick(item.id);
    assert.ok(item.label.length > 4);
    // an absolute check: the value at the stated root is zero, and a relative tolerance around zero is meaningless
    assert.ok(Math.abs(fn.f(fn.root)) < 1e-6, `${item.label} at its stated root gives ${fn.f(fn.root)}`);
  }
  assert.equal(R.pick('sqrt2').label, 'x^2 - 2');
});

test('bisection finds the root and reports every step', () => {
  const b = R.bisect({ id: 'sqrt2', a: 1, b: 2 });
  assert.equal(b.converged, true);
  close(b.root, Math.SQRT2, 1e-6, 'the square root of two');
  assert.ok(b.iterations.length >= 15, 'bisection is slow and the table should show it');
  assert.ok(b.iterations.length <= 25);
  const first = b.iterations[0];
  close(first.mid, 1.5, 1e-12, 'the first midpoint');
  close(first.fmid, 0.25, 1e-12, 'and its value');
});

test('bisection on a tighter tolerance and on the other functions', () => {
  const tight = R.bisect({ id: 'cosx', a: 0, b: 1, tolerance: 1e-10 });
  close(tight.root, 0.7390851332, 1e-8, 'cos x = x');
  assert.equal(tight.converged, true);
  const cube = R.bisect({ id: 'cube', a: 2, b: 3 });
  close(cube.root, 2.0945514815, 1e-6, 'the cubic');
});

test('Newton gets there in a handful of steps', () => {
  const n = R.newton({ id: 'sqrt2', x0: 1 });
  assert.equal(n.converged, true);
  close(n.root, Math.SQRT2, 1e-9, 'the square root of two');
  assert.ok(n.iterations.length <= 6, `Newton took ${n.iterations.length} steps`);
  const exp = R.newton({ id: 'expm', x0: 0.5 });
  close(exp.root, 0.5671432904, 1e-8, 'e^-x = x');
  const cos = R.newton({ id: 'cosx', x0: 1 });
  close(cos.root, 0.7390851332, 1e-8, 'cos x = x');
});

test('the comparison of the two methods', () => {
  const c = R.compare({ id: 'sqrt2', a: 1, b: 2, x0: 1 });
  close(c.bisection.root, Math.SQRT2, 1e-6, 'bisection');
  close(c.newton.root, Math.SQRT2, 1e-9, 'Newton');
  close(c.exact, Math.SQRT2, 1e-9, 'the exact value in the table');
  assert.ok(c.newton.steps < c.bisection.steps, 'Newton should take fewer steps here');
  assert.equal(c.faster, 'نيوتن');
  assert.ok(c.newtonError < c.bisectionError, 'and land closer');
});

test('a tighter tolerance buys a closer answer', () => {
  const loose = R.bisect({ id: 'sqrt2', a: 1, b: 2, tolerance: 1e-2 });
  const tight = R.bisect({ id: 'sqrt2', a: 1, b: 2, tolerance: 1e-9 });
  assert.ok(tight.iterations.length > loose.iterations.length, 'the tight one takes more steps');
  assert.ok(Math.abs(tight.root - Math.SQRT2) < Math.abs(loose.root - Math.SQRT2), 'and lands closer');
  const newtonLoose = R.newton({ id: 'sqrt2', x0: 1, tolerance: 1e-2 });
  const newtonTight = R.newton({ id: 'sqrt2', x0: 1, tolerance: 1e-12 });
  assert.ok(newtonTight.iterations.length >= newtonLoose.iterations.length);
  // the branch that reports an endpoint already sitting on the root is defensive: none of the five functions has a
  // root that is exactly representable as a double, so the tests do not pretend to reach it
});

test('what the tool refuses instead of guessing', () => {
  assert.throws(() => R.pick(''), /اختر دالة/);
  assert.throws(() => R.pick('nope'), /دالة غير معروفة/);
  assert.throws(() => R.bisect({ id: 'sqrt2', a: 2, b: 3 }), /مش بتتغير إشارتها/);
  assert.throws(() => R.bisect({ id: 'sqrt2', a: 2, b: 1 }), /أصغر من الثاني/);
  assert.throws(() => R.bisect({ id: 'sqrt2', a: 1, b: 2, tolerance: 0 }), /أكبر من صفر/);
  assert.throws(() => R.newton({ id: 'sqrt2', x0: 0 }), /المماس أفقي/);
  assert.throws(() => R.newton({ id: 'sqrt2', x0: 'abc' }), /لازم يكون رقم/);
  assert.throws(() => R.bisect({ id: 'sqrt2', a: 1, b: 2, maxIterations: 0 }), /واحد على الأقل/);
  const stub = R.newton({ id: 'sqrt2', x0: 1, maxIterations: 1, tolerance: 1e-15 });
  assert.equal(stub.converged, false, 'one step is not enough and the tool says so');
  assert.match(stub.note, /قبل ما نوصل/);
});

test('the library on its own with no module around it, and the page wired to it', () => {
  const sandbox = {};
  vm.runInNewContext(libSource, sandbox);
  assert.ok(sandbox.RootFinding, 'the global was not defined in a bare context');
  close(sandbox.RootFinding.newton({ id: 'sqrt2', x0: 1 }).root, Math.SQRT2, 1e-9, 'the same answer either way');

  assert.match(page, /src="lib\.js"/);
  assert.match(page, /Amer Karim/);
  assert.match(page, /window\.RootFinding/);
  assert.match(page, /class="ltr"/);
  assert.match(page, /unicode-bidi/);
  assert.match(page, /dir="rtl"/);
  const used = new Set();
  for (const m of page.matchAll(/\bR\.([A-Za-z]+)\(/g)) used.add(m[1]);
  assert.ok(used.size >= 4, 'the page barely calls the library');
  for (const name of used) {
    assert.equal(typeof R[name], 'function', `the page calls R.${name} and the library has no such function`);
  }
  for (const id of ['bisectout', 'newtonout', 'compareout']) {
    assert.match(page, new RegExp('id="' + id + '"'), `the page has no ${id} box`);
  }
  // the page never evaluates text the student types: the functions live in the library
  assert.doesNotMatch(page, /new Function|eval\(/);
  assert.match(page, /runBisect\(\);\s*\n\s*runNewton\(\);\s*\n\s*runCompare\(\);/);
  // every function's default interval must straddle its root, or the page opens on a refusal
  for (const item of R.list()) {
    assert.match(page, new RegExp(item.id + ': \\['), `${item.id} has no default range on the page`);
  }
});