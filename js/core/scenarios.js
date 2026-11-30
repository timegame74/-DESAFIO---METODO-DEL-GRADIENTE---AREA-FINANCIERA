/* Modelo de ajuste presupuestario y los tres escenarios obligatorios.
   J(x) = ½ Σ dᵢ(xᵢ−mᵢ)² + ½ Σ cᵢⱼ(xᵢ+xⱼ−Tᵢⱼ)²   ⇒   ∇J = 0  ⇔  A x = b        */
(function (G) {
  'use strict';
  const VARIABLES = [
    { name: 'Tecnología', desc: 'Presupuesto asignado a software, licencias y servicios digitales' },
    { name: 'Marketing', desc: 'Presupuesto asignado a publicidad y posicionamiento' },
    { name: 'Operaciones', desc: 'Presupuesto asignado a producción, logística y soporte' },
    { name: 'Talento Humano', desc: 'Presupuesto asignado a remuneraciones variables y bienestar' },
    { name: 'Infraestructura', desc: 'Presupuesto asignado a alquileres, equipamiento y mantenimiento' },
    { name: 'Capacitación', desc: 'Presupuesto asignado a formación y certificaciones' },
  ];
  /* Fondos compartidos entre pares de categorías (índices desde 0) */
  const LINKS = [
    { i: 0, j: 1, fondo: 'Plataforma de campañas digitales' },
    { i: 0, j: 2, fondo: 'Automatización de procesos' },
    { i: 1, j: 3, fondo: 'Marca empleadora' },
    { i: 2, j: 3, fondo: 'Personal operativo' },
    { i: 2, j: 4, fondo: 'Mantenimiento de planta' },
    { i: 0, j: 4, fondo: 'Centro de datos' },
    { i: 3, j: 5, fondo: 'Desarrollo del personal' },
    { i: 4, j: 5, fondo: 'Salas y equipos de formación' },
  ];
  const M0 = [320, 180, 420, 260, 220, 150];

  const SCENARIOS = {
    ideal: {
      key: 'ideal', name: 'Ideal', title: 'Situación estable y equilibrada',
      d: [10, 9, 11, 10, 9, 10], m: M0,
      c: [1.5, 1, 1, 1.5, 2, 1, 1, 1.5],
      T: [480, 720, 430, 660, 620, 520, 400, 360],
      description: 'Las seis categorías tienen rigidez similar (dᵢ entre 9 y 11) y comparten fondos de forma moderada. Los objetivos conjuntos son apenas inferiores a la suma de lo solicitado.',
      precond: 'jacobi',
    },
    estres: {
      key: 'estres', name: 'Bajo estrés', title: 'Inflación del 12 % y recorte de fondos',
      d: [7, 5, 9, 8, 10, 6], m: M0.map((v) => Math.round(v * 112) / 100),
      c: [3.5, 2.5, 2.5, 3.5, 4, 2.5, 2.5, 3.5],
      T: [470, 710, 420, 650, 610, 515, 395, 355],
      description: 'Las solicitudes mᵢ suben 12 % por inflación (cambia b), los objetivos conjuntos Tᵢⱼ se recortan y la competencia por fondos cᵢⱼ se intensifica mientras la rigidez propia dᵢ disminuye en casi todas las áreas (cambia A).',
      precond: 'jacobi',
    },
    mal: {
      key: 'mal', name: 'Mal condicionado', title: 'Rigideces en escalas muy distintas',
      d: [0.05, 0.02, 3, 800, 6000, 0.4], m: M0,
      c: [0.5, 12, 0.03, 2, 5, 0.02, 0.2, 150],
      T: [480, 720, 430, 660, 620, 520, 400, 360],
      description: 'Conviven partidas casi libres (Marketing d = 0.02, Tecnología d = 0.05) con partidas rígidas por contratos (Infraestructura d = 6000) y obligaciones laborales (Talento Humano d = 800). La diagonal de A abarca cuatro órdenes de magnitud.',
      precond: 'jacobi',
    },
  };

  /* Construye A y b a partir de los parámetros de negocio. */
  function buildSystem({ d, m, c, T }) {
    const n = d.length;
    const A = d.map((di, i) => d.map((_, j) => (i === j ? di : 0)));
    const b = d.map((di, i) => di * m[i]);
    LINKS.forEach(({ i, j }, k) => {
      if (i >= n || j >= n) return;
      A[i][i] += c[k]; A[j][j] += c[k]; A[i][j] += c[k]; A[j][i] += c[k];
      b[i] += c[k] * T[k]; b[j] += c[k] * T[k];
    });
    const clean = (v) => Math.round(v * 1e6) / 1e6;
    return { A: A.map((f) => f.map(clean)), b: b.map(clean) };
  }

  /* Simulador: aplica inflación, ajuste de objetivos conjuntos e intensidad de competencia. */
  function adjust(key, { inflation = 0, caps = 0, coupling = 1 } = {}) {
    const s = SCENARIOS[key];
    return buildSystem({ d: s.d, m: s.m.map((v) => v * (1 + inflation / 100)), c: s.c.map((v) => v * coupling), T: s.T.map((v) => v * (1 + caps / 100)) });
  }

  function load(key) {
    const s = SCENARIOS[key], sys = buildSystem(s);
    return { ...sys, x0: sys.b.map(() => 0), tol: 1e-6, maxIter: 100, precond: s.precond, omega: 1 };
  }

  G.scenarios = { VARIABLES, LINKS, SCENARIOS, ORDER: ['ideal', 'estres', 'mal'], buildSystem, adjust, load };
})(globalThis.GCP);
