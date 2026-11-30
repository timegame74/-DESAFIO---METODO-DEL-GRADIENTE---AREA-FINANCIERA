// Ejecuta en Node los mismos casos de prueba del módulo QA: npm test
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
['core/linalg', 'core/direct', 'core/eigen', 'core/precond', 'core/pcg', 'core/validate', 'core/scenarios', 'core/analysis', 'qa/tests']
  .forEach((f) => require(`../js/${f}.js`));
const rows = globalThis.GCP.qa.coreTests();
rows.forEach((r) => console.log(`${r.ok ? 'OK   ' : 'FALLA'} ${r.id} ${r.caso} -> ${r.obtenido}`));
const failed = rows.filter((r) => !r.ok).length;
console.log(`\n${rows.length - failed}/${rows.length} pruebas aprobadas`);
process.exit(failed ? 1 : 0);
