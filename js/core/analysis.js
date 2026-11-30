/* Errores, número de condición y resolución completa de un sistema. */
(function (G) {
  'use strict';
  const L_ = G.linalg;

  function errors(ref, approx) {
    const big = Math.max(...ref.map(Math.abs));
    return ref.map((xr, i) => {
      const ea = Math.abs(xr - approx[i]);
      const defined = Math.abs(xr) > 1e-13 * big;
      return { ref: xr, approx: approx[i], ea, er: defined ? ea / Math.abs(xr) : null, ep: defined ? (ea / Math.abs(xr)) * 100 : null };
    });
  }

  /* κ(A): norma 2 (λmax/λmin) y norma infinito (‖A‖·‖A⁻¹‖). */
  function condA(A) {
    const eig = G.eigen.eigSym(A);
    return { eig, k2: eig[eig.length - 1] / eig[0], kInf: L_.normInf(A) * L_.normInf(G.direct.inverse(A)) };
  }

  /* M⁻¹A no es simétrica, pero es semejante a C = Lm⁻¹ A Lm⁻ᵀ (M = Lm Lmᵀ), que sí es SPD.
     κ espectral = λmax(C) / λmin(C). */
  function condPrecond(A, M) {
    const f = G.direct.cholesky(M);
    if (!f.ok) throw new Error('El precondicionador no es definido positivo.');
    const Y = L_.transpose(L_.transpose(A).map((col) => L_.forward(f.L, col)));   /* Y = Lm⁻¹A   */
    const C = Y.map((row) => L_.forward(f.L, row));                              /* C = Y Lm⁻ᵀ */
    const S = C.map((row, i) => row.map((v, j) => (v + C[j][i]) / 2));
    const eig = G.eigen.eigSym(S);
    const MinvA = L_.transpose(L_.transpose(A).map((col) => L_.backward(L_.transpose(f.L), L_.forward(f.L, col))));
    const kInf = L_.normInf(MinvA) * L_.normInf(G.direct.inverse(MinvA));
    return { eig, k2: eig[eig.length - 1] / eig[0], kInf, MinvA };
  }

  /* Ejecuta todo el flujo: validación → referencia → GC → GCP → errores → condicionamiento. */
  function solveSystem(input) {
    const v = G.validate.validate(input);
    if (!v.ok) return { ok: false, errors: v.errors };
    try {
      const { A, b, x0, tol, maxIter, precond, omega } = input;
      const opts = { x0, tol, maxIter };
      const chol = G.direct.solveCholesky(A, b);
      const gauss = G.direct.solveGauss(A, b);
      const M = G.precond.build(precond, A, { omega });
      const gc = G.pcg(A, b, G.precond.build('none', A), opts);
      const gcp = G.pcg(A, b, M, opts);
      const compare = ['jacobi', 'ssor', 'ic0'].map((t) => {
        const P = G.precond.build(t, A, { omega });
        return { type: t, name: P.name, shift: P.shift, result: G.pcg(A, b, P, opts), cond: condPrecond(A, P.M) };
      });
      const nb = L_.norm2(b) || 1;
      return {
        ok: true, errors: [], chol, gauss, ref: chol.x, M, gc, gcp, compare,
        refRes: L_.norm2(L_.sub(b, L_.matVec(A, chol.x))) / nb,
        err: errors(chol.x, gcp.x), cond: condA(A), condM: condPrecond(A, M.M),
        minors: G.eigen.leadingMinors(A),
      };
    } catch (e) {
      return { ok: false, errors: [{ code: 'NUMERICO', msg: e.message }] };
    }
  }
  G.analysis = { errors, condA, condPrecond, solveSystem };
})(globalThis.GCP);
