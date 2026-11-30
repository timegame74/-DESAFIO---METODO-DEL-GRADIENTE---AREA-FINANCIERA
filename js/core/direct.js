/* Métodos directos: solución numérica de referencia. */
(function (G) {
  'use strict';
  const L_ = G.linalg;

  /* Factorización de Cholesky A = L Lᵀ. Devuelve ok=false si aparece un pivote no positivo. */
  function cholesky(A) {
    const n = A.length, L = Array.from({ length: n }, () => L_.zeros(n));
    for (let j = 0; j < n; j++) {
      let s = A[j][j];
      for (let k = 0; k < j; k++) s -= L[j][k] * L[j][k];
      if (!(s > 1e-13 * Math.abs(A[j][j])) || !Number.isFinite(s)) return { ok: false, column: j, pivot: s, L };
      L[j][j] = Math.sqrt(s);
      for (let i = j + 1; i < n; i++) {
        let t = A[i][j];
        for (let k = 0; k < j; k++) t -= L[i][k] * L[j][k];
        L[i][j] = t / L[j][j];
      }
    }
    return { ok: true, L };
  }

  function solveCholesky(A, b) {
    const f = cholesky(A);
    if (!f.ok) throw new Error('Cholesky falló: la matriz no es definida positiva (pivote ' + (f.column + 1) + ').');
    const y = L_.forward(f.L, b);
    const x = L_.backward(L_.transpose(f.L), y);
    return { x, y, L: f.L };
  }

  /* Eliminación de Gauss con pivoteo parcial (verificación cruzada). */
  function solveGauss(A, b) {
    const n = b.length, M = A.map((f, i) => [...f, b[i]]), swaps = [];
    const scale = Math.max(...A.flat().map(Math.abs)) || 1;
    for (let k = 0; k < n; k++) {
      let p = k;
      for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
      if (Math.abs(M[p][k]) <= 1e-15 * scale) throw new Error('Gauss: matriz singular.');
      if (p !== k) { [M[p], M[k]] = [M[k], M[p]]; swaps.push([k, p]); }
      for (let i = k + 1; i < n; i++) {
        const m = M[i][k] / M[k][k];
        for (let j = k; j <= n; j++) M[i][j] -= m * M[k][j];
      }
    }
    const U = M.map((f) => f.slice(0, n)), c = M.map((f) => f[n]);
    return { x: L_.backward(U, c), U, c, swaps };
  }

  function inverse(A) {
    const n = A.length;
    const cols = L_.identity(n).map((e) => solveGauss(A, e).x);
    return L_.transpose(cols);
  }

  G.direct = { cholesky, solveCholesky, solveGauss, inverse };
})(globalThis.GCP);
