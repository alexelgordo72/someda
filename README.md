# Mantex (mantex-system) - Someda

Sistema de gestion de mantenimiento, rutas operativas, checklists, inventario de repuestos y reportes tecnicos en PDF para **Someda**, desplegado en Linux Debian sobre red **ZeroTier** (`10.147.17.4`), proxy inverso **Nginx**, gestion de procesos **PM2** y tunel seguro **Cloudflare Tunnel**.

## Arquitectura y Despliegue

![Arquitectura de Despliegue y Respaldos de Mantex Someda](docs/images/arquitectura-mantex-someda.svg)

* **Acceso remoto:** Navegador web HTTPS via Cloudflare Tunnel y red ZeroTier (`10.147.17.4`).
* **Proxy inverso (Nginx):** Escucha en el puerto `8085` y enruta `/` hacia `127.0.0.1:8081` y `/api/` hacia `127.0.0.1:8083`.
* **Servicios de aplicacion (PM2):** `mantex-frontend` en el puerto `8081` y `mantex-backend` en el puerto `8083` (Node.js / Express).
* **Base de datos:** PostgreSQL con la base `mantex` (estructura y datos).
* **Respaldo diario (02:00 AM):** `/home/almofa/backups/backup_mantex.sh` genera el paquete `.tar.gz` con volcado SQL y codigo y lo sube a Google Drive (`cuenta configurada en rclone`).
* **Repositorio de codigo:** `https://github.com/alexelgordo72/someda` contiene solo codigo fuente, scripts, diagramas y documentacion (sin respaldos, `.sql`, `.tar.gz`, `.env` ni `node_modules`).

## Flujo Operativo

![Flujo Operativo de Mantenimiento - Someda](docs/images/flujo-operativo-mantex.svg)

1. **Acceso:** Inicio de sesion en `/mantex/login.html` y navegacion al panel en `/mantex/dashboard.html`.
2. **Programacion:** Seleccion de rutas, tipos de mantenimiento y asignacion multiple de tecnicos.
3. **Ejecucion:** Diligenciamiento de checklist con observaciones y validacion de stock de repuestos.
4. **Cierre y PDF:** Registro de costos y acciones con descarga de reporte PDF con identidad de Someda.
5. **Respaldo automatico:** Ejecucion diaria a las 02:00 AM hacia Google Drive.

## Servicios y Puertos

| Componente | Puerto / Destino | Funcion |
| :--- | :--- | :--- |
| Nginx (Mantex) | `10.147.17.4:8085` | Proxy inverso aislado de Mantex (`/` a `8081` y `/api/` a `8083`) |
| Backend Mantex | `127.0.0.1:8083` | API REST en Node.js / Express conectada a PostgreSQL (`mantex`) |
| Frontend Mantex | `127.0.0.1:8081` | Interfaz web (`/mantex/login.html`, `/mantex/dashboard.html`) |
| Respaldo diario | Google Drive (`cuenta configurada en rclone`) | `.tar.gz` diario a las 02:00 AM (retencion local de 14 dias) |
| Repositorio Git | `alexelgordo72/someda` | Solo codigo fuente, `README.md` y `docs/images/*.svg` |

---

## Simulador de Escenarios e IA (Someda)

El modulo de **Simulador de Escenarios** (`/mantex/simulaciones.html`, accesible desde el menu lateral de `dashboard.html` con la paleta corporativa de **Someda**) amplia Mantex para evaluar opciones tecnicas y comerciales antes de ejecutar un proyecto o al proyectar contratos futuros.

### Enfoque de modelos IA y simulacion de escenarios
* **Ejemplo en altura (pintar una pared a 20 m):** Analiza parametros como altura, area, frentes activos, dias objetivo y disponibilidad de equipos, herramientas/stock y personal para generar **3 escenarios comparativos**:
  1. **Escenario 1 - Maxima Velocidad:** Menor plazo estimado mediante mayor cuadrilla y apoyo/uso de equipos y herramientas.
  2. **Escenario 2 - Balance Optimo (Recomendado):** Equilibra plazo, horas-hombre, costo estimado y carga operativa sin saturar otros frentes.
  3. **Escenario 3 - Menor Costo / Maximo Aprovechamiento Interno:** Prioriza recursos propios disponibles y menor costo directo, con mayor duracion en dias.
* **Proyeccion de proyectos futuros ("What-If"):** Permite simular nuevos contratos o frentes simultaneos para anticipar necesidades de personal, equipos y herramientas ante clientes actuales o futuros.
* **Arquitectura y evolucion IA:** Expone `/api/simulaciones/calcular` y `/api/simulaciones/historial` respaldados en PostgreSQL (`simulaciones_escenarios`), combinando reglas y ponderacion operativa determinista con base para evolucionar hacia modelos predictivos con historicos reales y redaccion asistida de propuestas.
## Módulo de Simulación de Escenarios y Machine Learning

Se incorporó un flujo de **Simular → Sugerir Equipos → Ejecutar → Registrar Experiencia → Mejorar** en **Mantex - Someda** sobre PostgreSQL (`mantex`), Node.js/Express (`PM2`), el frontend web y un script base en Python (`scikit-learn`).

### 1. Esquema de Experiencia (`backend/migrations/002_ml_experiencias.sql`)
- **`experiencias_proyectos`**: registra contexto (`tipo_trabajo`, `altura_metros`, `area_m2`, `frentes_activos`, `escenario_elegido`), métricas estimadas vs. reales (`dias_estimados` vs. `dias_reales`, `hh_estimadas` vs. `hh_reales`, `costo_estimado` vs. `costo_real`), desviaciones porcentuales (`desviacion_dias_pct`, `desviacion_hh_pct`), calificación de éxito (`1–5`) y lecciones aprendidas.
- **`experiencia_equipos_detalle`**: vincula cada cierre con `equipos(id)` para guardar horas reales de uso e idoneidad (`adecuado`).

### 2. Recomendación de Equipos y Ajuste Histórico (`backend/controllers/simulacionesController.js`)
- Sugiere equipos del catálogo `equipos` (**Brazo Telescópico**, **Brazo Articulado**, **Elevador de Tijera**, **Vehículo**) según altura, frentes y tipo de ejecución, **independiente de su disponibilidad en tiempo real**.
- Ajusta estimaciones mediante el bloque `aprendizaje` (`fuente`, `muestras_similares`, `muestras_totales`, `multiplicador_dias`, `multiplicador_hh`, `multiplicador_costo`) a partir de las experiencias registradas.

### 3. Endpoints y Frontend
- `POST /api/simulaciones/calcular` y `GET /api/simulaciones/historial`
- `POST /api/simulaciones/experiencia` y `GET /api/simulaciones/experiencias`
- Interfaz en `frontend/mantex/simulaciones.html` con equipos sugeridos, indicador de aprendizaje, formulario de cierre/experiencia y tabla histórica.

### 4. Pipeline ML (`ml/entrenar_modelo.py`)
- Entrena modelos **`RandomForestRegressor`** (`scikit-learn`, `pandas`, `psycopg2`) para `dias_reales` y `hh_reales` cuando hay al menos 10 proyectos cerrados con métricas reales y guarda métricas (`MAE`) en `ml/artifacts/metricas_rf.json`.

### 5. Arranque Automático (`systemd`)
Servicios habilitados para reinicios del servidor: `postgresql`, `pm2-almofa`, `nginx` y `cloudflared`.
