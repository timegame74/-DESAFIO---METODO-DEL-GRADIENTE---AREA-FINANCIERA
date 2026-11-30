/* Autovalores de matrices simétricas (rotaciones de Jacobi) y menores principales. */
(function (G) {
  'use strict';
  const L_ = G.linalg;

  function eigSym(S) {
    const A = L_.copy(S), n = A.length;
    for (let sweep = 0; sweep < 100; sweep++) {
      let rotated = false;
      for (let p = 0; p < n - 1; p++) {
        for (let q = p + 1; q < n; q++) {
          /* criterio relativo: conserva precisión aun con matrices mal escaladas */
          if (Math.abs(A[p][q]) <= 1e-16 * Math.sqrt(Math.abs(A[p][p] * A[q][q]))) continue;
          rotated = true;
          const th = (A[q][q] - A[p][p]) / (2 * A[p][q]);
          const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
          const c = 1 / Math.sqrt(t * t + 1), s = t * c;
          for (let k = 0; k < n; k++) {
            const akp = A[k][p], akq = A[k][q];
            A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq;
          }
          for (let k = 0; k < n; k++) {
            const apk = A[p][k], aqk = A[q][k];
            A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk;
          }
        }
      }
      if (!rotated) break;
    }
    return A.map((f, i) => f[i]).sort((a, b) => a - b);
  }

  /* Determinante por eliminación con pivoteo parcial. */
  function det(S) {
    const A = L_.copy(S), n = A.length;
    let d = 1;
    for (let k = 0; k < n; k++) {
      let p = k;
      for (let i = k + 1; i < n; i++) if (Math.abs(A[i][k]) > Math.abs(A[p][k])) p = i;
      if (A[p][k] === 0) return 0;
      if (p !== k) { [A[p], A[k]] = [A[k], A[p]]; d = -d; }
      d *= A[k][k];
      for (let i = k + 1; i < n; i++) {
        const m = A[i][k] / A[k][k];
        for (let j = k; j < n; j++) A[i][j] -= m * A[k][j];
      }
    }
    return d;
  }

  const leadingMinors = (A) => A.map((_, k) => det(A.slice(0, k + 1).map((f) => f.slice(0, k + 1))));

  G.eigen = { eigSym, det, leadingMinors };
})(globalThis.GCP);
