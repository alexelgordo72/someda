# Mantex (mantex-system) - Someda

Sistema de gestion de mantenimiento, rutas operativas, checklists, inventario de repuestos y reportes tecnicos en PDF para **Someda**, desplegado en Linux Debian sobre red **ZeroTier** (`10.147.17.4`), proxy inverso **Nginx**, gestion de procesos **PM2** y tunel seguro **Cloudflare Tunnel**.

## Arquitectura y Despliegue

![Arquitectura de Despliegue y Respaldos de Mantex Someda](docs/images/arquitectura-mantex-someda.svg)

* **Acceso remoto:** Navegador web HTTPS via Cloudflare Tunnel y red ZeroTier (`10.147.17.4`).
* **Proxy inverso (Nginx):** Escucha en el puerto `8085` y enruta `/` hacia `127.0.0.1:8081` y `/api/` hacia `127.0.0.1:8083`.
* **Servicios de aplicacion (PM2):** `mantex-frontend` en el puerto `8081` y `mantex-backend` en el puerto `8083` (Node.js / Express).
* **Base de datos:** PostgreSQL con la base `mantex` (estructura y datos).
* **Respaldo diario (02:00 AM):** `/home/almofa/backups/backup_mantex.sh` genera el paquete `.tar.gz` con volcado SQL y codigo y lo sube a Google Drive (`alexelgordo@gmail.com`).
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
| Respaldo diario | Google Drive (`alexelgordo@gmail.com`) | `.tar.gz` diario a las 02:00 AM (retencion local de 14 dias) |
| Repositorio Git | `alexelgordo72/someda` | Solo codigo fuente, `README.md` y `docs/images/*.svg` |
