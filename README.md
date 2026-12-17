# SATP-BA: Sistema de Alerta Temprana Pluviométrica (Provincia de Buenos Aires)

Sistema de Información Geográfica (GIS) y Gestión del Riesgo de Desastres (GRD) para el monitoreo de precipitaciones antecedentes (48h) y pronóstico predictivo (72h) para los **135 Municipios de la Provincia de Buenos Aires**, con motor cartográfico vectorial autónomo 100% local.

---

## 🗺️ Características Destacadas de la Versión Actual

1. **Cobertura Total de los 135 Municipios (Partidos) de PBA:**
   - Incorpora la totalidad de los 135 municipios con coordenadas geográficas oficiales, cabeceras distritales y cuencas hidrográficas de desagüe (AMBA, Cuenca del Salado, Zona Norte, Centro, Costa Atlántica, Noroeste, Sudoeste y Sur).
   - Buscador universal integrado con autocompletado en tiempo real para encontrar instantáneamente cualquier municipio de la provincia (ej. *La Plata, Tornquist, Pehuajó, Pergamino, Necochea, Patagones, Chascomús, La Matanza, etc.*).

2. **Mapa GIS Vectorial 100% Autónomo y Local (Sin OpenStreetMap):**
   - **No depende de servidores externos de teselas raster de OpenStreetMap** (los cuales fallan o se bloquean al correr en servidores locales, intranets o sin internet de alta velocidad).
   - Utiliza renderizado vectorial matemático con la silueta geográfica precisa de la Provincia de Buenos Aires, el curso del Río Salado, la Bahía de Samborombón, el Mar Argentino y la proyección cartográfica exacta de cada partido.
   - Soporta controles de zoom, paneo libre, halos semafóricos pulsantes de alerta, e inspección por cursor.

3. **Matriz de Umbrales Hidrometeorológicos Oficial:**
   - Clasificación automática en 4 niveles: **Verde**, **Amarillo**, **Naranja** y **Rojo**.

4. **Sala de Comunicación del Riesgo:**
   - Generación de comunicados preformateados para **WhatsApp**, **Telegram** y **Ficha Técnica Oficial descargable** para Defensa Civil y medios de comunicación.

---

## 🚀 Guía de Instalación y Ejecución Local en tu Computadora (Python / Streamlit)

### 1. Requisitos Previos
- **Python 3.10** o superior instalado.

### 2. Clonar o Descargar el Proyecto
```bash
cd satp-ba
```

### 3. Crear y Activar un Entorno Virtual
- **En Linux / macOS:**
  ```bash
  python3 -m venv venv
  source venv/bin/activate
  ```

- **En Windows (PowerShell / Símbolo de Sistema):**
  ```powershell
  python -m venv venv
  venv\Scripts\activate
  ```

### 4. Instalar Dependencias
```bash
pip install -r requirements.txt
```

### 5. Iniciar la Aplicación
```bash
streamlit run app.py
```
La aplicación abrirá automáticamente en tu navegador en `http://localhost:8501`.

---

## 📂 Arquitectura de Archivos

- `app.py`: Tablero de control en Streamlit con mapa GIS vectorial autónomo local (sin OSM), buscador de los 135 municipios, series temporales Plotly y sala de comunicación.
- `satp_core.py`: Catálogo de los 135 municipios de PBA con coordenadas y cuencas, integración con Open-Meteo, cálculo de métricas de series temporales y motor de alertas.
- `src/`: Aplicación Web React + TypeScript + Tailwind con motor cartográfico SVG de alta resolución ejecutándose en el entorno de desarrollo.
- `requirements.txt`: Dependencias Python fijadas (`streamlit`, `plotly`, `pandas`, `requests`, `numpy`).

---

## 🚦 Matriz Operativa de Decisión

| Nivel | Color | Criterio Pluviométrico | Acción de Protección Civil |
| :--- | :--- | :--- | :--- |
| **VERDE** | `#16A34A` | Lluvia 24h &lt; 15 mm y Pronóstico 72h &lt; 20 mm | Vigilancia meteorológica pasiva y mantenimiento ordinario. |
| **AMARILLO** | `#EAB308` | Lluvia 24h entre 15 y 40 mm ó Pico &gt; 20 mm/h | Limpieza de sumideros y guardia preventiva en pasos bajo nivel. |
| **NARANJA** | `#EA580C` | Lluvia 24h entre 40 y 70 mm ó Pico &gt; 35 mm/h | Alistamiento de cuadrillas, control de compuertas y bombas pluviales. |
| **ROJO** | `#DC2626` | Lluvia 24h &gt; 70 mm, ó Acumulado 72h &gt; 100 mm, ó Pico &gt; 50 mm/h | Activación del COE, apertura de centros de evacuados y rescate pluvial. |
