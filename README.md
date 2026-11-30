# Simulador de ajuste presupuestario con Gradientes Conjugados Precondicionado

UMSA · Carrera de Informática · Métodos Numéricos · Mención Desarrollo de Sistemas

**Estudiante:** _(tu nombre)_
**Página publicada:** _(enlace de GitHub Pages)_

## Descripción
Distribuye el presupuesto anual de seis categorías resolviendo `A x = b` (A simétrica definida positiva) en tres escenarios: **Ideal**, **Bajo estrés** y **Mal condicionado**.

## Modelo
```
min J(x) = ½ Σ dᵢ(xᵢ − mᵢ)² + ½ Σ cᵢⱼ(xᵢ + xⱼ − Tᵢⱼ)²
∇J = 0  ⇒  aᵢᵢ = dᵢ + Σ cᵢⱼ ,  aᵢⱼ = cᵢⱼ ,  bᵢ = dᵢmᵢ + Σ cᵢⱼTᵢⱼ
```
Como `xᵀAx = Σ dᵢxᵢ² + Σ cᵢⱼ(xᵢ+xⱼ)² > 0`, A es definida positiva. Los datos son sintéticos, de elaboración propia.

## Funcionalidades
- Solución de referencia por Cholesky, verificada con Gauss con pivoteo parcial.
- GC simple y GCP con Jacobi, SSOR o IC(0).
- Errores absoluto, relativo y porcentual; κ(A) y κ(M⁻¹A).
- Edición dinámica (4 ≤ n ≤ 10), simulador de ajustes, gráficos y tabla comparativa.
- Módulo QA ejecutable en el navegador.

## Instalación y ejecución local
No requiere dependencias ni compilación.
```bash
git clone <URL-del-repositorio>
cd <carpeta>
```
Abrir `index.html` en el navegador, o levantar un servidor con `npm start` y visitar http://localhost:8000.

## Pruebas
```bash
npm test        # requiere Node.js 18 o superior
```
Las pruebas de interfaz (UI-xx) se ejecutan en el módulo 9 de la página.

## Arquitectura
```
index.html        10 módulos
css/styles.css    diseño adaptable
js/config.js      datos del estudiante
js/core/          núcleo numérico puro (sin DOM)
js/ui/            componentes, vistas y controlador
js/qa/tests.js    casos de prueba
tests/run.mjs     ejecución en Node
tools/empaquetar.py  versión de un solo archivo (dist/simulador.html)
```
Flujo: entrada → validación → referencia → GC/GCP → errores y κ → vistas.

## Publicación en GitHub Pages
Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)` → Save.

## Referencias
- Suñagua S., P. (2020). Método de Gradientes Conjugados Precondicionado. *Revista Boliviana de Matemática – UMSA*, 04, 2–7.
- Golub, G. H., & Van Loan, C. F. (2013). *Matrix Computations* (4th ed.). Johns Hopkins University Press.
- Saad, Y. (2003). *Iterative Methods for Sparse Linear Systems* (2nd ed.). SIAM.
