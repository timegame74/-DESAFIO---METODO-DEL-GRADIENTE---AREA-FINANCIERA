/* Casos de prueba funcionales. Se ejecutan en la página (módulo 9) y con `npm test`. */
(function (G) {
  'use strict';
  const e = (v) => v.toExponential(2);
  const run = (s) => G.analysis.solveSystem(s);
  const row = (id, grupo, caso, entrada, esperado, obtenido, ok) => ({ id, grupo, caso, entrada, esperado, obtenido, ok });

  function coreTests() {
    const S = G.scenarios, L = G.linalg, out = [];

    S.ORDER.forEach((k, i) => {
      const r = run(S.load(k));
      const ok = r.ok && r.gcp.converged && r.gcp.trueRes < 1e-6;
      out.push(row(`CP-01.${i + 1}`, 'Carga de escenarios', S.SCENARIOS[k].name, `Escenario "${S.SCENARIOS[k].name}", x₀ = 0, tol = 1e-6, Jacobi`,
        'Carga sin errores, GCP converge y residuo real < 1e-6',
        r.ok ? `n = ${r.ref.length}; ${r.gcp.iterations} iteraciones; residuo = ${e(r.gcp.trueRes)}` : r.errors[0].msg, ok));
    });

    const invalid = [
      ['CP-02.1', 'Matriz no simétrica', 'a₁₂ = 99 y a₂₁ sin cambios', 'SIMETRIA', (s) => { s.A[0][1] = 99; }],
      ['CP-02.2', 'Matriz no definida positiva', 'a₁₁ = −5', 'SPD', (s) => { s.A[0][0] = -5; }],
      ['CP-02.3', 'Matriz singular', 'A = matriz de unos', 'SPD', (s) => { s.A = s.A.map((f) => f.map(() => 1)); }],
      ['CP-02.4', 'Dato no numérico', 'b₂ = "abc"', 'NUMERO', (s) => { s.b[1] = G.validate.parseNum('abc'); }],
      ['CP-02.5', 'Dimensión menor a 4', 'Sistema 3×3', 'DIM', (s) => { s.A = s.A.slice(0, 3).map((f) => f.slice(0, 3)); s.b = s.b.slice(0, 3); s.x0 = s.x0.slice(0, 3); }],
      ['CP-02.6', 'Parámetros fuera de rango', 'tol = 0', 'TOL', (s) => { s.tol = 0; }],
    ];
    invalid.forEach(([id, caso, entrada, code, mutate]) => {
      const s = S.load('ideal'); mutate(s);
      let r, crashed = false;
      try { r = run(s); } catch (_) { crashed = true; }
      const ok = !crashed && !r.ok && r.errors.some((x) => x.code === code);
      out.push(row(id, 'Validación de entrada', caso, entrada, `Rechazo controlado con código ${code}, sin excepción`,
        crashed ? 'Excepción no controlada' : r.ok ? 'Se aceptó la entrada' : `${r.errors[0].code}: ${r.errors[0].msg}`, ok));
    });

    const base = run(S.load('ideal'));
    const s = S.load('ideal'); s.b[0] += 500;
    const mod = run(s);
    const delta = mod.ok ? L.norm2(L.sub(mod.ref, base.ref)) : 0;
    out.push(row('CP-03.1', 'Edición dinámica (núcleo)', 'Modificar b₁', 'b₁ ← b₁ + 500', 'Cambian x_ref y x_GCP; errores recalculados; residuo < 1e-6',
      `‖Δx‖ = ${delta.toFixed(3)}; residuo = ${e(mod.gcp.trueRes)}; Ea máx = ${e(Math.max(...mod.err.map((q) => q.ea)))}`,
      mod.ok && delta > 1 && mod.gcp.trueRes < 1e-6));

    const ill = run(S.load('mal'));
    ill.compare.forEach((p, i) => {
      out.push(row(`CP-04.${i + 1}`, 'Precondicionamiento', `${p.name} vs GC`, 'Escenario mal condicionado, tol = 1e-6',
        'Iteraciones GCP ≤ iteraciones GC y ambos convergen',
        `GC = ${ill.gc.iterations}; GCP = ${p.result.iterations}; κ: ${ill.cond.k2.toFixed(1)} → ${p.cond.k2.toFixed(3)}`,
        ill.gc.converged && p.result.converged && p.result.iterations <= ill.gc.iterations));
    });

    const diffs = S.ORDER.map((k) => { const r = run(S.load(k)); return L.norm2(L.sub(r.chol.x, r.gauss.x)) / L.norm2(r.chol.x); });
    out.push(row('CP-05', 'Método directo', 'Cholesky vs Gauss', 'Los tres escenarios', 'Diferencia relativa < 1e-9',
      `máx = ${e(Math.max(...diffs))}`, Math.max(...diffs) < 1e-9));

    const z = S.load('ideal'); z.b = z.b.map(() => 0);
    const rz = run(z);
    out.push(row('CP-06', 'Casos límite', 'Vector b nulo', 'b = 0, x₀ = 0', 'x = 0, 0 iteraciones, error relativo no definido',
      rz.ok ? `iteraciones = ${rz.gcp.iterations}; ‖x‖ = ${L.norm2(rz.gcp.x)}; Er = ${rz.err[0].er === null ? 'no definido' : rz.err[0].er}` : rz.errors[0].msg,
      rz.ok && rz.gcp.iterations === 0 && L.norm2(rz.gcp.x) === 0 && rz.err.every((q) => q.er === null)));

    const w = S.load('ideal'); w.x0 = base.ref.slice();
    const rw = run(w);
    out.push(row('CP-07', 'Casos límite', 'x₀ igual a la solución', 'x₀ = x_ref', '0 iteraciones', `iteraciones = ${rw.gcp.iterations}`, rw.ok && rw.gcp.iterations === 0));

    const pn = G.validate.parseNum('12,5');
    out.push(row('CP-08', 'Validación de entrada', 'Coma decimal', '"12,5"', 'Se interpreta como 12.5', String(pn), pn === 12.5));
    return out;
  }
  G.qa = { coreTests };
})(globalThis.GCP);
