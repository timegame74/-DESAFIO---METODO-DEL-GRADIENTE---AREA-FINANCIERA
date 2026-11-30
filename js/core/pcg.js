/* Gradientes Conjugados Precondicionado (GCP). Con M = I es el GC simple. */
(function (G) {
  'use strict';
  const L_ = G.linalg;

  function pcg(A, b, M, { x0, tol = 1e-6, maxIter = 100 } = {}) {
    let x = (x0 || L_.zeros(b.length)).slice();
    const nb = L_.norm2(b);
    const den = nb === 0 ? 1 : nb;               /* si b = 0 se usa el residuo absoluto */
    let r = L_.sub(b, L_.matVec(A, x));          /* r0 = b − A x0 */
    let z = M.solve(r);                          /* M z0 = r0     */
    let p = z.slice();                           /* p0 = z0       */
    let rz = L_.dot(r, z);
    const r0 = r.slice();
    const history = [{ k: 0, x: x.slice(), res: L_.norm2(r) / den, alpha: null, beta: null }];
    let converged = history[0].res < tol, k = 0, reason = converged ? 'x0 ya cumple la tolerancia' : '';

    while (!converged && k < maxIter) {
      const Ap = L_.matVec(A, p);
      const pAp = L_.dot(p, Ap);
      if (!(pAp > 0) || !Number.isFinite(pAp)) { reason = 'pᵀAp ≤ 0: ruptura numérica'; break; }
      const alpha = rz / pAp;                    /* αk = rkᵀzk / pkᵀApk  */
      x = x.map((xi, i) => xi + alpha * p[i]);   /* x(k+1) = xk + αk pk   */
      r = r.map((ri, i) => ri - alpha * Ap[i]);  /* r(k+1) = rk − αk Apk  */
      k++;
      const res = L_.norm2(r) / den;
      history.push({ k, x: x.slice(), res, alpha, beta: null });
      if (res < tol) { converged = true; break; }
      z = M.solve(r);                            /* M z(k+1) = r(k+1)     */
      const rzNew = L_.dot(r, z);
      const beta = rzNew / rz;                   /* βk                    */
      history[k].beta = beta;
      p = z.map((zi, i) => zi + beta * p[i]);    /* p(k+1) = z(k+1)+βk pk */
      rz = rzNew;
    }
    if (!reason) reason = converged ? '‖rk‖/‖b‖ < tolerancia' : 'se alcanzó Nmáx';
    const trueRes = L_.norm2(L_.sub(b, L_.matVec(A, x))) / den;
    return { x, r0, iterations: k, converged, reason, history, recursiveRes: history[history.length - 1].res, trueRes };
  }
  G.pcg = pcg;
})(globalThis.GCP);
