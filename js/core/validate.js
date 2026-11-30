/* Validaciones matemáticas de entrada. Nunca lanzan: devuelven la lista de errores. */
(function (G) {
  'use strict';
  const N_MIN = 4, N_MAX = 10;

  /* Convierte texto a número. Acepta coma decimal y notación científica. */
  function parseNum(t) {
    if (typeof t === 'number') return t;
    const s = String(t ?? '').trim().replace(',', '.');
    if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) return NaN;
    return Number(s);
  }

  function validate({ A, b, x0, tol, maxIter, omega = 1 }) {
    const errors = [];
    const add = (code, msg) => errors.push({ code, msg });
    if (!Array.isArray(A) || !Array.isArray(b)) { add('DIM', 'Faltan A o b.'); return { ok: false, errors }; }
    const n = A.length;
    if (n < N_MIN || n > N_MAX) add('DIM', `Se requiere ${N_MIN} ≤ n ≤ ${N_MAX} (n = ${n}).`);
    if (A.some((f) => !Array.isArray(f) || f.length !== n)) add('CUADRADA', 'La matriz A debe ser cuadrada.');
    if (b.length !== n || (x0 && x0.length !== n)) add('DIM', 'b y x₀ deben tener n componentes.');
    if (errors.length) return { ok: false, errors };

    A.forEach((f, i) => f.forEach((v, j) => { if (!Number.isFinite(v)) add('NUMERO', `a${i + 1},${j + 1} no es un número válido.`); }));
    b.forEach((v, i) => { if (!Number.isFinite(v)) add('NUMERO', `b${i + 1} no es un número válido.`); });
    (x0 || []).forEach((v, i) => { if (!Number.isFinite(v)) add('NUMERO', `x0${i + 1} no es un número válido.`); });
    if (!(tol > 0 && tol < 1)) add('TOL', 'La tolerancia debe cumplir 0 < tol < 1.');
    if (!(Number.isInteger(maxIter) && maxIter >= 1 && maxIter <= 10000)) add('NMAX', 'Nmáx debe ser un entero entre 1 y 10000.');
    if (!(omega > 0 && omega < 2)) add('OMEGA', 'SSOR requiere 0 < ω < 2.');
    if (errors.some((e) => e.code === 'NUMERO')) return { ok: false, errors };

    const asym = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      if (Math.abs(A[i][j] - A[j][i]) > 1e-10 * Math.max(1, Math.abs(A[i][j]), Math.abs(A[j][i]))) asym.push(`a${i + 1},${j + 1} ≠ a${j + 1},${i + 1}`);
    }
    if (asym.length) add('SIMETRIA', 'La matriz no es simétrica: ' + asym.slice(0, 4).join(', ') + '.');
    else {
      const f = G.direct.cholesky(A);
      if (!f.ok) add('SPD', `La matriz no es definida positiva (o es numéricamente singular): el pivote ${f.column + 1} de Cholesky vale ${f.pivot.toExponential(3)}.`);
    }
    return { ok: errors.length === 0, errors };
  }
  G.validate = { validate, parseNum, N_MIN, N_MAX };
})(globalThis.GCP);
