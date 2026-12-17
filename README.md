# SATP-LP: Sistema de Alerta Temprana Pluviométrica · Provincia de La Pampa

Plataforma web de monitoreo hidrometeorológico, eólico e hidrológico en tiempo real para las **80 localidades de los 22 departamentos de la Provincia de La Pampa**, integrada con el **SAT Triprovincial de la Cuenca del Río V** y accesos directos a las alertas oficiales del **Servicio Meteorológico Nacional (SMN)**.

Funciona 100% en el navegador (aplicación estática React + Vite), sin servidor ni claves API privadas requeridas, lista para publicarse en **GitHub Pages**.

---

## Funcionalidades Principales

- **Pantallazo Rápido en Tiempo Real (Portada):** Detección automática de localidades con precipitación o tormentas activas en el momento (Open-Meteo `current` + códigos WMO), resumen de últimas 3h, próximas 3h y 24h, junto con acceso directo al Sistema de Alerta Temprana del SMN, Avisos a Muy Corto Plazo, Radar y Satélite.
- **Mapa Cartográfico Vectorial de La Pampa:** Cobertura de 80 localidades con capas interactivas de lluvia observada (24h/48h), pronóstico (24h/48h/72h), humedad real del suelo (0–7 cm y 7–28 cm en m³/m³), ráfagas de viento y superposición en vivo de estaciones INA de la Cuenca del Río V.
- **Integración Cuenca del Río V:** Pestaña dedicada con la web oficial del SAT Cuenca del Río V integrada y vista de cruce hidrológico con la saturación de suelos del norte pampeano.
- **Carga de Reportes Locales (Excel / Manual):** Permite cargar mediciones oficiales de pluviómetros o anemómetros locales con caducidad automática a las 24 horas.
- **Informe Ejecutivo Provincial:** Vista consolidada con alertas, balance 24h, humedad del suelo (con detalle de localidades saturadas), pronóstico 72h, matriz regional y sección de Cuenca del Río V, exportable en **PDF/HTML imprimible**, **CSV** y **parte para WhatsApp**.
- **Sala de Comunicación del Riesgo:** Generación de comunicados listos para WhatsApp, Telegram y ficha técnica descargable.

---

## Publicar en GitHub Pages (automático)

Este repositorio ya incluye el flujo de trabajo `.github/workflows/deploy.yml` y rutas relativas (`base: './'` en `vite.config.ts`):

1. Subí el repositorio a GitHub.
2. Ingresá a **Settings → Pages** en tu repositorio.
3. En **Build and deployment → Source**, seleccioná **GitHub Actions**.
4. En el siguiente push a `main` (o ejecutando el workflow manualmente desde la pestaña **Actions**), tu sitio quedará publicado automáticamente en `https://<tu-usuario>.github.io/<nombre-del-repo>/`.

---

## Ejecución Local

Requisitos: **Node.js 20+** (recomendado Node 22).

```bash
npm install
npm run dev
```

La aplicación quedará disponible en `http://localhost:3000`.

Para generar la compilación de producción:

```bash
npm run build
npm run preview
```

---

## Fuentes de Datos Públicas

- **Open-Meteo API:** Precipitación actual, códigos WMO, pronóstico horario 72h, historial 48h, ráfagas a 10m y humedad volumétrica del suelo (0–7 cm y 7–28 cm).
- **SAT Triprovincial Cuenca del Río V:** Niveles hidrométricos INA, variaciones y ventana de tránsito de onda hacia el norte de La Pampa.
- **Servicio Meteorológico Nacional (SMN):** Enlaces directos oficiales a Alertas, Avisos a Muy Corto Plazo, Radar y Satélite.
