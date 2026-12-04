import {
  BiomeId,
  EquipmentDefinition,
  FieldClueDefinition,
  MissionDefinition,
  MissionInteractable,
  RescueAnimalDefinition,
  SampleNodeDefinition,
  SpeciesDefinition,
  TrophicLinkDefinition,
} from './types';

export const WORLD_RADIUS = 164;
export const PLAYABLE_RADIUS = 148;
export const WATER_LEVEL = -0.35;

export const LAKE_CENTER_X = -38;
export const LAKE_CENTER_Z = 34;

export const COAST_CENTER_X = -88;
export const COAST_CENTER_Z = 6;

export const CANYON_CENTER_X = 68;
export const CANYON_CENTER_Z = 64;

export const VOLCANO_CENTER_X = 78;
export const VOLCANO_CENTER_Z = -76;

export const BIOME_LABELS: Record<BiomeId, { name: string; subtitle: string; color: string }> = {
  bosque: {
    name: 'Bosque Templado',
    subtitle: 'Pinos, robles y estación base',
    color: '#34d399',
  },
  humedal: {
    name: 'Humedal y Laguna',
    subtitle: 'Aguas someras, juncos y aves acuáticas',
    color: '#38bdf8',
  },
  pradera: {
    name: 'Pradera Alpina',
    subtitle: 'Laderas soleadas, mirador y polinizadores',
    color: '#fbbf24',
  },
  claro: {
    name: 'Claro Ancestral',
    subtitle: 'Ruinas cubiertas de musgo y bioluminiscencia',
    color: '#a78bfa',
  },
  canon: {
    name: 'Cañón de Basalto',
    subtitle: 'Columnas volcánicas, géiseres y flora árida',
    color: '#fb7185',
  },
  costa: {
    name: 'Costa de Manglar',
    subtitle: 'Pozas de marea, escollera y aves marinas',
    color: '#2dd4bf',
  },
  volcan: {
    name: 'Volcán Cumbre de Fuego',
    subtitle: 'Sendero de ascenso, fumarolas, cráter y flora extremófila',
    color: '#f97316',
  },
};

export const EQUIPMENT_CATALOG: EquipmentDefinition[] = [
  {
    id: 'scanner',
    name: 'Escáner de Campo',
    hotkey: '1',
    summary: 'Registra especies cercanas y lee placas geológicas.',
    unlockRequirementLabel: 'Equipo inicial',
  },
  {
    id: 'sampler',
    name: 'Kit de Muestras',
    hotkey: '2',
    summary: 'Recolecta agua, suelo, ADN y esporas para analizar en laboratorio.',
    unlockRequirementLabel: 'Equipo inicial',
  },
  {
    id: 'binoculars',
    name: 'Binoculares Ópticos',
    hotkey: '3',
    summary: 'Activa zoom largo [F] para escanear fauna esquiva a 24 m sin asustarla.',
    unlockRequirementLabel: 'Descubre 2 especies',
  },
  {
    id: 'camera_trap',
    name: 'Cámaras Trampa',
    hotkey: '4',
    summary: 'Coloca hasta 3 cámaras [F] que fotografían fauna nocturna y esquiva.',
    unlockRequirementLabel: 'Descubre 4 especies o completa Misión 1',
  },
  {
    id: 'diving_suit',
    name: 'Traje de Buceo',
    hotkey: '5',
    summary: 'Aumenta velocidad de nado (+45%) y alcance en aguas profundas.',
    unlockRequirementLabel: 'Limpia el Humedal o descubre 7 especies',
  },
  {
    id: 'drone',
    name: 'Dron Ecológico',
    hotkey: '6',
    summary: 'Pilota un dron aéreo [F] para explorar riscos volcánicos y escanear.',
    unlockRequirementLabel: 'Descubre 10 especies o completa 3 misiones',
  },
];

export function volcanoSpiralTrailHeight(x: number, z: number): {
  dist: number;
  angle: number;
  pathDist: number;
} {
  const dx = x - VOLCANO_CENTER_X;
  const dz = z - VOLCANO_CENTER_Z;
  const dist = Math.hypot(dx, dz);
  const angle = Math.atan2(dz, dx);

  const t = Math.max(0, Math.min(1, (42 - dist) / (42 - 9.5)));
  const expectedAngle = 1.95 + Math.pow(t, 1.75) * 5.9;
  let angDiff = angle - expectedAngle;
  while (angDiff > Math.PI) angDiff -= Math.PI * 2;
  while (angDiff < -Math.PI) angDiff += Math.PI * 2;

  const arcDist = Math.abs(angDiff) * dist;
  return { dist, angle, pathDist: arcDist };
}

export function groundHeightAt(x: number, z: number): number {
  const distFromCenter = Math.hypot(x, z);

  let h =
    Math.sin(x * 0.036) * Math.cos(z * 0.036) * 2.2 +
    Math.sin(x * 0.085 + 1.1) * Math.sin(z * 0.075 - 0.4) * 0.75 +
    Math.cos((x + z) * 0.025) * 1.05;

  const campDist = Math.hypot(x, z + 2);
  const campBlend = Math.max(0, 1 - campDist / 16);
  h = h * (1 - campBlend * 0.78) + 0.65 * campBlend;

  const lakeDist = Math.hypot((x - LAKE_CENTER_X) * 0.88, (z - LAKE_CENTER_Z) * 1.02);
  if (lakeDist < 28) {
    const t = Math.max(0, 1 - lakeDist / 28);
    const smoothT = t * t * (3 - 2 * t);
    h = h * (1 - smoothT) + -2.0 * smoothT;
  }

  const streamCenterX = -22 + Math.sin(z * 0.06) * 6;
  const streamDist = Math.abs(x - streamCenterX);
  if (z > -10 && z < 34 && streamDist < 7) {
    const st = 1 - streamDist / 7;
    h -= st * st * 1.05;
  }

  if (x < -70) {
    const coastT = Math.min(1, (-70 - x) / 36);
    const smoothCoast = coastT * coastT * (3 - 2 * coastT);
    const coveWave = Math.sin(z * 0.08) * 0.45;
    h = h * (1 - smoothCoast) + (-1.55 + coveWave) * smoothCoast;
  }

  if (x > 24 && z < 44 && z > -28) {
    const eastRise = Math.min(1, (x - 24) / 55);
    const band =
      Math.max(0, 1 - Math.max(0, z - 12) / 32) *
      Math.max(0, 1 - Math.max(0, -10 - z) / 18);
    h += eastRise * eastRise * 5.6 * band;
  }

  const claroDist = Math.hypot(x + 48, z + 48);
  if (claroDist < 24) {
    const ct = 1 - claroDist / 24;
    const smoothC = ct * ct * (3 - 2 * ct);
    h = h * (1 - smoothC * 0.7) + 2.4 * smoothC * 0.7;
  }

  const canonDist = Math.hypot(x - CANYON_CENTER_X, z - CANYON_CENTER_Z);
  if (canonDist < 42) {
    const ct = 1 - canonDist / 42;
    const smoothC = ct * ct * (3 - 2 * ct);
    const terrace = Math.round(smoothC * 5.2 * 2) / 2;
    h += terrace * 0.65;
    if (canonDist < 11) {
      const springT = 1 - canonDist / 11;
      h -= springT * springT * 3.1;
    }
  }

  const vdx = x - VOLCANO_CENTER_X;
  const vdz = z - VOLCANO_CENTER_Z;
  const vDist = Math.hypot(vdx, vdz);
  if (vDist < 50) {
    const outerBlend = Math.max(0, Math.min(1, (50 - vDist) / 40));
    let coneHeight = 0;
    if (vDist >= 9.5) {
      const slopeT = (50 - vDist) / (50 - 9.5);
      coneHeight = Math.pow(slopeT, 1.25) * 24.5;
      const { pathDist } = volcanoSpiralTrailHeight(x, z);
      const trailFlatten = Math.max(0, 1 - pathDist / 5.0);
      const ridgeNoise = Math.sin(Math.atan2(vdz, vdx) * 8) * 0.85 * (1 - trailFlatten);
      coneHeight += ridgeNoise * outerBlend;
    } else {
      const rimFactor = vDist / 9.5;
      coneHeight = 24.5 - (1 - rimFactor * rimFactor) * 9.0;
    }
    h = h * (1 - outerBlend) + (2.0 + coneHeight) * outerBlend;
  }

  if (distFromCenter > PLAYABLE_RADIUS - 5) {
    const angle = Math.atan2(z, x);
    const isWestSea = x < -95 && Math.abs(z) < 55;
    if (!isWestSea && vDist > 42) {
      const rimT = Math.min(1.6, (distFromCenter - (PLAYABLE_RADIUS - 5)) / 18);
      const cliffNoise = 1 + 0.28 * Math.sin(angle * 9) + 0.14 * Math.cos(angle * 17);
      h += rimT * rimT * 14.5 * cliffNoise;
    }
  }

  return h;
}

export function getBiomeAt(x: number, z: number): BiomeId {
  const vDist = Math.hypot(x - VOLCANO_CENTER_X, z - VOLCANO_CENTER_Z);
  if (vDist < 50) {
    return 'volcan';
  }
  if (x < -68 && Math.abs(z) < 62) {
    return 'costa';
  }
  const canonDist = Math.hypot(x - CANYON_CENTER_X, z - CANYON_CENTER_Z);
  if (canonDist < 44 || (x > 34 && z > 32)) {
    return 'canon';
  }
  const lakeDist = Math.hypot(x - LAKE_CENTER_X, z - LAKE_CENTER_Z);
  if (lakeDist < 34 || (x < -10 && x >= -68 && z > 10)) {
    return 'humedal';
  }
  const claroDist = Math.hypot(x + 48, z + 48);
  if (claroDist < 36 || (x < -12 && z < -16)) {
    return 'claro';
  }
  if (x > 22) {
    return 'pradera';
  }
  return 'bosque';
}

export const SPECIES_CATALOG: SpeciesDefinition[] = [
  // --- BOSQUE TEMPLADO (3) ---
  {
    id: 'zorro_rojo',
    name: 'Zorro Rojo del Bosque',
    scientificName: 'Vulpes vulpes',
    category: 'Fauna',
    biome: 'bosque',
    status: 'Preocupación menor',
    position: [12, -22],
    patrolRadius: 6.5,
    patrolSpeed: 0.4,
    description:
      'Cánido ágil de pelaje cobrizo y cola tupida con punta blanca. Patrulla los senderos sombreados con oído muy fino.',
    ecologicalRole:
      'Regula las poblaciones de pequeños roedores e insectos y dispersa semillas de frutos silvestres.',
    funFact:
      'Utiliza el campo magnético terrestre como guía acústica y visual para calcular sus saltos entre la hojarasca.',
    accentColor: '#ea580c',
    behavior: 'esquiva',
    trophicRole: 'depredador',
    diet: 'Roedores, escarabajos, bayas silvestres y pequeños anfibios.',
    threats: 'Ruido excesivo de senderos y fragmentación del sotobosque.',
    callFrequencyHz: 520,
  },
  {
    id: 'orquidea_niebla',
    name: 'Orquídea Azul de Niebla',
    scientificName: 'Vanda caerulea',
    category: 'Flora',
    biome: 'bosque',
    status: 'Sensible',
    position: [-14, -18],
    description:
      'Planta de sotobosque con pétalos azul cobalto reticulados. Florece donde la humedad del dosel es constante.',
    ecologicalRole:
      'Mantiene relaciones simbióticas con hongos micorrícicos del suelo y atrae abejas solitarias nativas.',
    funFact:
      'Su pigmentación azul natural es sumamente rara en el reino vegetal y depende de complejos moleculares de antocianinas.',
    accentColor: '#3b82f6',
    behavior: 'docil',
    trophicRole: 'productor',
    diet: 'Fotosíntesis y simbiosis micorrícica con hongos del suelo.',
    threats: 'Sequía prolongada, malezas invasoras y deposición ácida.',
  },
  {
    id: 'helecho_arbol',
    name: 'Helecho Árbol Prehistórico',
    scientificName: 'Cyathea arborea',
    category: 'Flora',
    biome: 'bosque',
    status: 'Bioindicador clave',
    position: [16, 18],
    description:
      'Helecho arborescente de frondas arqueadas que despliegan brotes en espiral. Conserva la humedad bajo el dosel.',
    ecologicalRole:
      'Protege el suelo forestal de la erosión pluvial y ofrece microhábitat para musgos e invertebrados.',
    funFact:
      'Su linaje se remonta al período Jurásico; sus hojas jóvenes emergen enrolladas como un báculo llamado circinación.',
    accentColor: '#22c55e',
    behavior: 'docil',
    trophicRole: 'productor',
    diet: 'Nutrientes minerales húmedos y luz filtrada del dosel.',
    threats: 'Pérdida de humedad del suelo y compactación de senderos.',
  },

  // --- HUMEDAL Y LAGUNA (3) ---
  {
    id: 'rana_esmeralda',
    name: 'Rana Dardo Esmeralda',
    scientificName: 'Dendrobates smaragdus',
    category: 'Fauna',
    biome: 'humedal',
    status: 'Bioindicador clave',
    position: [-26, 26],
    patrolRadius: 2.5,
    patrolSpeed: 0.62,
    description:
      'Anfibio diurno de piel brillante verde jade con vetas doradas. Habita las orillas sombreadas del humedal.',
    ecologicalRole:
      'Su piel permeable responde de inmediato a cambios en la pureza del agua, convirtiéndola en centinela del humedal.',
    funFact:
      'Tras la limpieza de plásticos, su actividad reproductiva aumenta significativamente entre los juncos.',
    accentColor: '#10b981',
    behavior: 'docil',
    trophicRole: 'depredador',
    diet: 'Hormigas, ácaros y mosquitos ribereños.',
    threats: 'Microplásticos, acidificación del agua e infección fúngica.',
    callFrequencyHz: 780,
  },
  {
    id: 'loto_dorado',
    name: 'Loto Dorado del Humedal',
    scientificName: 'Nelumbo lutea',
    category: 'Flora',
    biome: 'humedal',
    status: 'Sensible',
    position: [-39, 36],
    description:
      'Planta acuática de grandes hojas flotantes hidrofóbicas y flores crema dorado que emergen sobre la laguna.',
    ecologicalRole:
      'Oxigena la columna de agua, da sombra a alevines y filtra excesos de nutrientes minerales.',
    funFact:
      'Sus hojas poseen microestructuras cerosas que repelen el agua y arrastran el polvo ("efecto loto").',
    accentColor: '#facc15',
    behavior: 'docil',
    trophicRole: 'productor',
    diet: 'Nutrientes disueltos del sedimento lacustre y luz solar.',
    threats: 'Turbidez por residuos sólidos y algas invasoras.',
  },
  {
    id: 'garza_real',
    name: 'Garza Blanca del Juncal',
    scientificName: 'Ardea alba',
    category: 'Fauna',
    biome: 'humedal',
    status: 'Preocupación menor',
    position: [-48, 22],
    patrolRadius: 3.2,
    patrolSpeed: 0.25,
    description:
      'Ave zancuda de plumaje níveo, cuello sinuoso y pico amarillo afilado que vigila las aguas someras de la laguna.',
    ecologicalRole:
      'Controla peces pequeños, crustáceos y anfibios, manteniendo el equilibrio trófico de la cuenca lacustre.',
    funFact:
      'Puede permanecer completamente inmóvil durante minutos para capturar presas con un lanzamiento cervical de milisegundos.',
    accentColor: '#f8fafc',
    behavior: 'esquiva',
    trophicRole: 'depredador',
    diet: 'Peces pequeños, ranas ribereñas y crustáceos.',
    threats: 'Perturbación humana en orillas y contaminación acuática.',
    callFrequencyHz: 340,
  },

  // --- PRADERA ALPINA (3 + 1 relicto) ---
  {
    id: 'mariposa_monarca',
    name: 'Mariposa Monarca Gigante',
    scientificName: 'Danaus plexippus',
    category: 'Fauna',
    biome: 'pradera',
    status: 'Vulnerable',
    position: [48, 4],
    yOffset: 2.3,
    patrolRadius: 6.0,
    patrolSpeed: 0.85,
    description:
      'Lepidóptero migratorio de alas anaranjadas con nervaduras negras y puntos blancos marginales.',
    ecologicalRole:
      'Polinizador esencial de las praderas floridas; conecta corredores biológicos a través de miles de kilómetros.',
    funFact:
      'Orientan su vuelo combinando la posición del sol con un reloj circadiano ubicado en sus antenas.',
    accentColor: '#f97316',
    behavior: 'docil',
    trophicRole: 'polinizador',
    diet: 'Néctar de girasoles alpinos y asclepias silvestres.',
    threats: 'Desplazamiento floral por malezas invasoras.',
  },
  {
    id: 'girasol_alpino',
    name: 'Girasol Silvestre Alpino',
    scientificName: 'Helianthus alpinus',
    category: 'Flora',
    biome: 'pradera',
    status: 'Preocupación menor',
    position: [64, -14],
    description:
      'Asterácea resistente al viento de altura con capítulos dorados intensos y tallo piloso.',
    ecologicalRole:
      'Suministra néctar abundante durante el verano alpino y semillas ricas en lípidos para aves granívoras.',
    funFact:
      'Los capítulos jóvenes exhiben heliotropismo, siguiendo el arco solar de este a oeste durante todo el día.',
    accentColor: '#eab308',
    behavior: 'docil',
    trophicRole: 'productor',
    diet: 'Suelo alpino bien drenado y alta radiación solar.',
    threats: 'Competencia de especies vegetales invasoras.',
  },
  {
    id: 'venado_cola_blanca',
    name: 'Venado de Pradera',
    scientificName: 'Odocoileus virginianus',
    category: 'Fauna',
    biome: 'pradera',
    status: 'Sensible',
    position: [76, -2],
    patrolRadius: 7.5,
    patrolSpeed: 0.28,
    description:
      'Cérvido esbelto de cornamenta ramificada y pelaje ocre dorado que pasta en las laderas elevadas de la pradera.',
    ecologicalRole:
      'Su ramoneo modera el crecimiento de arbustos leñosos, preservando claros abiertos ricos en flores silvestres.',
    funFact:
      'Cuando detecta peligro alza su cola revelando el envés blanco como señal visual silenciosa para la manada.',
    accentColor: '#d97706',
    behavior: 'esquiva',
    trophicRole: 'herbivoro',
    diet: 'Brotes tiernos, pastos alpinos, helechos y flores silvestres.',
    threats: 'Huida por ruido y pérdida de praderas abiertas.',
    callFrequencyHz: 290,
  },
  {
    id: 'colibri_esmeralda',
    name: 'Colibrí Esmeralda Relicto',
    scientificName: 'Amazilia smaragdina',
    category: 'Fauna',
    biome: 'pradera',
    status: 'Creída extinta',
    position: [55, -8],
    yOffset: 2.0,
    patrolRadius: 4.5,
    patrolSpeed: 1.05,
    description:
      'Ave polinizadora diminuta de garganta turquesa iridiscente que se creía extinta localmente hasta la restauración floral.',
    ecologicalRole:
      'Polinizador especializado de flores alpinas tubulares y dispersor de polen entre pradera y bosque.',
    funFact:
      'Sus alas baten más de 50 veces por segundo, permitiéndole suspenderse inmóvil frente al néctar incluso con viento.',
    accentColor: '#14b8a6',
    behavior: 'creida_extinta',
    requiresRestorationBiome: 'pradera',
    trophicRole: 'polinizador',
    diet: 'Néctar de girasoles alpinos, orquídeas y diminutos insectos.',
    threats: 'Malezas invasoras que ahogan las flores nativas.',
    callFrequencyHz: 1120,
  },

  // --- CLARO ANCESTRAL (3 + 1 lluvia) ---
  {
    id: 'buho_nival',
    name: 'Búho Guardián del Roble',
    scientificName: 'Bubo scandiacus',
    category: 'Fauna',
    biome: 'claro',
    status: 'Sensible',
    position: [-44, -44],
    yOffset: 1.55,
    description:
      'Rapaz nocturna y crepuscular de plumaje claro moteado y mirada ámbar vigilante desde los pilares antiguos.',
    ecologicalRole:
      'Depredador tope del claro que mantiene el equilibrio trófico sin perturbar el sotobosque.',
    funFact:
      'Las barbas suaves en el borde de sus plumas primarias disipan la turbulencia del aire para lograr un vuelo silencioso.',
    accentColor: '#e2e8f0',
    behavior: 'nocturna',
    activeTimes: ['amanecer', 'atardecer', 'crepusculo'],
    trophicRole: 'depredador',
    diet: 'Pequeños mamíferos nocturnos, polillas grandes e insectos.',
    threats: 'Contaminación lumínica y pérdida de árboles maduros.',
    callFrequencyHz: 260,
  },
  {
    id: 'hongo_luminoso',
    name: 'Hongo Bioluminiscente',
    scientificName: 'Mycena chlorophos',
    category: 'Hongo',
    biome: 'claro',
    status: 'Bioindicador clave',
    position: [-58, -54],
    description:
      'Colonia de setas delicadas que emiten un resplandor verde azulado sobre madera húmeda en descomposición.',
    ecologicalRole:
      'Descompone lignina y celulosa, devolviendo carbono y minerales esenciales al suelo del claro.',
    funFact:
      'Su luz fría se produce mediante la oxidación enzimática de luciferina y atrae insectos nocturnos que dispersan sus esporas.',
    accentColor: '#2dd4bf',
    behavior: 'nocturna',
    activeTimes: ['amanecer', 'atardecer', 'crepusculo'],
    trophicRole: 'descomponedor',
    diet: 'Materia orgánica muerta y madera húmeda de roble.',
    threats: 'Desecación del claro y alteración ácida del suelo.',
  },
  {
    id: 'cristal_savia',
    name: 'Ámbar Botánico Fósil',
    scientificName: 'Succinite resinosus',
    category: 'Flora',
    biome: 'claro',
    status: 'Patrimonio natural',
    position: [-32, -60],
    description:
      'Resina vegetal mineralizada junto a las raíces del roble milenario, preservando polen ancestral intacto.',
    ecologicalRole:
      'Archivo paleobotánico natural que permite reconstruir la historia climática y genética del bosque.',
    funFact:
      'Los árboles producían esta resina aromática para sellar heridas en la corteza frente a hongos y barrenadores.',
    accentColor: '#f59e0b',
    behavior: 'docil',
    trophicRole: 'productor',
    diet: 'Registro mineralizado de coníferas ancestrales.',
    threats: 'Erosión superficial del terreno.',
  },
  {
    id: 'seta_espectral',
    name: 'Seta Espectral de Lluvia',
    scientificName: 'Coprinus pluvialis',
    category: 'Hongo',
    biome: 'claro',
    status: 'Bioindicador clave',
    position: [-41, -57],
    description:
      'Hongo efímero de píleo translúcido azulado que solo brota durante la lluvia o sobre el mantillo húmedo posterior.',
    ecologicalRole:
      'Acelera la liberación de nitrógeno y fósforo tras las precipitaciones para nutrir los brotes jóvenes.',
    funFact:
      'Sus laminillas absorben agua pluvial en cuestión de minutos para desplegar el sombrero y liberar millones de esporas.',
    accentColor: '#38bdf8',
    behavior: 'post_lluvia',
    requiresPostRain: true,
    trophicRole: 'descomponedor',
    diet: 'Hojarasca empapada y celulosa en descomposición.',
    threats: 'Lluvia ácida volcánica y sequía extrema.',
  },

  // --- CAÑÓN DE BASALTO (3 + 1 creída extinta) ---
  {
    id: 'iguana_basalto',
    name: 'Iguana de Roca Turquesa',
    scientificName: 'Ctenosaura turquesa',
    category: 'Fauna',
    biome: 'canon',
    status: 'Sensible',
    position: [56, 56],
    patrolRadius: 3.4,
    patrolSpeed: 0.35,
    description:
      'Reptil termófilo de escamas gris pizarra con cresta dorsal turquesa que toma el sol sobre las terrazas basálticas.',
    ecologicalRole:
      'Dispersa semillas de cactáceas y controla insectos resistentes al calor seco del cañón.',
    funFact:
      'Posee un tercer ojo parietal fotosensible en la coronilla que le ayuda a regular su exposición solar diaria.',
    accentColor: '#06b6d4',
    behavior: 'esquiva',
    trophicRole: 'herbivoro',
    diet: 'Brotes de cactus candelabro, flores áridas e insectos.',
    threats: 'Pérdida de refugios en grietas basálticas.',
  },
  {
    id: 'cactus_candelabro',
    name: 'Cactus Candelabro Dorado',
    scientificName: 'Cereus aureum',
    category: 'Flora',
    biome: 'canon',
    status: 'Preocupación menor',
    position: [84, 52],
    description:
      'Suculenta columnar de costillas simétricas y flores apicales amarillo cálido adaptada a suelos volcánicos.',
    ecologicalRole:
      'Almacena agua vital durante sequías y ofrece néctar nocturno a murciélagos y polillas del cañón.',
    funFact:
      'Sus costillas en acordeón se expanden tras lluvias breves para almacenar litros de agua sin rasgar su epidermis.',
    accentColor: '#84cc16',
    behavior: 'docil',
    trophicRole: 'productor',
    diet: 'Suelos minerales basálticos y lluvia estacional.',
    threats: 'Erosión extrema y gases sulfurosos no dispersados.',
  },
  {
    id: 'geoda_volcanica',
    name: 'Geoda de Cuarzo Amatista',
    scientificName: 'Silicon dioxydum',
    category: 'Mineral',
    biome: 'canon',
    status: 'Patrimonio natural',
    position: [70, 82],
    description:
      'Cavidad basáltica fracturada que revela prismas cristalinos violeta formados por fluidos hidrotermales antiguos.',
    ecologicalRole:
      'Marca las zonas de fractura geotérmica donde minerales traza nutren los musgos extremófilos del manantial.',
    funFact:
      'El tono violeta surge por trazas naturales de hierro irradiadas lentamente durante millones de años en la corteza.',
    accentColor: '#c084fc',
    behavior: 'docil',
    trophicRole: 'productor',
    diet: 'Depósito mineral hidrotermal.',
    threats: 'Extracción ilegal o bloqueo geotérmico.',
  },
  {
    id: 'ajolote_manantial',
    name: 'Ajolote Dorado del Manantial',
    scientificName: 'Ambystoma aureum',
    category: 'Fauna',
    biome: 'canon',
    status: 'Creída extinta',
    position: [69, 64.5],
    patrolRadius: 2.2,
    patrolSpeed: 0.44,
    description:
      'Anfibio neoténico de branquias doradas que habita el manantial geotérmico; reaparece cuando el flujo termal se despeja y cae la tarde.',
    ecologicalRole:
      'Regulador bentónico del manantial mineral y símbolo máximo de resiliencia hidrotermal.',
    funFact:
      'Conserva branquias plumosas externas toda su vida y puede regenerar tejidos complejos sin cicatrices.',
    accentColor: '#fbbf24',
    behavior: 'creida_extinta',
    activeTimes: ['amanecer', 'atardecer', 'crepusculo'],
    requiresRestorationBiome: 'canon',
    trophicRole: 'depredador',
    diet: 'Larvas acuáticas, pequeños crustáceos y algas minerales.',
    threats: 'Obstrucción de respiraderos termales y acidez química.',
  },

  // --- COSTA DE MANGLAR (3) ---
  {
    id: 'cangrejo_violinista',
    name: 'Cangrejo Violinista Escarlata',
    scientificName: 'Uca pugnax',
    category: 'Fauna',
    biome: 'costa',
    status: 'Bioindicador clave',
    position: [-76, 12],
    patrolRadius: 2.6,
    patrolSpeed: 0.72,
    description:
      'Crustáceo intermareal de caparazón coral y una pinza asimétrica gigante que agita rítmicamente en la arena.',
    ecologicalRole:
      'Airea el sedimento del manglar al excavar galerías, acelerando el reciclaje de materia orgánica costera.',
    funFact:
      'Cada marea alta sella su madriguera con un tapón de barro para conservar una burbuja de aire hasta la bajamar.',
    accentColor: '#f43f5e',
    behavior: 'esquiva',
    trophicRole: 'descomponedor',
    diet: 'Detritus orgánico y microalgas del fango intermareal.',
    threats: 'Redes fantasma y residuos plásticos costeros.',
  },
  {
    id: 'estrella_mar',
    name: 'Estrella de Mar Cobalto',
    scientificName: 'Linckia laevigata',
    category: 'Fauna',
    biome: 'costa',
    status: 'Vulnerable',
    position: [-88, -14],
    description:
      'Equinodermo de cinco brazos azul intenso adherido a las rocas húmedas de la poza intermareal.',
    ecologicalRole:
      'Se alimenta de biopelículas microbianas y detritus, manteniendo limpias las superficies rocosas costeras.',
    funFact:
      'Su pigmento azul es un complejo proteico llamado linckiacianina que la protege de la radiación solar en aguas someras.',
    accentColor: '#2563eb',
    behavior: 'docil',
    trophicRole: 'descomponedor',
    diet: 'Biopelículas microbianas, esponjas y algas incrustantes.',
    threats: 'Acidificación marina y calentamiento en pozas bajas.',
  },
  {
    id: 'pelicano_costero',
    name: 'Pelícano Pardo del Escollera',
    scientificName: 'Pelecanus occidentalis',
    category: 'Fauna',
    biome: 'costa',
    status: 'Preocupación menor',
    position: [-94, 24],
    yOffset: 0.9,
    description:
      'Ave marina de gran envergadura y bolsa gular extensible que descansa sobre los pilotes del muelle costero.',
    ecologicalRole:
      'Indicador directo de la salud pesquera litoral y limpiador natural de cardúmenes enfermos cerca de la costa.',
    funFact:
      'Al zambullirse desde diez metros, sacos de aire subcutáneos amortiguan el impacto y lo impulsan a la superficie.',
    accentColor: '#94a3b8',
    behavior: 'docil',
    trophicRole: 'depredador',
    diet: 'Sardinas, anchovetas y peces pelágicos costeros.',
    threats: 'Enredos con redes fantasma y plásticos flotantes.',
    callFrequencyHz: 390,
  },

  // --- VOLCÁN CUMBRE DE FUEGO (4 ESPECIES EXCLUSIVAS) ---
  {
    id: 'espada_plateada',
    name: 'Espada Plateada del Cráter',
    scientificName: 'Argyroxiphium sandwicense',
    category: 'Flora',
    biome: 'volcan',
    status: 'Endémica volcánica',
    position: [63, -84],
    description:
      'Roseta espectacular de hojas plateadas sedosas y espiga floral carmesí que crece únicamente en ceniza y escoria volcánica.',
    ecologicalRole:
      'Retiene la humedad de la neblina de altura y fija las laderas de ceniza suelta contra los vientos de cumbre.',
    funFact:
      'Sus pelillos microscópicos reflejan la intensa radiación ultravioleta de los cráteres volcánicos para evitar quemaduras celulares.',
    accentColor: '#cbd5e1',
    behavior: 'docil',
    trophicRole: 'productor',
    diet: 'Niebla volcánica condensada y minerales de ceniza.',
    threats: 'Erosión de laderas y emisión sulfurosa intensa.',
  },
  {
    id: 'salamandra_ceniza',
    name: 'Salamandra de Ceniza Volcánica',
    scientificName: 'Salamandra ignis',
    category: 'Fauna',
    biome: 'volcan',
    status: 'Endémica volcánica',
    position: [88, -62],
    patrolRadius: 2.2,
    patrolSpeed: 0.38,
    description:
      'Anfibio extremófilo de piel negra obsidiana salpicada de manchas naranja magma que habita grietas tibias cerca de fumarolas.',
    ecologicalRole:
      'Depreda ácaros y escarabajos termófilos exclusivos de los suelos cálidos del cono volcánico.',
    funFact:
      'El calor residual de las fumarolas le permite mantenerse activa incluso cuando la temperatura nocturna en la cumbre cae bajo cero.',
    accentColor: '#fb923c',
    behavior: 'esquiva',
    trophicRole: 'depredador',
    diet: 'Escarabajos termófilos y ácaros de fumarola.',
    threats: 'Desecación térmica y gases ácidos concentrados.',
  },
  {
    id: 'helecho_lava',
    name: 'Helecho Pionero de Lava',
    scientificName: 'Nephrolepis volcanica',
    category: 'Flora',
    biome: 'volcan',
    status: 'Endémica volcánica',
    position: [95, -79],
    description:
      'Helecho resistente que brota directamente dentro de las fisuras de lava basáltica solidificada donde casi nada más sobrevive.',
    ecologicalRole:
      'Primera especie colonizadora tras una colada volcánica; sus raíces secretan ácidos suaves que disuelven roca y crean suelo fértil.',
    funFact:
      'Sus esporas ligeras viajan en corrientes térmicas ascendentes y germinan con el vapor condensado de las fumarolas.',
    accentColor: '#4ade80',
    behavior: 'docil',
    trophicRole: 'productor',
    diet: 'Minerales disueltos del basalto y vapor geotérmico.',
    threats: 'Perturbación del sustrato frágil de lava.',
  },
  {
    id: 'halcon_crater',
    name: 'Halcón Peregrino del Cráter',
    scientificName: 'Falco peregrinus',
    category: 'Fauna',
    biome: 'volcan',
    status: 'Endémica volcánica',
    position: [77, -66.2],
    yOffset: 1.5,
    description:
      'Ave rapaz veloz que anida en los farallones rocosos del borde superior del cráter aprovechando las corrientes térmicas ascendentes.',
    ecologicalRole:
      'Centinela aéreo de la cima volcánica; mantiene el equilibrio poblacional de aves alpinas en toda la ladera norte.',
    funFact:
      'Las columnas de aire caliente que ascienden desde la caldera volcánica le permiten ganar cientos de metros de altitud sin aletear.',
    accentColor: '#f59e0b',
    behavior: 'esquiva',
    trophicRole: 'depredador',
    diet: 'Aves pequeñas de montaña e insectos en vuelo térmico.',
    threats: 'Perturbación en el borde del cráter durante la cría.',
    callFrequencyHz: 940,
  },
];

export const FIELD_CLUES: FieldClueDefinition[] = [
  {
    id: 'clue_zorro_huellas',
    clueType: 'huellas',
    speciesId: 'zorro_rojo',
    biome: 'bosque',
    label: 'Huellas recientes de cánido',
    hintText: 'Pisadas alineadas en la tierra húmeda hacia el norte del bosque. Aproxímate agachado [Z] y contra el viento.',
    position: [6, -12],
  },
  {
    id: 'clue_garza_plumas',
    clueType: 'plumas',
    speciesId: 'garza_real',
    biome: 'humedal',
    label: 'Plumas blancas junto al juncal',
    hintText: 'Plumas largas de ave zancuda en la orilla oeste de la laguna. Usa binoculares o camina en sigilo.',
    position: [-36, 20],
  },
  {
    id: 'clue_venado_huellas',
    clueType: 'huellas',
    speciesId: 'venado_cola_blanca',
    biome: 'pradera',
    label: 'Rastro de pezuñas hendidas',
    hintText: 'Sendero de pastoreo reciente hacia las colinas orientales de la Pradera Alpina.',
    position: [56, -4],
  },
  {
    id: 'clue_buho_canto',
    clueType: 'canto',
    speciesId: 'buho_nival',
    biome: 'claro',
    label: 'Eco de canto crepuscular',
    hintText: 'Egagrópilas y resonancia grave bajo el roble antiguo. El Búho Guardián despierta al atardecer o de noche.',
    position: [-46, -34],
  },
  {
    id: 'clue_ajolote_nido',
    clueType: 'nido',
    speciesId: 'ajolote_manantial',
    biome: 'canon',
    label: 'Madriguera sumergida en el manantial',
    hintText: 'Refugio entre rocas tibias del manantial. Despeja los respiraderos del cañón y observa al atardecer o noche.',
    position: [63, 66],
  },
  {
    id: 'clue_colibri_nido',
    clueType: 'nido',
    speciesId: 'colibri_esmeralda',
    biome: 'pradera',
    label: 'Nido diminuto de musgo y telaraña',
    hintText: 'Nido relicto abandonado entre flores. Retira las malezas invasoras de la pradera para que regrese el Colibrí Esmeralda.',
    position: [42, -10],
  },
  {
    id: 'clue_halcon_plumas',
    clueType: 'plumas',
    speciesId: 'halcon_crater',
    biome: 'volcan',
    label: 'Plumas primarias de rapaz en el risco',
    hintText: 'Indicio de posadero en el borde del cráter. Ideal para observar con Binoculares o Dron Ecológico.',
    position: [72, -62],
  },
];

export const SAMPLE_NODES: SampleNodeDefinition[] = [
  {
    id: 'sample_agua_humedal',
    sampleType: 'agua',
    puzzleKind: 'microscope',
    biome: 'humedal',
    label: 'Muestra hidrológica de la Laguna',
    linkedSpeciesId: 'rana_esmeralda',
    position: [-31, 31],
    findingTitle: 'Trazas de sulfato en columna de agua',
    findingSummary:
      'El microscopio revela diatomeas estresadas por micro-partículas ácidas provenientes de corrientes subterráneas del noreste.',
    mysteryFragment:
      'Pista 1 del Velo Ácido: El exceso de acidez no viene de los plásticos, sino de ceniza sulfurosa arrastrada por escorrentía.',
    microscopeTargetFocus: 68,
    microscopeStain: 'azul',
  },
  {
    id: 'sample_esporas_claro',
    sampleType: 'esporas',
    puzzleKind: 'taxonomy',
    biome: 'claro',
    label: 'Muestra de esporas bioluminiscentes',
    linkedSpeciesId: 'hongo_luminoso',
    position: [-53, -49],
    findingTitle: 'Clasificación de micelio luciferínico',
    findingSummary:
      'Confirmada simbiosis protectora: estos hongos neutralizan metales traza en el mantillo húmedo del Claro Ancestral.',
    mysteryFragment:
      'Pista 2 del Velo Ácido: El micelio del Claro actúa como filtro natural que protege las raíces del roble milenario.',
    correctTaxon: 'Basidiomycota · Mycenaceae',
    taxonOptions: [
      'Basidiomycota · Mycenaceae',
      'Ascomycota · Tuberaceae',
      'Pteridophyta · Cyatheaceae',
    ],
  },
  {
    id: 'sample_adn_pradera',
    sampleType: 'adn',
    puzzleKind: 'dna',
    biome: 'pradera',
    label: 'Muestra de polen y ADN floral',
    linkedSpeciesId: 'colibri_esmeralda',
    position: [60, -10],
    findingTitle: 'Secuencia genética de polinizador relicto',
    findingSummary:
      'Se detectan micro-restos de ADN de Amazilia smaragdina adheridos al néctar alpino: la especie no está extinta, solo desplazada.',
    mysteryFragment:
      'Pista 3 del Velo Ácido: Al erradicar las malezas invasoras, los polinizadores relictos recuperan su corredor energético.',
    dnaSequence: 'ATCGTA',
  },
  {
    id: 'sample_suelo_volcan',
    sampleType: 'suelo',
    puzzleKind: 'acoustics',
    biome: 'volcan',
    label: 'Muestra de ceniza y registro sísmico-acústico',
    linkedSpeciesId: 'salamandra_ceniza',
    position: [84, -76],
    findingTitle: 'Firma térmica y bioacústica de fumarola',
    findingSummary:
      'Los gases del Velo Ácido se originaron por un taponamiento parcial en el Cañón de Basalto combinado con presión lateral del volcán.',
    mysteryFragment:
      'Pista Final del Velo Ácido: Despejar los respiraderos geotérmicos del cañón estabiliza la química atmosférica de toda la reserva.',
    acousticSpeciesId: 'halcon_crater',
  },
];

export const RESCUE_ANIMALS: RescueAnimalDefinition[] = [
  {
    id: 'rescue_pelicano',
    name: 'Pelícano intoxicado por marea',
    speciesId: 'pelicano_costero',
    biome: 'costa',
    position: [-84, 15],
    ailment: 'Residuos aceitosos y fatiga costal',
    symptomSummary: 'Plumaje apelmazado por residuos marinos; necesita bálsamo purificador de Loto Dorado.',
    remedyId: 'remedy_loto',
    remedyName: 'Bálsamo Purificador de Loto',
    requiredFloraIds: ['loto_dorado'],
  },
  {
    id: 'rescue_zorro',
    name: 'Zorro joven con pata herida',
    speciesId: 'zorro_rojo',
    biome: 'bosque',
    position: [-8, -26],
    ailment: 'Laceración por zarzas invasoras',
    symptomSummary: 'Cojera leve tras rozar maleza espinosa; requiere ungüento calmante de Orquídea de Niebla.',
    remedyId: 'remedy_orquidea',
    remedyName: 'Ungüento Calmante de Orquídea',
    requiredFloraIds: ['orquidea_niebla'],
  },
  {
    id: 'rescue_salamandra',
    name: 'Salamandra deshidratada por ceniza',
    speciesId: 'salamandra_ceniza',
    biome: 'volcan',
    position: [79, -54],
    ailment: 'Estrés térmico por azufre seco',
    symptomSummary: 'Piel reseca por ceniza volcánica; requiere gel hidratante de Helecho de Lava.',
    remedyId: 'remedy_helecho',
    remedyName: 'Gel Mineral de Helecho de Lava',
    requiredFloraIds: ['helecho_lava'],
  },
];

export const TROPHIC_LINKS: TrophicLinkDefinition[] = [
  {
    id: 'link_girasol_monarca',
    fromId: 'mariposa_monarca',
    toId: 'girasol_alpino',
    relation: 'poliniza',
    explanation: 'La Mariposa Monarca transporta polen entre los capítulos del Girasol Alpino.',
  },
  {
    id: 'link_colibri_orquidea',
    fromId: 'colibri_esmeralda',
    toId: 'orquidea_niebla',
    relation: 'poliniza',
    explanation: 'El Colibrí Esmeralda poliniza flores de sotobosque conectando pradera y bosque.',
  },
  {
    id: 'link_helecho_venado',
    fromId: 'helecho_arbol',
    toId: 'venado_cola_blanca',
    relation: 'alimenta',
    explanation: 'Los brotes jóvenes del Helecho Árbol forman parte de la dieta del Venado de Pradera.',
  },
  {
    id: 'link_cactus_iguana',
    fromId: 'cactus_candelabro',
    toId: 'iguana_basalto',
    relation: 'alimenta',
    explanation: 'La Iguana de Roca consume frutos de Cactus Candelabro y dispersa sus semillas.',
  },
  {
    id: 'link_rana_garza',
    fromId: 'rana_esmeralda',
    toId: 'garza_real',
    relation: 'alimenta',
    explanation: 'La Garza Blanca regula las poblaciones de anfibios y peces en la laguna.',
  },
  {
    id: 'link_hongo_helecho',
    fromId: 'hongo_luminoso',
    toId: 'helecho_arbol',
    relation: 'recicla',
    explanation: 'El Hongo Bioluminiscente recicla madera muerta devolviendo nutrientes al bosque.',
  },
  {
    id: 'link_cangrejo_loto',
    fromId: 'cangrejo_violinista',
    toId: 'loto_dorado',
    relation: 'recicla',
    explanation: 'El Cangrejo Violinista oxigena sedimentos, mejorando la salud de plantas acuáticas.',
  },
  {
    id: 'link_halcon_buho',
    fromId: 'venado_cola_blanca',
    toId: 'zorro_rojo',
    relation: 'alimenta',
    explanation: 'Ambos comparten nichos en el ecotono bosque-pradera regulando roedores y brotes.',
  },
];

export const MISSION_INTERACTABLES: MissionInteractable[] = [
  // M2: Limpieza del Humedal (5 items)
  {
    id: 'debris_1',
    kind: 'debris',
    missionId: 'm2_humedal',
    label: 'Residuos plásticos en la orilla',
    actionVerb: 'Recoger residuo',
    biome: 'humedal',
    position: [-24, 18],
  },
  {
    id: 'debris_2',
    kind: 'debris',
    missionId: 'm2_humedal',
    label: 'Bidón varado en el juncal',
    actionVerb: 'Recoger residuo',
    biome: 'humedal',
    position: [-33, 44],
  },
  {
    id: 'debris_3',
    kind: 'debris',
    missionId: 'm2_humedal',
    label: 'Red sintética en la laguna',
    actionVerb: 'Recoger residuo',
    biome: 'humedal',
    position: [-50, 31],
  },
  {
    id: 'debris_4',
    kind: 'debris',
    missionId: 'm2_humedal',
    label: 'Envases en el arroyo norte',
    actionVerb: 'Recoger residuo',
    biome: 'humedal',
    position: [-20, 6],
  },
  {
    id: 'debris_5',
    kind: 'debris',
    missionId: 'm2_humedal',
    label: 'Contenedor en la ensenada sur',
    actionVerb: 'Recoger residuo',
    biome: 'humedal',
    position: [-40, 49],
  },

  // M3: Reforestación del Claro (5 plots)
  {
    id: 'sapling_1',
    kind: 'sapling_plot',
    missionId: 'm3_reforestacion',
    label: 'Parcela nativa Norte',
    actionVerb: 'Plantar brote nativo',
    biome: 'claro',
    position: [-36, -34],
  },
  {
    id: 'sapling_2',
    kind: 'sapling_plot',
    missionId: 'm3_reforestacion',
    label: 'Parcela junto al monolito',
    actionVerb: 'Plantar brote nativo',
    biome: 'claro',
    position: [-54, -40],
  },
  {
    id: 'sapling_3',
    kind: 'sapling_plot',
    missionId: 'm3_reforestacion',
    label: 'Parcela del sendero musgoso',
    actionVerb: 'Plantar brote nativo',
    biome: 'claro',
    position: [-56, -62],
  },
  {
    id: 'sapling_4',
    kind: 'sapling_plot',
    missionId: 'm3_reforestacion',
    label: 'Parcela del linde oeste',
    actionVerb: 'Plantar brote nativo',
    biome: 'bosque',
    position: [-22, -46],
  },
  {
    id: 'sapling_5',
    kind: 'sapling_plot',
    missionId: 'm3_reforestacion',
    label: 'Parcela del roble antiguo',
    actionVerb: 'Plantar brote nativo',
    biome: 'claro',
    position: [-42, -64],
  },

  // M4: Sensores climáticos (4 beacons)
  {
    id: 'sensor_1',
    kind: 'sensor',
    missionId: 'm4_sensores',
    label: 'Baliza del Mirador Alpino',
    actionVerb: 'Calibrar sensor',
    biome: 'pradera',
    position: [72, 10],
  },
  {
    id: 'sensor_2',
    kind: 'sensor',
    missionId: 'm4_sensores',
    label: 'Baliza Hidrológica del Humedal',
    actionVerb: 'Calibrar sensor',
    biome: 'humedal',
    position: [-52, 46],
  },
  {
    id: 'sensor_3',
    kind: 'sensor',
    missionId: 'm4_sensores',
    label: 'Baliza Microclimática del Claro',
    actionVerb: 'Calibrar sensor',
    biome: 'claro',
    position: [-38, -68],
  },
  {
    id: 'sensor_4',
    kind: 'sensor',
    missionId: 'm4_sensores',
    label: 'Baliza de Mareas Costeras',
    actionVerb: 'Calibrar sensor',
    biome: 'costa',
    position: [-82, -26],
  },

  // M5: Limpieza de Marea Costera (3 ghost nets)
  {
    id: 'net_1',
    kind: 'ghost_net',
    missionId: 'm5_costa',
    label: 'Red fantasma en las rocas',
    actionVerb: 'Retirar red marina',
    biome: 'costa',
    position: [-82, 22],
  },
  {
    id: 'net_2',
    kind: 'ghost_net',
    missionId: 'm5_costa',
    label: 'Malla atrapada en el manglar',
    actionVerb: 'Retirar red marina',
    biome: 'costa',
    position: [-90, -2],
  },
  {
    id: 'net_3',
    kind: 'ghost_net',
    missionId: 'm5_costa',
    label: 'Boyas plásticas a la deriva',
    actionVerb: 'Retirar red marina',
    biome: 'costa',
    position: [-78, -20],
  },

  // M6: Restauración Geotérmica del Cañón (3 vents)
  {
    id: 'vent_1',
    kind: 'geothermal_vent',
    missionId: 'm6_canon',
    label: 'Respiradero Termal Norte',
    actionVerb: 'Despejar respiradero',
    biome: 'canon',
    position: [60, 62],
  },
  {
    id: 'vent_2',
    kind: 'geothermal_vent',
    missionId: 'm6_canon',
    label: 'Respiradero de Basalto Sur',
    actionVerb: 'Despejar respiradero',
    biome: 'canon',
    position: [74, 70],
  },
  {
    id: 'vent_3',
    kind: 'geothermal_vent',
    missionId: 'm6_canon',
    label: 'Respiradero del Manantial',
    actionVerb: 'Despejar respiradero',
    biome: 'canon',
    position: [72, 54],
  },

  // M7: Estaciones Geológicas del Volcán (4 stations)
  {
    id: 'volcano_info_1',
    kind: 'volcano_info',
    missionId: 'm7_volcan_guia',
    label: 'Estación 1: Base del Volcán',
    actionVerb: 'Leer guía vulcanológica',
    biome: 'volcan',
    position: [54, -46],
    volcanoInfo: {
      chapter: 'Estación 01 · Pie de Monte',
      altitudeLabel: 'Altitud: 420 m',
      title: '¿Cómo nace un volcán?',
      summary:
        'Un volcán es una abertura natural en la corteza terrestre por donde asciende roca fundida (magma), ceniza y gases desde el interior profundo del planeta.',
      scienceDetail:
        'La mayoría se forma donde las placas tectónicas chocan o se separan. Cuando la presión en la cámara magmática supera el peso de la roca superior, el magma busca chimeneas para salir a la superficie.',
      keyTakeaway:
        'El Volcán Cumbre de Fuego es un estratovolcán: sus laderas se construyen capa por capa alternando coladas de lava y ceniza compactada.',
    },
  },
  {
    id: 'volcano_info_2',
    kind: 'volcano_info',
    missionId: 'm7_volcan_guia',
    label: 'Estación 2: Coladas de Basalto',
    actionVerb: 'Leer guía vulcanológica',
    biome: 'volcan',
    position: [56, -86],
    volcanoInfo: {
      chapter: 'Estación 02 · Ladera Media',
      altitudeLabel: 'Altitud: 1,180 m',
      title: 'Magma, lava y rocas volcánicas',
      summary:
        'Mientras está bajo tierra se llama magma; al brotar al exterior pasa a llamarse lava. Al enfriarse origina rocas únicas como basalto, piedra pómez y obsidiana.',
      scienceDetail:
        'La viscosidad de la lava depende de su contenido en sílice: la lava pobre en sílice fluye rápido formando superficies lisas (pahoehoe), mientras que la rica en sílice avanza lenta y fragmentada (aa).',
      keyTakeaway:
        'La piedra pómez es tan porosa por las burbujas de gas atrapadas que puede flotar sobre el agua.',
    },
  },
  {
    id: 'volcano_info_3',
    kind: 'volcano_info',
    missionId: 'm7_volcan_guia',
    label: 'Estación 3: Fumarolas y Suelos Fértiles',
    actionVerb: 'Leer guía vulcanológica',
    biome: 'volcan',
    position: [92, -88],
    volcanoInfo: {
      chapter: 'Estación 03 · Ladera Alta',
      altitudeLabel: 'Altitud: 1,920 m',
      title: 'Fumarolas y fertilidad volcánica',
      summary:
        'Las grietas laterales liberan vapor de agua, dióxido de carbono y compuestos de azufre. Aunque parecen inhóspitos, los volcanes crean los suelos más fértiles de la Tierra.',
      scienceDetail:
        'Con el paso de décadas, las lluvias y plantas pioneras (como el helecho de lava) meteorizan la ceniza y el basalto, liberando potasio, fósforo, magnesio y hierro esenciales para bosques enteros.',
      keyTakeaway:
        'Más del 80% de la superficie terrestre —tanto fondos oceánicos como islas y continentes— tiene origen volcánico.',
    },
  },
  {
    id: 'volcano_info_4',
    kind: 'volcano_info',
    missionId: 'm7_volcan_guia',
    label: 'Estación 4: Mirador del Cráter',
    actionVerb: 'Leer guía vulcanológica',
    biome: 'volcan',
    position: [78, -66.5],
    volcanoInfo: {
      chapter: 'Estación 04 · Borde del Cráter',
      altitudeLabel: 'Altitud: 2,680 m',
      title: 'Cráter, caldera y vigilancia sísmica',
      summary:
        'Has alcanzado el borde del cráter principal. Aquí el conducto central se abre en una depresión donde el magma irradiante calienta la roca circundante.',
      scienceDetail:
        'Los observatorios vulcanológicos vigilan tres señales clave: micro-sismos provocados por el movimiento del magma, deformación del suelo y cambios químicos en las fumarolas.',
      keyTakeaway:
        'Gracias al monitoreo científico continuo y la educación preventiva, las comunidades cercanas pueden convivir de forma segura con los volcanes.',
    },
  },

  // M11: Erradicación de Especies Invasoras (4 invasive weeds in Pradera & Bosque)
  {
    id: 'weed_1',
    kind: 'invasive_weed',
    missionId: 'm11_invasoras',
    label: 'Zarza invasora en linde de Pradera',
    actionVerb: 'Erradicar especie invasora',
    biome: 'pradera',
    position: [44, -6],
  },
  {
    id: 'weed_2',
    kind: 'invasive_weed',
    missionId: 'm11_invasoras',
    label: 'Brote invasor junto a Girasoles',
    actionVerb: 'Erradicar especie invasora',
    biome: 'pradera',
    position: [59, -18],
  },
  {
    id: 'weed_3',
    kind: 'invasive_weed',
    missionId: 'm11_invasoras',
    label: 'Enredadera invasora del sendero',
    actionVerb: 'Erradicar especie invasora',
    biome: 'bosque',
    position: [18, -8],
  },
  {
    id: 'weed_4',
    kind: 'invasive_weed',
    missionId: 'm11_invasoras',
    label: 'Cardo invasor de ladera',
    actionVerb: 'Erradicar especie invasora',
    biome: 'pradera',
    position: [69, 4],
  },
];

export const MISSIONS_CATALOG: MissionDefinition[] = [
  {
    id: 'm1_primeros_pasos',
    order: 1,
    title: 'Reconocimiento Inicial',
    biome: 'bosque',
    summary: 'Escanea 4 especies distintas para calibrar tu Atlas Ecológico y desbloquear Cámaras Trampa.',
    rewardImpact: 'Activa el registro base de biodiversidad y equipo de observación remota.',
    targetType: 'scan_count',
    requiredCount: 4,
  },
  {
    id: 'm2_humedal',
    order: 2,
    title: 'Rescate del Humedal',
    biome: 'humedal',
    summary: 'Retira los 5 focos de residuos plásticos alrededor de la laguna y el arroyo.',
    rewardImpact: 'Clarifica las aguas de la laguna y desbloquea el Traje de Buceo.',
    targetType: 'interact_kind',
    interactKind: 'debris',
    requiredCount: 5,
  },
  {
    id: 'm3_reforestacion',
    order: 3,
    title: 'Corredor de Reforestación',
    biome: 'claro',
    summary: 'Planta 5 brotes de roble nativo en las parcelas del Claro Ancestral.',
    rewardImpact: 'Regenera el dosel joven y amplía el hábitat del claro.',
    targetType: 'interact_kind',
    interactKind: 'sapling_plot',
    requiredCount: 5,
  },
  {
    id: 'm11_invasoras',
    order: 4,
    title: 'Retorno del Polinizador Relicto',
    biome: 'pradera',
    summary: 'Erradica las 4 malezas invasoras en la Pradera y Bosque para recuperar las flores nativas.',
    rewardImpact: 'Permite el regreso del Colibrí Esmeralda Relicto en la Pradera Alpina.',
    targetType: 'interact_kind',
    interactKind: 'invasive_weed',
    requiredCount: 4,
  },
  {
    id: 'm4_sensores',
    order: 5,
    title: 'Red de Monitoreo Climático',
    biome: 'reserva',
    summary: 'Calibra las 4 balizas solares distribuidas en la Pradera, Humedal, Claro y Costa.',
    rewardImpact: 'Sincroniza en tiempo real humedad, mareas y calidad del aire.',
    targetType: 'interact_kind',
    interactKind: 'sensor',
    requiredCount: 4,
  },
  {
    id: 'm5_costa',
    order: 6,
    title: 'Limpieza de Marea Costera',
    biome: 'costa',
    summary: 'Retira las 3 redes fantasma y boyas plásticas de la Costa de Manglar.',
    rewardImpact: 'Libera las pozas intermareales para cangrejos y estrellas de mar.',
    targetType: 'interact_kind',
    interactKind: 'ghost_net',
    requiredCount: 3,
  },
  {
    id: 'm6_canon',
    order: 7,
    title: 'Equilibrio Geotérmico del Cañón',
    biome: 'canon',
    summary: 'Despeja los 3 respiraderos bloqueados en el Cañón de Basalto para permitir el retorno del Ajolote Dorado.',
    rewardImpact: 'Reactiva los flujos termales naturales y disipa la acidez del Velo Ácido.',
    targetType: 'interact_kind',
    interactKind: 'geothermal_vent',
    requiredCount: 3,
  },
  {
    id: 'm7_volcan_guia',
    order: 8,
    title: 'Ascenso al Volcán Cumbre de Fuego',
    biome: 'volcan',
    summary: 'Escala el volcán y consulta las 4 estaciones de vulcanología desde la base hasta el cráter.',
    rewardImpact: 'Desbloquea el compendio completo de vulcanología de campo.',
    targetType: 'interact_kind',
    interactKind: 'volcano_info',
    requiredCount: 4,
  },
  {
    id: 'm8_volcan_especies',
    order: 9,
    title: 'Vida en la Ceniza Volcánica',
    biome: 'volcan',
    summary: 'Descubre las 4 especies endémicas que solo habitan las laderas y cráter del volcán.',
    rewardImpact: 'Documenta la adaptación extremófila en suelos de lava y fumarolas.',
    targetType: 'biome_species',
    targetBiome: 'volcan',
    requiredCount: 4,
  },
  {
    id: 'm12_pistas',
    order: 10,
    title: 'Rastreador de Campo',
    biome: 'reserva',
    summary: 'Inspecciona al menos 4 rastros de campo (huellas, plumas, nidos o cantos).',
    rewardImpact: 'Amplía el Diario Vivo con hábitos y rutas de fauna esquiva.',
    targetType: 'clues_count',
    requiredCount: 4,
  },
  {
    id: 'm13_misterio_lab',
    order: 11,
    title: 'Misterio del Velo Ácido',
    biome: 'reserva',
    summary: 'Recolecta y analiza en el Laboratorio Portátil las 4 muestras ambientales de la reserva.',
    rewardImpact: 'Resuelve el origen del fenómeno químico que afecta los biomas.',
    targetType: 'samples_analyzed',
    requiredCount: 4,
  },
  {
    id: 'm14_rescates',
    order: 12,
    title: 'Rescate y Medicina Botánica',
    biome: 'reserva',
    summary: 'Prepara los 3 remedios vegetales en el laboratorio y cura a los animales heridos.',
    rewardImpact: 'Restaura la fauna vulnerable afectada por residuos y ceniza.',
    targetType: 'rescues_count',
    requiredCount: 3,
  },
  {
    id: 'm15_red_trofica',
    order: 13,
    title: 'Arquitecto de la Red Trófica',
    biome: 'reserva',
    summary: 'Verifica al menos 5 conexiones ecológicas en el tablero de Red Trófica.',
    rewardImpact: 'Documenta cómo polinizadores, productores y depredadores sostienen la reserva.',
    targetType: 'trophic_links',
    requiredCount: 5,
  },
  {
    id: 'm9_especialista',
    order: 14,
    title: 'Exploración Multibioma',
    biome: 'reserva',
    summary: 'Cataloga al menos 16 especies cubriendo un mínimo de 6 biomas diferentes.',
    rewardImpact: 'Valida la conectividad ecológica entre valles, costas, cañones y volcán.',
    targetType: 'biome_diversity',
    requiredCount: 16,
    requiredBiomes: 6,
  },
  {
    id: 'm10_censo_total',
    order: 15,
    title: 'Atlas Completo de la Reserva',
    biome: 'reserva',
    summary: 'Localiza y escanea las 25 especies (incluidas las especies nocturnas, de lluvia y creídas extintas).',
    rewardImpact: 'Certifica la restauración integral y la salud máxima de Sendero Vivo.',
    targetType: 'scan_count',
    requiredCount: 25,
  },
];
