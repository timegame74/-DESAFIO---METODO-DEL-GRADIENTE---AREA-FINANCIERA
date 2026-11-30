/* Álgebra lineal básica. Funciones puras (sin DOM), usables en navegador y en Node. */
(function (G) {
  'use strict';
  const zeros = (n) => new Array(n).fill(0);
  const copy = (A) => A.map((f) => f.slice());
  const dot = (u, v) => u.reduce((s, ui, i) => s + ui * v[i], 0);
  const norm2 = (v) => Math.sqrt(dot(v, v));
  const matVec = (A, x) => A.map((f) => dot(f, x));
  const sub = (u, v) => u.map((ui, i) => ui - v[i]);
  const transpose = (A) => A[0].map((_, j) => A.map((f) => f[j]));
  const matMul = (A, B) => { const Bt = transpose(B); return A.map((f) => Bt.map((c) => dot(f, c))); };
  const normInf = (A) => Math.max(...A.map((f) => f.reduce((s, a) => s + Math.abs(a), 0)));
  const identity = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));

  /* Sustitución progresiva: L y = b */
  function forward(L, b) {
    const y = zeros(b.length);
    for (let i = 0; i < b.length; i++) {
      let s = b[i];
      for (let j = 0; j < i; j++) s -= L[i][j] * y[j];
      y[i] = s / L[i][i];
    }
    return y;
  }
  /* Sustitución regresiva: U x = y */
  function backward(U, y) {
    const n = y.length, x = zeros(n);
    for (let i = n - 1; i >= 0; i--) {
      let s = y[i];
      for (let j = i + 1; j < n; j++) s -= U[i][j] * x[j];
      x[i] = s / U[i][i];
    }
    return x;
  }
  G.linalg = { zeros, copy, dot, norm2, matVec, sub, transpose, matMul, normInf, identity, forward, backward };
})(typeof globalThis.GCP === 'object' ? globalThis.GCP : (globalThis.GCP = {}));
