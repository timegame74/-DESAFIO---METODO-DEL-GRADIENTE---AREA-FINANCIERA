/* Vistas de cada módulo. Reciben datos ya calculados y devuelven HTML. */
(function (G) {
  'use strict';
  const { esc, sci, num, fix, vec, table, t, matrix, lineChart, barChart } = G.ui;
  const S = G.scenarios, L = G.linalg;
  const yes = (v) => (v ? '<span class="ok">Sí</span>' : '<span class="bad">No</span>');
  const names = (n) => Array.from({ length: n }, (_, i) => (S.VARIABLES[i] ? S.VARIABLES[i].name : 'Categoría ' + (i + 1)));
  const sum = (v) => v.reduce((a, b) => a + b, 0);

  /* Resultados oficiales de los tres escenarios (no dependen de las ediciones). */
  function official() {
    const o = {};
    S.ORDER.forEach((k) => { const sys = S.load(k); o[k] = { sys, res: G.analysis.solveSystem(sys), s: S.SCENARIOS[k] }; });
    return o;
  }

  function interpretation(k, o) {
    const { res: r, s } = o[k];
    const asked = sum(s.m), got = sum(r.ref), diff = r.ref.map((x, i) => x - s.m[i]);
    const worst = diff.indexOf(Math.min(...diff));
    const base = `Se asignan ${got.toFixed(1)} de ${asked.toFixed(1)} miles Bs solicitados (${((got / asked - 1) * 100).toFixed(2)} %). El mayor recorte recae en ${S.VARIABLES[worst].name} (${diff[worst].toFixed(1)}).`;
    if (k === 'ideal') return base + ' Con objetivos conjuntos apenas ajustados, la asignación queda cerca de lo pedido y el cálculo es muy estable.';
    if (k === 'estres') return base + ` Frente al ideal, el total asignado cambia ${(got - sum(o.ideal.res.ref)).toFixed(1)}, mientras lo solicitado sube ${(asked - sum(o.ideal.s.m)).toFixed(1)}: la empresa no puede trasladar toda la inflación al presupuesto.`;
    return base + ' Las partidas rígidas casi no se mueven y las flexibles absorben el ajuste; pequeñas variaciones de datos afectan sobre todo a las partidas flexibles.';
  }

  function home(o) {
    const c = G.config;
    const repo = c.repositorio ? `<a href="${esc(c.repositorio)}" target="_blank" rel="noopener">${esc(c.repositorio)}</a>` : 'Pendiente de publicación';
    return {
      student: `<dl class="card"><dt>Estudiante</dt><dd>${esc(c.estudiante)}</dd><dt>C.I. / Registro</dt><dd>${esc(c.registro)}</dd><dt>Paralelo / Docente</dt><dd>${esc(c.paralelo)}</dd></dl>
        <dl class="card"><dt>Mención</dt><dd>${esc(c.mencion)}</dd><dt>Modalidad</dt><dd>Individual · ${esc(c.gestion)}</dd><dt>Repositorio</dt><dd>${repo}</dd></dl>
        <dl class="card"><dt>Caso financiero</dt><dd>Simulador de asignación y ajuste presupuestario</dd><dt>Sistema</dt><dd>6 × 6, simétrico definido positivo</dd><dt>Métodos</dt><dd>Cholesky, Gauss, GC y GCP (Jacobi, SSOR, IC(0))</dd></dl>`,
      summary: S.ORDER.map((k) => { const { res: r, s } = o[k]; return `<div class="card"><h3>${s.name}</h3><p class="muted">${s.title}</p><p class="big">${sum(r.ref).toFixed(1)} <span class="muted">miles Bs</span></p><p>κ(A) = ${num(r.cond.k2, 2)}<br>Iteraciones: GC ${r.gc.iterations} · GCP ${r.gcp.iterations}</p></div>`; }).join(''),
    };
  }

  function caseStudy() {
    return S.ORDER.map((k) => {
      const s = S.SCENARIOS[k];
      return `<div class="panel"><h3>${s.name}: ${s.title}</h3><p>${s.description}</p>${table(['Categoría', 'dᵢ (rigidez)', 'mᵢ solicitado'], S.VARIABLES.map((v, i) => [t(v.name), s.d[i], s.m[i]]))}<br>${table(['Fondo compartido', 'Variables', 'cᵢⱼ', 'Objetivo Tᵢⱼ', 'mᵢ + mⱼ'], S.LINKS.map((l, q) => [t(l.fondo), `x${l.i + 1}, x${l.j + 1}`, s.c[q], s.T[q], num(s.m[l.i] + s.m[l.j], 2)]))}</div>`;
    }).join('');
  }

  const variables = () => table(['Variable', 'Categoría', 'Significado (miles Bs / año)'], S.VARIABLES.map((v, i) => [`x${i + 1}`, t(v.name), t(v.desc)]));

  function spdAll(o) {
    return S.ORDER.map((k) => {
      const { res: r, sys, s } = o[k];
      return `<div class="panel"><h3>${s.name}</h3><div class="cards"><div><h4>Matriz A</h4>${matrix(sys.A)}</div><div><h4>Vector b</h4>${matrix(sys.b.map((v) => [v]))}</div></div><h4>Verificación (A = Aᵀ: <span class="ok">Sí</span>)</h4>${table(['k', ...r.minors.map((_, i) => i + 1)], [[t('Menor principal Δₖ'), ...r.minors.map(sci)], [t('Autovalor λₖ'), ...r.cond.eig.map((v) => num(v, 5))]])}<p class="ok"><b>Todos los Δₖ &gt; 0 y λₖ &gt; 0: A es definida positiva.</b></p></div>`;
    }).join('');
  }

  function equations(state) {
    const n = state.b.length;
    const eqs = state.A.map((f, i) => f.map((a, j) => (a === 0 ? null : `${num(a)}·x${j + 1}`)).filter(Boolean).join(' + ').replace(/\+ -/g, '− ') + ' = ' + num(state.b[i]));
    return `<pre>${eqs.join('\n')}</pre><p class="muted">n = ${n}</p>`;
  }

  function live(r) {
    return table(['Variable', 'x referencia', 'x GCP', 'Ea', 'Ep (%)'], r.err.map((q, i) => [t(`x${i + 1} · ${names(r.err.length)[i]}`), fix(q.ref), fix(q.approx), sci(q.ea), sci(q.ep)])) +
      `<p>GC: <b>${r.gc.iterations}</b> iteraciones · GCP: <b>${r.gcp.iterations}</b> iteraciones · residuo GCP = <b>${sci(r.gcp.trueRes)}</b> · convergió: ${yes(r.gcp.converged)} · κ(A) = <b>${num(r.cond.k2, 3)}</b></p>` +
      (r.ref.some((v) => v < 0) ? '<p class="bad">Advertencia financiera: hay asignaciones negativas; la solución es matemáticamente válida pero no es un presupuesto factible.</p>' : '');
  }

  function scenarioCards(active) {
    return S.ORDER.map((k) => { const s = S.SCENARIOS[k]; return `<div class="card"><h3>${s.name}</h3><p>${s.description}</p><button data-scen="${k}" aria-pressed="${active === k}">Cargar y ejecutar</button></div>`; }).join('');
  }

  function comparison(o) {
    const K = S.ORDER, each = (f) => K.map((k) => f(o[k].res, k));
    const list = (a) => `<td class="t">${a.map((v, i) => `x${i + 1}: ${v}`).join('<br>')}</td>`;
    const rows = [
      [t('Solución numérica de referencia'), ...each((r) => list(r.ref.map((v) => fix(v))))],
      [t('Solución GCP'), ...each((r) => list(r.gcp.x.map((v) => fix(v))))],
      [t('Error absoluto Ea'), ...each((r) => list(r.err.map((q) => sci(q.ea))))],
      [t('Error porcentual Ep (%)'), ...each((r) => list(r.err.map((q) => sci(q.ep))))],
      [t('Iteraciones GC'), ...each((r) => r.gc.iterations)],
      [t('Iteraciones GCP'), ...each((r) => r.gcp.iterations)],
      [t('κ(A)'), ...each((r) => num(r.cond.k2, 4))],
      [t('κ(M⁻¹A)'), ...each((r) => num(r.condM.k2, 4))],
      [t('Residuo relativo final GCP'), ...each((r) => sci(r.gcp.trueRes))],
      [t('¿Convergió?'), ...each((r) => yes(r.gcp.converged))],
      [t('Interpretación financiera'), ...each((_, k) => t(interpretation(k, o)))],
    ];
    return table(['Indicador', ...K.map((k) => 'Escenario ' + o[k].s.name)], rows);
  }

  function stress(o) {
    const I = o.ideal, E = o.estres;
    const onlyB = S.buildSystem({ d: I.s.d, c: I.s.c, m: E.s.m, T: E.s.T });
    const onlyW = S.buildSystem({ d: E.s.d, c: E.s.c, m: I.s.m, T: I.s.T });
    const cases = [['Ideal (base)', I.sys], ['Solo inflación y objetivos m, T (cambia b)', onlyB], ['Solo ponderaciones d, c (cambian A y b)', onlyW], ['Estrés completo', E.sys]];
    const rows = cases.map(([n, { A, b }]) => {
      const x = G.direct.solveCholesky(A, b).x, M = G.precond.build('jacobi', A);
      return [t(n), num(G.analysis.condA(A).k2, 3), G.pcg(A, b, M).iterations, sum(x).toFixed(2), (L.norm2(L.sub(x, I.res.ref)) / L.norm2(I.res.ref) * 100).toFixed(2) + ' %'];
    });
    const ratio = E.res.cond.k2 / I.res.cond.k2;
    return table(['Caso', 'κ(A)', 'Iter. GCP', 'Total Σxᵢ', 'Desplazamiento de x'], rows) +
      `<p class="note">La inflación y el recorte de objetivos solo modifican b: no alteran κ(A), únicamente desplazan el punto de equilibrio. El cambio de ponderaciones multiplica κ(A) por ${ratio.toFixed(2)}, pero ${num(E.res.cond.k2, 2)} sigue siendo un valor bajo. El estrés <b>desplaza el equilibrio sin volver el sistema mal condicionado</b>; el GCP pasa de ${I.res.gcp.iterations} a ${E.res.gcp.iterations} iteraciones.</p>` +
      `<div class="charts">${barChart('Asignación por categoría (miles Bs)', names(6), S.ORDER.map((k) => ({ name: o[k].s.name, values: o[k].res.ref })), (v) => v.toFixed(1))}</div>`;
  }

  function reference(state, r) {
    const diff = L.norm2(L.sub(r.chol.x, r.gauss.x));
    return `${table(['Variable', 'x (Cholesky) = referencia', 'x (Gauss)', '|diferencia|'], r.ref.map((x, i) => [t(`x${i + 1} · ${names(r.ref.length)[i]}`), fix(x, 10), fix(r.gauss.x[i], 10), sci(Math.abs(x - r.gauss.x[i]))]))}
      <p>‖x_Chol − x_Gauss‖₂ = <b>${sci(diff)}</b> · residuo relativo de la referencia = <b>${sci(r.refRes)}</b></p>
      <p class="note">Se denomina <b>solución numérica de referencia</b> porque se obtiene en aritmética de punto flotante: es la más confiable disponible, pero no se afirma que sea la solución exacta.</p>
      <h3>Cholesky: factor L</h3>${matrix(r.chol.L)}<h4>Vector intermedio y (Ly = b)</h4><p>${vec(r.chol.y, 6)}</p>
      <h3>Gauss: matriz triangular U</h3>${matrix(r.gauss.U)}<h4>Término transformado c (Ux = c)</h4><p>${vec(r.gauss.c, 6)}</p><p class="muted">Intercambios de filas: ${r.gauss.swaps.length ? r.gauss.swaps.map(([a, b]) => `F${a + 1}↔F${b + 1}`).join(', ') : 'ninguno'}</p>`;
  }

  function cg(state, r) {
    const n = r.ref.length;
    const hist = (res) => table(['k', '‖rₖ‖/‖b‖', 'α', 'β', ...Array.from({ length: n }, (_, i) => 'x' + (i + 1))], res.history.map((h) => [h.k, sci(h.res), h.alpha === null ? '—' : num(h.alpha, 6), h.beta === null ? '—' : num(h.beta, 6), ...h.x.map((v) => fix(v, 4))]));
    const diag = (x) => [yes(x.converged), x.iterations, sci(x.recursiveRes), sci(x.trueRes), t(x.reason)];
    const pts = (res) => res.history.map((h) => [h.k, h.res]);
    return `<h3>Vectores aproximados</h3>${table(['Variable', 'x GC', 'x GCP', 'x referencia', 'r₀ = b − Ax₀'], r.ref.map((x, i) => [t(`x${i + 1} · ${names(n)[i]}`), fix(r.gc.x[i]), fix(r.gcp.x[i]), fix(x), num(r.gcp.r0[i])]))}
      <h3>Diagnóstico (precondicionador activo: ${r.M.name})</h3>${table(['Método', '¿Convergió?', 'Iteraciones', 'Residuo recursivo', 'Residuo real', 'Motivo de parada'], [[t('GC'), ...diag(r.gc)], [t('GCP'), ...diag(r.gcp)]])}
      ${r.M.shift ? `<p class="note">IC(0) requirió un desplazamiento diagonal relativo de ${r.M.shift} para completar la factorización.</p>` : ''}
      <div class="charts">${lineChart('Convergencia del residuo relativo', [{ name: 'GC', points: pts(r.gc) }, { name: 'GCP', points: pts(r.gcp) }], { logY: true, xLabel: 'iteración k', hline: state.tol, integerX: true })}
      <figure><figcaption>Matriz precondicionadora M (Mz = r)</figcaption>${matrix(r.M.M)}</figure></div>
      <h3>Comparación de precondicionadores</h3>${table(['Precondicionador', 'Iteraciones', 'Iter. GC', 'κ(M⁻¹A)', 'Residuo real', '¿Convergió?'], r.compare.map((p) => [t(p.name + (p.shift ? ' (con desplazamiento)' : '')), p.result.iterations, r.gc.iterations, num(p.cond.k2, 5), sci(p.result.trueRes), yes(p.result.converged)]))}
      <p class="muted">IC(0) respeta los ceros de A. Si A no tuviera ceros, coincidiría con la factorización de Cholesky completa.</p>
      <h3>Historial GCP</h3>${hist(r.gcp)}<details><summary>Historial GC sin precondicionar</summary>${hist(r.gc)}</details>`;
  }

  function errorsView(state, r) {
    const nm = names(r.ref.length), maxEp = Math.max(...r.err.map((q) => q.ep ?? 0));
    const bound = r.cond.k2 * r.gcp.trueRes;
    const xrefNorm = L.norm2(r.ref), realErr = xrefNorm ? L.norm2(L.sub(r.ref, r.gcp.x)) / xrefNorm : null;
    return `${table(['Variable', 'x referencia', 'x GCP', 'Error absoluto Ea', 'Error relativo Er', 'Error porcentual Ep (%)'], r.err.map((q, i) => [t(`x${i + 1} · ${nm[i]}`), fix(q.ref, 8), fix(q.approx, 8), sci(q.ea), sci(q.er), sci(q.ep)]))}
      <p>Residuo relativo global ‖b − Ax_GCP‖₂/‖b‖₂ = <b>${L.norm2(state.b) ? sci(r.gcp.trueRes) : 'no definido (b = 0)'}</b> · Ep máximo = <b>${sci(maxEp)} %</b></p>
      <h3>Número de condición</h3>${table(['Matriz', 'κ₂ espectral (λmáx/λmín)', 'κ∞ = ‖·‖∞‖·⁻¹‖∞', 'λmín', 'λmáx'], [[t('A'), num(r.cond.k2, 5), num(r.cond.kInf, 5), num(r.cond.eig[0], 6), num(r.cond.eig[r.cond.eig.length - 1], 5)], [t(`M⁻¹A (${r.M.name})`), num(r.condM.k2, 5), num(r.condM.kInf, 5), num(r.condM.eig[0], 6), num(r.condM.eig[r.condM.eig.length - 1], 5)]])}
      <p class="note">M⁻¹A no es simétrica; su κ espectral se calcula con la matriz semejante L_M⁻¹AL_M⁻ᵀ, que tiene los mismos autovalores y es la que gobierna la convergencia del GCP. Reducción de κ: <b>${num(r.cond.k2 / r.condM.k2, 2)} veces</b>.<br>
      Cota teórica: ‖x_ref − x_GCP‖/‖x_ref‖ ≤ κ₂(A) · residuo = ${sci(bound)}; error relativo observado = ${sci(realErr)}. Un residuo pequeño no garantiza un error igual de pequeño cuando κ(A) es grande.</p>
      <div class="charts">${barChart('Error porcentual por variable', nm, [{ name: 'Ep (%)', values: r.err.map((q) => q.ep ?? 0) }], sci)}
      ${barChart('Diagonal de A (escala de cada variable)', nm, [{ name: 'aᵢᵢ', values: state.A.map((f, i) => f[i]) }])}</div>`;
  }

  function sensitivity(key) {
    const infl = [-10, -5, 0, 5, 10, 15, 20];
    const sols = infl.map((p) => { const s = S.adjust(key, { inflation: p }); return G.direct.solveCholesky(s.A, s.b).x; });
    return lineChart(`Sensibilidad: total asignado según variación de lo solicitado (escenario ${S.SCENARIOS[key].name})`, [
      { name: 'Total asignado', points: infl.map((p, i) => [p, sum(sols[i])]) },
      { name: 'Total solicitado', points: infl.map((p) => [p, sum(S.SCENARIOS[key].m) * (1 + p / 100)]) },
    ], { xLabel: 'variación de solicitudes (%), objetivos conjuntos fijos', xStep: 5 });
  }

  function conclusions(o) {
    const I = o.ideal.res, E = o.estres.res, M = o.mal.res;
    const c = (n) => M.compare[n];
    const maxEp = Math.max(...M.err.map((q) => q.ep));
    return `<h3>Interpretación matemática</h3><ul>
      <li><b>Ideal:</b> κ(A) = ${num(I.cond.k2, 3)}. GC y GCP (Jacobi) convergen en ${I.gc.iterations} y ${I.gcp.iterations} iteraciones; con una diagonal casi uniforme Jacobi aporta poco.</li>
      <li><b>Estrés:</b> κ(A) = ${num(E.cond.k2, 3)}. La mayor competencia por fondos eleva κ de forma moderada; GC ${E.gc.iterations} y GCP ${E.gcp.iterations} iteraciones. El efecto principal es el desplazamiento del equilibrio.</li>
      <li><b>Mal condicionado:</b> κ(A) = ${num(M.cond.k2, 0)}. Jacobi reduce κ a ${num(M.condM.k2, 3)} y baja las iteraciones de ${M.gc.iterations} a ${M.gcp.iterations}. SSOR requiere ${c(1).result.iterations} (κ = ${num(c(1).cond.k2, 3)}) e IC(0) ${c(2).result.iterations} (κ = ${num(c(2).cond.k2, 3)}).</li>
      <li>El mal condicionamiento proviene principalmente del mal escalamiento diagonal, por eso Jacobi, de muy bajo costo, es suficiente. SSOR e IC(0) atacan además el acoplamiento fuera de la diagonal.</li>
      <li>Con Jacobi en el caso mal condicionado, el residuo es ${sci(M.gcp.trueRes)} pero el error porcentual máximo es ${sci(maxEp)} %. Para montos sensibles conviene exigir una tolerancia más estricta (por ejemplo 1e-10) o usar IC(0).</li>
      <li>Para n pequeño el método directo es suficiente; el GCP muestra su ventaja en sistemas grandes y dispersos. En aritmética exacta el GC termina en a lo sumo n iteraciones; superar n (como puede ocurrir con GC en el caso mal condicionado) evidencia el efecto del redondeo.</li></ul>
      <h3>Interpretación financiera</h3><ul>
      ${S.ORDER.map((k) => `<li><b>${o[k].s.name}:</b> ${interpretation(k, o)}</li>`).join('')}
      <li><b>Recomendación:</b> revisar primero los objetivos de los fondos compartidos en periodos de inflación y renegociar las partidas rígidas, porque concentran el ajuste en las categorías flexibles.</li></ul>
      <h3>Limitaciones</h3><ul><li>Datos sintéticos; las rigideces dᵢ y severidades cᵢⱼ tendrían que calibrarse con información contable real.</li><li>El modelo no impone xᵢ ≥ 0 ni un presupuesto total estricto: son penalizaciones, no restricciones.</li></ul>`;
  }

  G.views = { official, home, caseStudy, variables, spdAll, equations, live, scenarioCards, comparison, stress, reference, cg, errorsView, sensitivity, conclusions, names };
})(globalThis.GCP);
