# Amer Karim — Numerical Root Finding

Solving f(x) = 0 when the algebra does not factor: halving an interval whose ends straddle the root, and following
the tangent from a nearby guess. Each method shows its iteration table, the tolerance it was given, and the honest
reason when it gives up. Written for the numerical methods part of the Thanawiya maths course.

Live page: <https://amerkarim996.github.io/Amer-Karim-Numerical-Root-Finding/>

Repo: <https://github.com/amerkarim996/Amer-Karim-Numerical-Root-Finding>

Every number on the page comes from `lib.js`, the same file the test suite runs, so the page and the tests
cannot drift apart.

## What it does

- **Bisection.** An interval where the function changes sign is halved again and again; the page prints the first
  eight steps with a, b, the midpoint and the value there, then the root, the value of the function at it, and how
  many steps it took. An interval with no sign change is refused in words instead of being run to the end.
- **Newton's tangent.** A starting point gives the next one through x − f(x)/f′(x), with the same table. A flat
  tangent is refused with the point named, because that is where the method genuinely stops.
- **The comparison.** The same problem by both methods: each root, each error against the exact value, how many
  steps each took, and which was faster. On x² − 2 from 1 to 2 that is 20 halvings against 5 tangents, which is
  the point of the comparison.

## Why the functions are fixed

The page never evaluates text the student types. Five functions from the course are built into the library with
their derivatives: x³ − 2x − 5, x² − 2, cos x − x, e^(−x) − x and x³ + x − 1. That keeps the page free of `eval`
and `new Function`, which the suite asserts, and it means every answer can be checked against a known root.

## The relations, written down so the code can be checked against it

| Method | Step |
| --- | --- |
| bisection | mid = (a + b) / 2, then keep the half whose ends still straddle the root |
| Newton | x₊ = x − f(x) / f′(x) |
| stopping | |f(mid)| < tolerance, or the interval narrower than it, or the step shorter than it |

## Tests

```bash
npm test
```

Eight groups, no dependencies:

1. the five functions and their stated roots, checked by evaluating each function at its own root
2. bisection on x² − 2, including the first midpoint and the fact that it takes fifteen steps or more
3. bisection at a tighter tolerance and on cos x − x and the cubic
4. Newton getting there in a handful of steps on three different functions
5. the comparison, with Newton taking fewer steps and landing closer
6. a tighter tolerance buying a closer answer in both methods
7. what the tool refuses: no function chosen, an unknown one, an interval with no sign change, the ends the wrong
   way round, a zero tolerance, a flat tangent, a non-numeric start, no iterations allowed, and a run that ends
   without converging being reported as such
8. the library on its own in a bare context with no module, the page wired to the functions it calls, and the check
   that the page contains no `eval` or `new Function`

## Two of my own expectations that were wrong

I wrote the check on each function's stated root as a relative comparison against zero, which can never pass: the
test now uses an absolute bound. And I assumed an interval could start exactly on a root of x² − 2, which no double
can, since √2 is irrational; the branch that handles an endpoint on the root is defensive and the test says so
rather than pretending to reach it.

## Files

- `lib.js` — the five functions with their derivatives, the two methods and the comparison. No DOM.
- `index.html` — the page. Arabic right to left, every value in its own left-to-right span.
- `test/root-finding.test.mjs` — the suite.

## Licence

MIT, Amer Karim, 2026.