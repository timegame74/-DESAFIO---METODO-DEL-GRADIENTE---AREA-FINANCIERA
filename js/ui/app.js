/* Estado de la aplicación, eventos y recálculo reactivo. */
(function (G) {
  'use strict';
  const S = G.scenarios, V = G.views, { esc, table, t } = G.ui;
  const $ = (id) => document.getElementById(id);
  const MODULES = ['Inicio', 'Caso de estudio', 'Formulación', 'Entrada de datos', 'Tres escenarios', 'Referencia', 'GCP vs GC', 'Errores', 'Pruebas QA', 'Conclusiones'];
  const NO_DATA = '<p class="bad">No hay resultados: corrija los datos de entrada en el módulo 4.</p>';
  let scen = 'ideal', state, result, edited = false;
  const sim = { inflation: 0, caps: 0, coupling: 1 };
  const SLIDERS = [['inflation', 'Inflación sobre solicitudes (%)', -20, 30, 1], ['caps', 'Ajuste de objetivos compartidos (%)', -30, 20, 1], ['coupling', 'Intensidad de competencia (×)', 0, 5, 0.1]];
  const cell = (v) => (Number.isFinite(v) ? String(v) : '');

  function renderEditor() {
    const n = state.b.length;
    const inp = (kind, i, j, v) => `<input data-k="${kind}" data-i="${i}" data-j="${j}" value="${cell(v)}" inputmode="decimal" aria-label="${kind}${i + 1}${kind === 'A' ? ',' + (j + 1) : ''}">`;
    $('editor').innerHTML = `<table class="editor"><thead><tr><th>fila</th>${state.b.map((_, j) => `<th>x${j + 1}</th>`).join('')}<th>b</th><th>x₀</th></tr></thead><tbody>${state.A.map((f, i) => `<tr><th class="t">${i + 1}. ${V.names(n)[i]}</th>${f.map((v, j) => `<td>${inp('A', i, j, v)}</td>`).join('')}<td>${inp('b', i, 0, state.b[i])}</td><td>${inp('x0', i, 0, state.x0[i])}</td></tr>`).join('')}</tbody></table>`;
    $('addVar').disabled = n >= G.validate.N_MAX; $('delVar').disabled = n <= G.validate.N_MIN;
  }
  function renderParams() {
    $('tol').value = String(state.tol); $('maxIter').value = String(state.maxIter);
    $('precond').value = state.precond; $('omega').value = String(state.omega);
  }
  function renderSliders() {
    $('sim').innerHTML = SLIDERS.map(([k, label, a, b, s]) => `<label>${label}: <b id="v-${k}">${sim[k]}</b><input type="range" data-sim="${k}" min="${a}" max="${b}" step="${s}" value="${sim[k]}"></label>`).join('');
  }
  function renderScenarioBar() {
    $('scenBar').innerHTML = S.ORDER.map((k) => `<button data-scen="${k}" aria-pressed="${scen === k}">${S.SCENARIOS[k].name}</button>`).join('');
    $('scenCards').innerHTML = V.scenarioCards(scen);
  }

  /* Recalcula todo lo que depende de los datos editables. */
  function recompute() {
    result = G.analysis.solveSystem(state);
    const alert = $('alert'), status = $('status');
    alert.hidden = result.ok;
    if (!result.ok) {
      alert.innerHTML = `<b>Entrada no válida. No se ejecutó el cálculo.</b><ul>${result.errors.map((e) => `<li>[${e.code}] ${esc(e.msg)}</li>`).join('')}</ul>`;
      status.innerHTML = '<span class="bad">✗ Datos no válidos</span>';
      ['live', 'reference', 'cg', 'errors', 'equations'].forEach((id) => { $(id).innerHTML = NO_DATA; });
      return;
    }
    status.innerHTML = `<span class="${result.gcp.converged ? 'ok' : 'bad'}">${result.gcp.converged ? '✓ GCP convergió' : '✗ GCP no convergió'} en ${result.gcp.iterations} it.</span> · ${edited ? 'datos modificados' : 'datos oficiales'}`;
    $('equations').innerHTML = V.equations(state);
    $('live').innerHTML = V.live(result);
    $('reference').innerHTML = V.reference(state, result);
    $('cg').innerHTML = V.cg(state, result);
    $('errors').innerHTML = V.errorsView(state, result) + `<div class="charts">${V.sensitivity(scen)}</div>`;
  }

  function loadScenario(key) {
    scen = key; edited = false; state = S.load(key);
    Object.assign(sim, { inflation: 0, caps: 0, coupling: 1 });
    renderScenarioBar(); renderEditor(); renderParams(); renderSliders(); recompute();
  }

  function onCell(el) {
    const v = G.validate.parseNum(el.value), i = +el.dataset.i, j = +el.dataset.j, k = el.dataset.k;
    el.classList.toggle('invalid', !Number.isFinite(v));
    if (k === 'A') {
      state.A[i][j] = v;
      if ($('mirror').checked && i !== j) {
        state.A[j][i] = v;
        const m = $('editor').querySelector(`input[data-k="A"][data-i="${j}"][data-j="${i}"]`);
        m.value = el.value; m.classList.toggle('invalid', !Number.isFinite(v));
      }
    } else state[k][i] = v;
    edited = true; recompute();
  }

  function resize(delta) {
    const n = state.b.length + delta;
    if (n < G.validate.N_MIN || n > G.validate.N_MAX) return;
    if (delta > 0) {
      state.A.forEach((f) => f.push(0));
      state.A.push(Array.from({ length: n }, (_, j) => (j === n - 1 ? 10 : 0)));
      state.b.push(1000); state.x0.push(0);
    } else {
      state.A = state.A.slice(0, n).map((f) => f.slice(0, n)); state.b.length = n; state.x0.length = n;
    }
    edited = true; renderEditor(); recompute();
  }

  function show(id) {
    document.querySelectorAll('main section').forEach((s) => s.classList.toggle('active', s.id === id));
    $('nav').querySelectorAll('a').forEach((a) => (a.hash === '#v' + id.slice(1) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  }
  const route = () => show(/^#v([1-9]|10)$/.test(location.hash) ? 'm' + location.hash.slice(2) : 'm1');

  /* Pruebas de interfaz: operan los controles reales y restauran el estado. */
  function uiTests() {
    const saved = { scen, edited, state: JSON.parse(JSON.stringify(state)), sim: { ...sim }, mirror: $('mirror').checked };
    const out = [], q = (sel) => $('editor').querySelector(sel);
    const type = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
    const add = (id, grupo, caso, entrada, esperado, fn) => {
      try { const [ok, obtenido] = fn(); out.push({ id, grupo, caso, entrada, esperado, obtenido, ok }); }
      catch (e) { out.push({ id, grupo, caso, entrada, esperado, obtenido: 'Excepción: ' + e.message, ok: false }); }
    };
    S.ORDER.forEach((k, i) => add(`UI-01.${i + 1}`, 'Carga de escenarios (interfaz)', S.SCENARIOS[k].name, 'Clic en el botón del escenario', 'Se cargan sus datos y se muestran resultados', () => {
      $('scenBar').querySelector(`[data-scen="${k}"]`).click();
      const ok = scen === k && result.ok && +q('input[data-k="b"][data-i="0"]').value === S.load(k).b[0] && $('live').querySelector('table') !== null;
      return [ok, ok ? `b₁ = ${state.b[0]}; ${result.gcp.iterations} iteraciones` : 'No se actualizó la vista'];
    }));
    add('UI-02.1', 'Matriz no válida (interfaz)', 'No simétrica', 'Simetría desactivada, a₁₂ = 99', 'Alerta visible, sin resultados obsoletos', () => {
      loadScenario('ideal'); $('mirror').checked = false; type(q('input[data-k="A"][data-i="0"][data-j="1"]'), '99');
      const ok = !$('alert').hidden && $('alert').textContent.includes('SIMETRIA') && !$('live').querySelector('table');
      return [ok, $('alert').textContent.slice(0, 120)];
    });
    add('UI-02.2', 'Matriz no válida (interfaz)', 'No definida positiva', 'a₁₁ = −5', 'Alerta SPD visible', () => {
      loadScenario('ideal'); type(q('input[data-k="A"][data-i="0"][data-j="0"]'), '-5');
      return [!$('alert').hidden && $('alert').textContent.includes('SPD'), $('alert').textContent.slice(0, 140)];
    });
    add('UI-03', 'Edición dinámica (interfaz)', 'Editar b₁', 'Escribir b₁ + 500', 'Cambian referencia, GCP, errores y gráficos sin pulsar botones', () => {
      loadScenario('ideal');
      const ids = ['reference', 'cg', 'errors', 'live'], before = ids.map((id) => $(id).innerHTML), x1 = result.ref[0];
      type(q('input[data-k="b"][data-i="0"]'), String(state.b[0] + 500));
      const changed = ids.every((id, i) => $(id).innerHTML !== before[i]);
      return [result.ok && changed && Math.abs(result.ref[0] - x1) > 1, `x1: ${x1.toFixed(4)} → ${result.ref[0].toFixed(4)}; vistas actualizadas: ${changed ? 'sí' : 'no'}`];
    });
    $('mirror').checked = saved.mirror;
    scen = saved.scen; edited = saved.edited; state = saved.state;
    /* JSON convierte NaN en null: se restituye */
    const back = (v) => (v === null ? NaN : v);
    state.A = state.A.map((f) => f.map(back)); state.b = state.b.map(back); state.x0 = state.x0.map(back);
    state.tol = back(state.tol); state.maxIter = back(state.maxIter); state.omega = back(state.omega);
    Object.assign(sim, saved.sim);
    renderScenarioBar(); renderEditor(); renderParams(); renderSliders(); recompute();
    return out;
  }

  function runQA() {
    const rows = [...G.qa.coreTests(), ...uiTests()].sort((a, b) => a.id.slice(3).localeCompare(b.id.slice(3)));
    const passed = rows.filter((r) => r.ok).length;
    $('qaSummary').innerHTML = `<b class="${passed === rows.length ? 'ok' : 'bad'}">${passed} de ${rows.length} pruebas aprobadas</b> · ${new Date().toLocaleString('es-BO')}`;
    $('qa').innerHTML = table(['ID', 'Tipo / caso', 'Entrada', 'Resultado esperado', 'Resultado obtenido', 'Conclusión'], rows.map((r) => [t(r.id), t(`<b>${r.grupo}</b><br>${r.caso}`), t(esc(r.entrada)), t(esc(r.esperado)), t(esc(r.obtenido)), r.ok ? '<span class="ok"><b>APROBADO</b></span>' : '<span class="bad"><b>FALLIDO</b></span>']));
  }

  function init() {
    $('nav').innerHTML = MODULES.map((m, i) => `<a href="#v${i + 1}">${i + 1}. ${m}</a>`).join('');
    const o = V.official(), h = V.home(o);
    $('student').innerHTML = h.student; $('summary').innerHTML = h.summary;
    $('params').innerHTML = V.caseStudy(); $('vars').innerHTML = V.variables(); $('spdAll').innerHTML = V.spdAll(o);
    $('comparison').innerHTML = V.comparison(o); $('stress').innerHTML = V.stress(o); $('conclusions').innerHTML = V.conclusions(o);
    $('foot').textContent = `${G.config.estudiante} · ${G.config.mencion} · UMSA ${G.config.gestion}`;

    document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-scen]'); if (b) loadScenario(b.dataset.scen); });
    $('editor').addEventListener('input', (ev) => onCell(ev.target));
    ['tol', 'maxIter', 'omega'].forEach((id) => $(id).addEventListener('input', () => { state[id] = G.validate.parseNum($(id).value); edited = true; recompute(); }));
    $('precond').addEventListener('change', () => { state.precond = $('precond').value; edited = true; recompute(); });
    $('sim').addEventListener('input', (ev) => {
      const k = ev.target.dataset.sim; sim[k] = +ev.target.value; $('v-' + k).textContent = sim[k];
      Object.assign(state, S.adjust(scen, sim), { x0: new Array(S.VARIABLES.length).fill(0) });
      edited = true; renderEditor(); recompute();
    });
    $('addVar').addEventListener('click', () => resize(1)); $('delVar').addEventListener('click', () => resize(-1));
    $('reset').addEventListener('click', () => { $('mirror').checked = true; loadScenario(scen); });
    $('run').addEventListener('click', recompute);
    $('runQA').addEventListener('click', runQA);
    window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });
    loadScenario('ideal'); runQA(); route();
  }
  init();
})(globalThis.GCP);
