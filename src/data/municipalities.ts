import { Municipality } from '../types/satp';

// Catálogo Oficial Completo de las 80 Localidades (61 Municipios + 19 Comisiones de Fomento)
// cubriendo los 22 Departamentos de la Provincia de La Pampa
export const LOCALIDADES_LA_PAMPA: Municipality[] = [
  // --- Capital / Centro (9 localidades) ---
  {
    id: 'santa-rosa',
    nombre: 'Santa Rosa',
    lat: -36.6167,
    lon: -64.2833,
    zona: 'Capital / Centro',
    cuenca: 'Bajo Giuliani / Laguna Don Tomás',
    cabecera: 'Depto. Capital',
    habitantesAprox: '115.000 hab.'
  },
  {
    id: 'toay',
    nombre: 'Toay',
    lat: -36.6744,
    lon: -64.3778,
    zona: 'Capital / Centro',
    cuenca: 'Cuenca Endorreica Santa Rosa–Toay',
    cabecera: 'Depto. Toay',
    habitantesAprox: '17.500 hab.'
  },
  {
    id: 'anguil',
    nombre: 'Anguil',
    lat: -36.5333,
    lon: -64.0167,
    zona: 'Capital / Centro',
    cuenca: 'Bajos Centrales / Laguna de Anguil',
    cabecera: 'Depto. Capital',
    habitantesAprox: '2.300 hab.'
  },
  {
    id: 'uriburu',
    nombre: 'Uriburu',
    lat: -36.5167,
    lon: -63.8667,
    zona: 'Capital / Centro',
    cuenca: 'Laguna Ojo de Agua / Planicie Central',
    cabecera: 'Depto. Catriló',
    habitantesAprox: '1.500 hab.'
  },
  {
    id: 'lonquimay',
    nombre: 'Lonquimay',
    lat: -36.4667,
    lon: -63.6167,
    zona: 'Capital / Centro',
    cuenca: 'Cuencas Endorreicas del Este Pampeano',
    cabecera: 'Depto. Catriló',
    habitantesAprox: '1.900 hab.'
  },
  {
    id: 'catrilo',
    nombre: 'Catriló',
    lat: -36.4083,
    lon: -63.4214,
    zona: 'Capital / Centro',
    cuenca: 'Límite Meridiano V / Lagunas del Este',
    cabecera: 'Depto. Catriló',
    habitantesAprox: '4.700 hab.'
  },
  {
    id: 'winifreda',
    nombre: 'Winifreda',
    lat: -36.2286,
    lon: -64.2347,
    zona: 'Capital / Centro',
    cuenca: 'Planicie Medanosa Central',
    cabecera: 'Depto. Conhelo',
    habitantesAprox: '3.400 hab.'
  },
  {
    id: 'mauricio-mayer',
    nombre: 'Mauricio Mayer',
    lat: -36.1333,
    lon: -64.0333,
    zona: 'Capital / Centro',
    cuenca: 'Bajos Centrales de Conhelo',
    cabecera: 'Depto. Conhelo',
    habitantesAprox: '650 hab.'
  },
  {
    id: 'ataliva-roca',
    nombre: 'Ataliva Roca',
    lat: -37.0333,
    lon: -64.2833,
    zona: 'Capital / Centro',
    cuenca: 'Valle Argentino / Lagunas de Utracán',
    cabecera: 'Depto. Utracán',
    habitantesAprox: '900 hab.'
  },

  // --- Noreste (15 localidades) ---
  {
    id: 'general-pico',
    nombre: 'General Pico',
    lat: -35.6566,
    lon: -63.7568,
    zona: 'Noreste',
    cuenca: 'Canal Colector General Pico / Lagunas del Noreste',
    cabecera: 'Depto. Maracó',
    habitantesAprox: '67.000 hab.'
  },
  {
    id: 'intendente-alvear',
    nombre: 'Intendente Alvear',
    lat: -35.2333,
    lon: -63.5917,
    zona: 'Noreste',
    cuenca: 'Cuenca Río Quinto (Popopis) / Bañados del Noreste',
    cabecera: 'Depto. Chapaleufú',
    habitantesAprox: '8.500 hab.'
  },
  {
    id: 'bernardo-larroude',
    nombre: 'Bernardo Larroudé',
    lat: -35.0250,
    lon: -63.5833,
    zona: 'Noreste',
    cuenca: 'Desborde Río Quinto (Popopis) / Límite Córdoba',
    cabecera: 'Depto. Chapaleufú',
    habitantesAprox: '1.900 hab.'
  },
  {
    id: 'coronel-hilario-lagos',
    nombre: 'Coronel Hilario Lagos',
    lat: -35.0167,
    lon: -63.9167,
    zona: 'Noreste',
    cuenca: 'Cuenca Río Quinto / Lagunas del Norte',
    cabecera: 'Depto. Chapaleufú',
    habitantesAprox: '850 hab.'
  },
  {
    id: 'sarah',
    nombre: 'Sarah',
    lat: -35.0333,
    lon: -63.7000,
    zona: 'Noreste',
    cuenca: 'Llanura Fluvial Río Quinto',
    cabecera: 'Depto. Chapaleufú',
    habitantesAprox: '350 hab.'
  },
  {
    id: 'ceballos',
    nombre: 'Ceballos',
    lat: -35.2833,
    lon: -63.7500,
    zona: 'Noreste',
    cuenca: 'Bajos de Chapaleufú / Río Quinto',
    cabecera: 'Depto. Chapaleufú',
    habitantesAprox: '450 hab.'
  },
  {
    id: 'vertiz',
    nombre: 'Vértiz',
    lat: -35.3833,
    lon: -63.9167,
    zona: 'Noreste',
    cuenca: 'Planicie Lagunar Maracó–Chapaleufú',
    cabecera: 'Depto. Chapaleufú',
    habitantesAprox: '800 hab.'
  },
  {
    id: 'speluzzi',
    nombre: 'Speluzzi',
    lat: -35.5833,
    lon: -63.8167,
    zona: 'Noreste',
    cuenca: 'Sistema Lagunar de General Pico',
    cabecera: 'Depto. Maracó',
    habitantesAprox: '550 hab.'
  },
  {
    id: 'dorila',
    nombre: 'Dorila',
    lat: -35.7833,
    lon: -63.6833,
    zona: 'Noreste',
    cuenca: 'Planicie Endorreica de Maracó',
    cabecera: 'Depto. Maracó',
    habitantesAprox: '800 hab.'
  },
  {
    id: 'agustoni',
    nombre: 'Agustoni',
    lat: -35.8167,
    lon: -63.4833,
    zona: 'Noreste',
    cuenca: 'Bajos del Meridiano V',
    cabecera: 'Depto. Maracó',
    habitantesAprox: '400 hab.'
  },
  {
    id: 'quemu-quemu',
    nombre: 'Quemú Quemú',
    lat: -36.0539,
    lon: -63.5625,
    zona: 'Noreste',
    cuenca: 'Lagunas Encadenadas del Este',
    cabecera: 'Depto. Quemú Quemú',
    habitantesAprox: '4.200 hab.'
  },
  {
    id: 'miguel-cane',
    nombre: 'Miguel Cané',
    lat: -36.1628,
    lon: -63.5050,
    zona: 'Noreste',
    cuenca: 'Bajos de Quemú Quemú / Meridiano V',
    cabecera: 'Depto. Quemú Quemú',
    habitantesAprox: '950 hab.'
  },
  {
    id: 'colonia-baron',
    nombre: 'Colonia Barón',
    lat: -36.1500,
    lon: -63.8500,
    zona: 'Noreste',
    cuenca: 'Planicie Agropecuaria del Este',
    cabecera: 'Depto. Quemú Quemú',
    habitantesAprox: '3.400 hab.'
  },
  {
    id: 'villa-mirasol',
    nombre: 'Villa Mirasol',
    lat: -36.0500,
    lon: -63.8500,
    zona: 'Noreste',
    cuenca: 'Bajos de Villa Mirasol',
    cabecera: 'Depto. Quemú Quemú',
    habitantesAprox: '700 hab.'
  },
  {
    id: 'relmo',
    nombre: 'Relmo',
    lat: -36.2500,
    lon: -63.5500,
    zona: 'Noreste',
    cuenca: 'Cuencas Cerradas del Este',
    cabecera: 'Depto. Quemú Quemú',
    habitantesAprox: '200 hab.'
  },

  // --- Norte (19 localidades) ---
  {
    id: 'realico',
    nombre: 'Realicó',
    lat: -35.0394,
    lon: -64.2486,
    zona: 'Norte',
    cuenca: 'Cuenca Norte / Interfluvio Río Quinto',
    cabecera: 'Depto. Realicó',
    habitantesAprox: '8.800 hab.'
  },
  {
    id: 'ingeniero-luiggi',
    nombre: 'Ingeniero Luiggi',
    lat: -35.3833,
    lon: -64.4667,
    zona: 'Norte',
    cuenca: 'Planicie Norte / Bajos de Luiggi',
    cabecera: 'Depto. Realicó',
    habitantesAprox: '5.300 hab.'
  },
  {
    id: 'parera',
    nombre: 'Parera',
    lat: -35.1467,
    lon: -64.5000,
    zona: 'Norte',
    cuenca: 'Cuencas Endorreicas del Norte',
    cabecera: 'Depto. Rancul',
    habitantesAprox: '2.600 hab.'
  },
  {
    id: 'rancul',
    nombre: 'Rancul',
    lat: -35.0667,
    lon: -64.6833,
    zona: 'Norte',
    cuenca: 'Médanos y Bajos del Noroeste Pampeano',
    cabecera: 'Depto. Rancul',
    habitantesAprox: '4.100 hab.'
  },
  {
    id: 'quetrequen',
    nombre: 'Quetrequén',
    lat: -35.0500,
    lon: -64.5833,
    zona: 'Norte',
    cuenca: 'Planicie Norte / Límite Córdoba',
    cabecera: 'Depto. Rancul',
    habitantesAprox: '500 hab.'
  },
  {
    id: 'maisonnave',
    nombre: 'Maisonnave',
    lat: -35.0333,
    lon: -64.3833,
    zona: 'Norte',
    cuenca: 'Bajos del Límite Norte',
    cabecera: 'Depto. Realicó',
    habitantesAprox: '350 hab.'
  },
  {
    id: 'adolfo-van-praet',
    nombre: 'Adolfo Van Praet',
    lat: -35.0167,
    lon: -64.0500,
    zona: 'Norte',
    cuenca: 'Zona de Influencia Río Quinto',
    cabecera: 'Depto. Realicó',
    habitantesAprox: '350 hab.'
  },
  {
    id: 'falucho',
    nombre: 'Falucho',
    lat: -35.1167,
    lon: -64.0833,
    zona: 'Norte',
    cuenca: 'Bajos de Realicó',
    cabecera: 'Depto. Realicó',
    habitantesAprox: '250 hab.'
  },
  {
    id: 'alta-italia',
    nombre: 'Alta Italia',
    lat: -35.3333,
    lon: -64.1167,
    zona: 'Norte',
    cuenca: 'Sistema Lagunar Norte',
    cabecera: 'Depto. Realicó',
    habitantesAprox: '1.500 hab.'
  },
  {
    id: 'embajador-martini',
    nombre: 'Embajador Martini',
    lat: -35.3833,
    lon: -64.2833,
    zona: 'Norte',
    cuenca: 'Bajos de Embajador Martini',
    cabecera: 'Depto. Realicó',
    habitantesAprox: '1.500 hab.'
  },
  {
    id: 'caleufu',
    nombre: 'Caleufú',
    lat: -35.5950,
    lon: -64.5500,
    zona: 'Norte',
    cuenca: 'Planicie Medanosa de Rancul',
    cabecera: 'Depto. Rancul',
    habitantesAprox: '2.500 hab.'
  },
  {
    id: 'arata',
    nombre: 'Arata',
    lat: -35.6333,
    lon: -64.3167,
    zona: 'Norte',
    cuenca: 'Bajos de Trenel',
    cabecera: 'Depto. Trenel',
    habitantesAprox: '1.300 hab.'
  },
  {
    id: 'trenel',
    nombre: 'Trenel',
    lat: -35.7000,
    lon: -64.1333,
    zona: 'Norte',
    cuenca: 'Sistema Lagunar Trenel–Metileo',
    cabecera: 'Depto. Trenel',
    habitantesAprox: '4.300 hab.'
  },
  {
    id: 'metileo',
    nombre: 'Metileo',
    lat: -35.7500,
    lon: -63.9333,
    zona: 'Norte',
    cuenca: 'Lagunas de Metileo / Maracó',
    cabecera: 'Depto. Trenel',
    habitantesAprox: '600 hab.'
  },
  {
    id: 'monte-nievas',
    nombre: 'Monte Nievas',
    lat: -35.8667,
    lon: -64.1667,
    zona: 'Norte',
    cuenca: 'Bajos de Castex–Monte Nievas',
    cabecera: 'Depto. Conhelo',
    habitantesAprox: '650 hab.'
  },
  {
    id: 'eduardo-castex',
    nombre: 'Eduardo Castex',
    lat: -35.9150,
    lon: -64.2944,
    zona: 'Norte',
    cuenca: 'Cuenca Endorreica Central / Castex',
    cabecera: 'Depto. Conhelo',
    habitantesAprox: '10.800 hab.'
  },
  {
    id: 'conhello',
    nombre: 'Conhello',
    lat: -36.0000,
    lon: -64.5833,
    zona: 'Norte',
    cuenca: 'Caldenal y Bajos de Conhelo',
    cabecera: 'Depto. Conhelo',
    habitantesAprox: '600 hab.'
  },
  {
    id: 'la-maruja',
    nombre: 'La Maruja',
    lat: -35.6667,
    lon: -64.9333,
    zona: 'Norte',
    cuenca: 'Médanos del Límite con San Luis',
    cabecera: 'Depto. Rancul',
    habitantesAprox: '1.300 hab.'
  },
  {
    id: 'pichi-huinca',
    nombre: 'Pichi Huinca',
    lat: -35.6833,
    lon: -64.7500,
    zona: 'Norte',
    cuenca: 'Caldenal Norte',
    cabecera: 'Depto. Rancul',
    habitantesAprox: '400 hab.'
  },

  // --- Este y Sudeste (15 localidades) ---
  {
    id: 'macachin',
    nombre: 'Macachín',
    lat: -37.1333,
    lon: -63.6667,
    zona: 'Este y Sudeste',
    cuenca: 'Salinas Grandes de Hidalgo / Valle de Macachín',
    cabecera: 'Depto. Atreucó',
    habitantesAprox: '5.700 hab.'
  },
  {
    id: 'miguel-riglos',
    nombre: 'Miguel Riglos',
    lat: -36.8500,
    lon: -63.7333,
    zona: 'Este y Sudeste',
    cuenca: 'Lagunas de Atreucó',
    cabecera: 'Depto. Atreucó',
    habitantesAprox: '2.600 hab.'
  },
  {
    id: 'doblas',
    nombre: 'Doblas',
    lat: -37.1500,
    lon: -64.0167,
    zona: 'Este y Sudeste',
    cuenca: 'Valle de Quehué–Doblas',
    cabecera: 'Depto. Atreucó',
    habitantesAprox: '2.000 hab.'
  },
  {
    id: 'rolon',
    nombre: 'Rolón',
    lat: -37.2000,
    lon: -63.4500,
    zona: 'Este y Sudeste',
    cuenca: 'Límite Meridiano V / Lagunas del Sudeste',
    cabecera: 'Depto. Atreucó',
    habitantesAprox: '850 hab.'
  },
  {
    id: 'tomas-m-de-anchorena',
    nombre: 'Tomás M. de Anchorena',
    lat: -36.7500,
    lon: -63.5333,
    zona: 'Este y Sudeste',
    cuenca: 'Bajos del Este / Anchorena',
    cabecera: 'Depto. Atreucó',
    habitantesAprox: '450 hab.'
  },
  {
    id: 'alpachiri',
    nombre: 'Alpachiri',
    lat: -37.3750,
    lon: -63.7750,
    zona: 'Este y Sudeste',
    cuenca: 'Valle de Alpachiri / Laguna Guatraché',
    cabecera: 'Depto. Guatraché',
    habitantesAprox: '2.000 hab.'
  },
  {
    id: 'guatrache',
    nombre: 'Guatraché',
    lat: -37.6667,
    lon: -63.5333,
    zona: 'Este y Sudeste',
    cuenca: 'Laguna de Guatraché / Cuenca Salina Sudeste',
    cabecera: 'Depto. Guatraché',
    habitantesAprox: '5.300 hab.'
  },
  {
    id: 'general-campos',
    nombre: 'General Manuel Campos',
    lat: -37.4500,
    lon: -63.5833,
    zona: 'Este y Sudeste',
    cuenca: 'Planicie del Sudeste Pampeano',
    cabecera: 'Depto. Guatraché',
    habitantesAprox: '1.200 hab.'
  },
  {
    id: 'colonia-santa-teresa',
    nombre: 'Colonia Santa Teresa',
    lat: -37.5667,
    lon: -63.4167,
    zona: 'Este y Sudeste',
    cuenca: 'Límite Meridiano V / Guatraché',
    cabecera: 'Depto. Guatraché',
    habitantesAprox: '550 hab.'
  },
  {
    id: 'peru',
    nombre: 'Perú',
    lat: -37.6500,
    lon: -64.1167,
    zona: 'Este y Sudeste',
    cuenca: 'Valle de Perú / Salitrales',
    cabecera: 'Depto. Guatraché',
    habitantesAprox: '150 hab.'
  },
  {
    id: 'general-san-martin',
    nombre: 'General San Martín',
    lat: -37.9833,
    lon: -63.6000,
    zona: 'Este y Sudeste',
    cuenca: 'Salina Colorada Grande / Hucal',
    cabecera: 'Depto. Hucal',
    habitantesAprox: '2.800 hab.'
  },
  {
    id: 'jacinto-arauz',
    nombre: 'Jacinto Arauz',
    lat: -38.0833,
    lon: -63.4333,
    zona: 'Este y Sudeste',
    cuenca: 'Cuenca Salina del Sudeste / Meridiano V',
    cabecera: 'Depto. Hucal',
    habitantesAprox: '2.700 hab.'
  },
  {
    id: 'bernasconi',
    nombre: 'Bernasconi',
    lat: -37.9000,
    lon: -63.7333,
    zona: 'Este y Sudeste',
    cuenca: 'Valle de Hucal / Laguna Colorada',
    cabecera: 'Depto. Hucal',
    habitantesAprox: '2.100 hab.'
  },
  {
    id: 'abramo',
    nombre: 'Abramo',
    lat: -37.8833,
    lon: -63.8500,
    zona: 'Este y Sudeste',
    cuenca: 'Bajos de Hucal',
    cabecera: 'Depto. Hucal',
    habitantesAprox: '500 hab.'
  },
  {
    id: 'cuchillo-co',
    nombre: 'Cuchillo Có',
    lat: -38.3333,
    lon: -64.6167,
    zona: 'Este y Sudeste',
    cuenca: 'Sierras de Lihuel Calel / Salitral de la Perra',
    cabecera: 'Depto. Lihuel Calel',
    habitantesAprox: '250 hab.'
  },

  // --- Centro-Oeste (12 localidades) ---
  {
    id: 'general-acha',
    nombre: 'General Acha',
    lat: -37.3769,
    lon: -64.6043,
    zona: 'Centro-Oeste',
    cuenca: 'Valle Argentino / Laguna de Utracán',
    cabecera: 'Depto. Utracán',
    habitantesAprox: '14.500 hab.'
  },
  {
    id: 'quehue',
    nombre: 'Quehué',
    lat: -37.1333,
    lon: -64.5667,
    zona: 'Centro-Oeste',
    cuenca: 'Valle de Quehué',
    cabecera: 'Depto. Utracán',
    habitantesAprox: '550 hab.'
  },
  {
    id: 'colonia-santa-maria',
    nombre: 'Colonia Santa María',
    lat: -37.4167,
    lon: -64.1833,
    zona: 'Centro-Oeste',
    cuenca: 'Valle de Santa María',
    cabecera: 'Depto. Utracán',
    habitantesAprox: '400 hab.'
  },
  {
    id: 'unanue',
    nombre: 'Unanue',
    lat: -37.5500,
    lon: -64.3667,
    zona: 'Centro-Oeste',
    cuenca: 'Bajos del Valle Argentino Sur',
    cabecera: 'Depto. Utracán',
    habitantesAprox: '200 hab.'
  },
  {
    id: 'chacharramendi',
    nombre: 'Chacharramendi',
    lat: -37.3167,
    lon: -65.6500,
    zona: 'Centro-Oeste',
    cuenca: 'Meseta Central / Estepa Pampeana',
    cabecera: 'Depto. Utracán',
    habitantesAprox: '300 hab.'
  },
  {
    id: 'victorica',
    nombre: 'Victorica',
    lat: -36.2153,
    lon: -65.4369,
    zona: 'Centro-Oeste',
    cuenca: 'Caldenal del Oeste / Bajos de Loventué',
    cabecera: 'Depto. Loventué',
    habitantesAprox: '7.200 hab.'
  },
  {
    id: 'telen',
    nombre: 'Telén',
    lat: -36.2667,
    lon: -65.5000,
    zona: 'Centro-Oeste',
    cuenca: 'Bosque de Caldén / Planicie de Loventué',
    cabecera: 'Depto. Loventué',
    habitantesAprox: '1.600 hab.'
  },
  {
    id: 'luan-toro',
    nombre: 'Luan Toro',
    lat: -36.2000,
    lon: -65.0667,
    zona: 'Centro-Oeste',
    cuenca: 'Caldenal Central',
    cabecera: 'Depto. Loventué',
    habitantesAprox: '900 hab.'
  },
  {
    id: 'carro-quemado',
    nombre: 'Carro Quemado',
    lat: -36.4667,
    lon: -65.3333,
    zona: 'Centro-Oeste',
    cuenca: 'Caldenal de Loventué',
    cabecera: 'Depto. Loventué',
    habitantesAprox: '500 hab.'
  },
  {
    id: 'loventue',
    nombre: 'Loventué',
    lat: -36.1833,
    lon: -65.3000,
    zona: 'Centro-Oeste',
    cuenca: 'Médanos de Loventué',
    cabecera: 'Depto. Loventué',
    habitantesAprox: '200 hab.'
  },
  {
    id: 'rucanelo',
    nombre: 'Rucanelo',
    lat: -36.0333,
    lon: -64.8667,
    zona: 'Centro-Oeste',
    cuenca: 'Transición Caldenal–Planicie',
    cabecera: 'Depto. Conhelo',
    habitantesAprox: '400 hab.'
  },
  {
    id: 'la-reforma',
    nombre: 'La Reforma',
    lat: -37.5500,
    lon: -66.2333,
    zona: 'Centro-Oeste',
    cuenca: 'Sistema Río Salado–Chadileuvú',
    cabecera: 'Depto. Limay Mahuida',
    habitantesAprox: '250 hab.'
  },

  // --- Oeste (5 localidades) ---
  {
    id: 'santa-isabel',
    nombre: 'Santa Isabel',
    lat: -36.2286,
    lon: -66.9394,
    zona: 'Oeste',
    cuenca: 'Cuenca Río Salado–Chadileuvú y Bañados del Atuel',
    cabecera: 'Depto. Chalileo',
    habitantesAprox: '3.400 hab.'
  },
  {
    id: 'algarrobo-del-aguila',
    nombre: 'Algarrobo del Águila',
    lat: -36.4000,
    lon: -67.1433,
    zona: 'Oeste',
    cuenca: 'Bañados del Río Atuel Inferior',
    cabecera: 'Depto. Chical Co',
    habitantesAprox: '900 hab.'
  },
  {
    id: 'la-humada',
    nombre: 'La Humada',
    lat: -36.3500,
    lon: -68.0167,
    zona: 'Oeste',
    cuenca: 'Meseta Basáltica del Oeste / Límite Mendoza',
    cabecera: 'Depto. Chical Co',
    habitantesAprox: '900 hab.'
  },
  {
    id: 'limay-mahuida',
    nombre: 'Limay Mahuida',
    lat: -37.1667,
    lon: -66.6833,
    zona: 'Oeste',
    cuenca: 'Tramo Medio Río Salado–Chadileuvú',
    cabecera: 'Depto. Limay Mahuida',
    habitantesAprox: '400 hab.'
  },
  {
    id: 'puelen',
    nombre: 'Puelén',
    lat: -37.3833,
    lon: -67.6167,
    zona: 'Oeste',
    cuenca: 'Meseta del Oeste / Arroyo de Puelén',
    cabecera: 'Depto. Puelén',
    habitantesAprox: '950 hab.'
  },

  // --- Sur / Río Colorado (5 localidades) ---
  {
    id: 'veinticinco-de-mayo',
    nombre: '25 de Mayo',
    lat: -37.7758,
    lon: -67.7164,
    zona: 'Sur / Río Colorado',
    cuenca: 'Sistema Bajo Riego Río Colorado / Puente Dique',
    cabecera: 'Depto. Puelén',
    habitantesAprox: '11.200 hab.'
  },
  {
    id: 'casa-de-piedra',
    nombre: 'Casa de Piedra',
    lat: -38.1556,
    lon: -67.1983,
    zona: 'Sur / Río Colorado',
    cuenca: 'Embalse y Presa Casa de Piedra (Río Colorado)',
    cabecera: 'Depto. Puelén',
    habitantesAprox: '300 hab.'
  },
  {
    id: 'gobernador-duval',
    nombre: 'Gobernador Duval',
    lat: -38.7417,
    lon: -66.4389,
    zona: 'Sur / Río Colorado',
    cuenca: 'Valle Medio del Río Colorado',
    cabecera: 'Depto. Curacó',
    habitantesAprox: '550 hab.'
  },
  {
    id: 'puelches',
    nombre: 'Puelches',
    lat: -38.1417,
    lon: -65.9167,
    zona: 'Sur / Río Colorado',
    cuenca: 'Lagunas La Dulce y Urre Lauquen / Río Curacó',
    cabecera: 'Depto. Curacó',
    habitantesAprox: '500 hab.'
  },
  {
    id: 'la-adela',
    nombre: 'La Adela',
    lat: -38.9833,
    lon: -64.0833,
    zona: 'Sur / Río Colorado',
    cuenca: 'Valle Medio del Río Colorado / Límite Río Negro',
    cabecera: 'Depto. Caleu Caleu',
    habitantesAprox: '2.900 hab.'
  }
];

// Helper para búsqueda indexada instantánea
export function searchMunicipality(query: string): Municipality[] {
  const clean = query.trim().toLowerCase();
  if (!clean) return LOCALIDADES_LA_PAMPA;
  return LOCALIDADES_LA_PAMPA.filter(m =>
    m.nombre.toLowerCase().includes(clean) ||
    m.cabecera.toLowerCase().includes(clean) ||
    m.cuenca.toLowerCase().includes(clean) ||
    m.zona.toLowerCase().includes(clean)
  );
}
