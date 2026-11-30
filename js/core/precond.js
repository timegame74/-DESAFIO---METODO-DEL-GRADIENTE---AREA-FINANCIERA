/* Precondicionadores M. Cada uno expone solve(r) -> z tal que M z = r. */
(function (G) {
  'use strict';
  const L_ = G.linalg;
  const NAMES = { none: 'Ninguno (M = I)', jacobi: 'Jacobi (diagonal)', ssor: 'SSOR', ic0: 'Cholesky incompleto IC(0)' };

  function none(A) {
    return { type: 'none', name: NAMES.none, M: L_.identity(A.length), solve: (r) => r.slice() };
  }
  function jacobi(A) {
    const d = A.map((f, i) => f[i]);
    const M = A.map((f, i) => f.map((_, j) => (i === j ? d[i] : 0)));
    return { type: 'jacobi', name: NAMES.jacobi, M, solve: (r) => r.map((ri, i) => ri / d[i]) };
  }
  /* M = (D + ωL) D⁻¹ (D + ωL)ᵀ / (ω(2−ω)) */
  function ssor(A, omega = 1) {
    if (!(omega > 0 && omega < 2)) throw new Error('SSOR requiere 0 < ω < 2.');
    const n = A.length, k = omega * (2 - omega);
    const E = A.map((f, i) => f.map((a, j) => (i === j ? a : j < i ? omega * a : 0)));
    const Et = L_.transpose(E);
    const solve = (r) => {
      const y = L_.forward(E, r.map((ri) => ri * k));
      return L_.backward(Et, y.map((yi, i) => yi * A[i][i]));
    };
    const Dinv = A.map((_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 / A[i][i] : 0)));
    const M = L_.matMul(L_.matMul(E, Dinv), Et).map((f) => f.map((v) => v / k));
    return { type: 'ssor', name: NAMES.ssor + ' (ω = ' + omega + ')', M, solve };
  }
  /* IC(0): Cholesky restringido al patrón de ceros de A. Si falla un pivote, se desplaza la diagonal. */
  function ic0(A) {
    const n = A.length;
    let shift = 0;
    for (let intento = 0; intento < 30; intento++) {
      const L = Array.from({ length: n }, () => L_.zeros(n));
      let ok = true;
      for (let j = 0; j < n && ok; j++) {
        let s = A[j][j] * (1 + shift);
        for (let k = 0; k < j; k++) s -= L[j][k] ** 2;
        if (!(s > 0)) { ok = false; break; }
        L[j][j] = Math.sqrt(s);
        for (let i = j + 1; i < n; i++) {
          if (A[i][j] === 0) continue;
          let t = A[i][j];
          for (let k = 0; k < j; k++) t -= L[i][k] * L[j][k];
          L[i][j] = t / L[j][j];
        }
      }
      if (ok) {
        const Lt = L_.transpose(L);
        return { type: 'ic0', name: NAMES.ic0, L, shift, M: L_.matMul(L, Lt),
          solve: (r) => L_.backward(Lt, L_.forward(L, r)) };
      }
      shift = shift === 0 ? 1e-3 : shift * 2;
    }
    throw new Error('IC(0) no pudo construirse para esta matriz.');
  }
  function build(type, A, opts = {}) {
    if (type === 'none') return none(A);
    if (type === 'jacobi') return jacobi(A);
    if (type === 'ssor') return ssor(A, opts.omega ?? 1);
    if (type === 'ic0') return ic0(A);
    throw new Error('Precondicionador desconocido: ' + type);
  }
  G.precond = { build, NAMES };
})(globalThis.GCP);
