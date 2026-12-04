import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Dna,
  FlaskConical,
  HeartHandshake,
  Microscope,
  Navigation,
  Volume2,
  X,
} from 'lucide-react';
import { SampleNodeDefinition } from '../game/types';
import { soundEngine } from '../game/audio';
import {
  BIOME_LABELS,
  RESCUE_ANIMALS,
  SAMPLE_NODES,
  SPECIES_CATALOG,
} from '../game/worldData';

interface LabModalProps {
  open: boolean;
  collectedSamples: string[];
  analyzedSamples: string[];
  discoveredSpecies: string[];
  craftedRemedies: string[];
  healedAnimals: string[];
  initialTab?: 'samples' | 'remedies';
  onClose: () => void;
  onSampleAnalyzed: (sampleId: string) => void;
  onRemedyCrafted: (remedyId: string) => void;
  onTrackTarget: (label: string, x: number, z: number) => void;
}

const COMPLEMENT_BASE: Record<string, string> = {
  A: 'T',
  T: 'A',
  C: 'G',
  G: 'C',
};

const ACOUSTIC_CANDIDATES = ['halcon_crater', 'buho_nival', 'rana_esmeralda'];

export const LabModal: React.FC<LabModalProps> = ({
  open,
  collectedSamples,
  analyzedSamples,
  discoveredSpecies,
  craftedRemedies,
  healedAnimals,
  initialTab = 'samples',
  onClose,
  onSampleAnalyzed,
  onRemedyCrafted,
  onTrackTarget,
}) => {
  const [activeTab, setActiveTab] = useState<'samples' | 'remedies'>(initialTab);
  const [selectedSampleId, setSelectedSampleId] = useState<string>(SAMPLE_NODES[0].id);

  // Microscope state
  const [focusVal, setFocusVal] = useState<number>(30);
  const [stainVal, setStainVal] = useState<'ninguna' | 'azul' | 'fluorescente'>('ninguna');

  // DNA state
  const [dnaInput, setDnaInput] = useState<string[]>([]);

  // Taxonomy state
  const [selectedTaxon, setSelectedTaxon] = useState<string>('');

  // Acoustics state
  const [selectedAcousticId, setSelectedAcousticId] = useState<string>('');
  const [puzzleFeedback, setPuzzleFeedback] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    setPuzzleFeedback(null);
    setFocusVal(28);
    setStainVal('ninguna');
    setDnaInput([]);
    setSelectedTaxon('');
    setSelectedAcousticId('');
  }, [selectedSampleId]);

  if (!open) return null;

  const activeSample: SampleNodeDefinition =
    SAMPLE_NODES.find((s) => s.id === selectedSampleId) || SAMPLE_NODES[0];
  const isCollected = collectedSamples.includes(activeSample.id);
  const isAnalyzed = analyzedSamples.includes(activeSample.id);

  const solvedMysteryCount = analyzedSamples.length;

  const handleVerifyMicroscope = () => {
    const targetFocus = activeSample.microscopeTargetFocus ?? 68;
    const targetStain = activeSample.microscopeStain ?? 'azul';
    const focusOk = Math.abs(focusVal - targetFocus) <= 8;
    const stainOk = stainVal === targetStain;
    if (focusOk && stainOk) {
      setPuzzleFeedback('Imagen celular nítida. Diatomeas y trazas de sulfato confirmadas.');
      onSampleAnalyzed(activeSample.id);
    } else if (!stainOk) {
      setPuzzleFeedback('Selecciona la tinción reactiva correcta (Azul Metileno) para resaltar sulfatos.');
    } else {
      setPuzzleFeedback(
        focusVal < targetFocus
          ? 'Imagen desenfocada: incrementa el micrómetro de enfoque.'
          : 'Imagen sobrepasada: reduce ligeramente el enfoque óptico.',
      );
    }
  };

  const handleVerifyDna = () => {
    const seq = activeSample.dnaSequence || 'ATCGTA';
    const expected = seq
      .split('')
      .map((b) => COMPLEMENT_BASE[b] || 'A')
      .join('');
    const current = dnaInput.join('');
    if (current.length < seq.length) {
      setPuzzleFeedback('Completa los 6 pares de bases antes de secuenciar.');
      return;
    }
    if (current === expected) {
      setPuzzleFeedback('Secuencia complementaria 100% compatible con Amazilia smaragdina.');
      onSampleAnalyzed(activeSample.id);
    } else {
      setPuzzleFeedback('Error de emparejamiento (recuerda: A↔T y C↔G). Reinicia e inténtalo.');
    }
  };

  const handleVerifyTaxonomy = () => {
    if (!selectedTaxon) {
      setPuzzleFeedback('Selecciona una familia taxonómica para clasificar la espora.');
      return;
    }
    if (selectedTaxon === activeSample.correctTaxon) {
      setPuzzleFeedback('Clasificación taxonómica validada en el archivo micológico.');
      onSampleAnalyzed(activeSample.id);
    } else {
      setPuzzleFeedback('Ese clado no coincide con las laminillas ni con la emisión de luciferina.');
    }
  };

  const handleVerifyAcoustic = () => {
    if (!selectedAcousticId) {
      setPuzzleFeedback('Escucha la señal desconocida y elige la especie correspondiente.');
      return;
    }
    if (selectedAcousticId === activeSample.acousticSpeciesId) {
      setPuzzleFeedback('Firma espectral emparejada correctamente con el registro de cumbre.');
      onSampleAnalyzed(activeSample.id);
    } else {
      setPuzzleFeedback('Frecuencia incorrecta. Compara el tono agudo de cumbre frente al canto grave.');
    }
  };

  const microscopeBlurPx = Math.min(
    10,
    Math.abs(focusVal - (activeSample.microscopeTargetFocus ?? 68)) * 0.16,
  );

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/78"
      role="dialog"
      aria-modal="true"
      aria-label="Laboratorio Portátil de Campo"
    >
      <div className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0b1116] border border-slate-700/80 shadow-2xl overflow-hidden">
        {/* Top Telemetry Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-800 bg-[#0e161d]">
          <div>
            <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-cyan-400">
              MÓDULO CIENTÍFICO PORTÁTIL · ESTACIÓN DE ANÁLISIS
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-100">
              Laboratorio de Campo y Botiquín
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right font-mono-tabular text-xs text-slate-400 hidden sm:block">
              <div>
                MUESTRAS: <span className="text-cyan-300">{analyzedSamples.length}/{SAMPLE_NODES.length}</span>
              </div>
              <div>
                RESCATES: <span className="text-emerald-300">{healedAnimals.length}/{RESCUE_ANIMALS.length}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center justify-center w-9 h-9 rounded-lg bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors cursor-pointer"
              aria-label="Cerrar laboratorio"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-2 px-6 py-2.5 border-b border-slate-800 bg-[#090e12]">
          <button
            type="button"
            onClick={() => setActiveTab('samples')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'samples'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                : 'text-slate-400 hover:text-white border border-transparent'
            }`}
          >
            <Microscope className="w-4 h-4 text-cyan-400" />
            <span>Análisis de Muestras ({collectedSamples.length}/{SAMPLE_NODES.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('remedies')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'remedies'
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40'
                : 'text-slate-400 hover:text-white border border-transparent'
            }`}
          >
            <HeartHandshake className="w-4 h-4 text-emerald-400" />
            <span>Botiquín de Rescate ({craftedRemedies.length}/{RESCUE_ANIMALS.length})</span>
          </button>
        </div>

        {activeTab === 'samples' ? (
          <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0 overflow-hidden">
            {/* Left Specimen Queue */}
            <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-800 overflow-y-auto forest-scroll p-3 space-y-2 max-h-52 md:max-h-none bg-[#0a0f14]">
              {SAMPLE_NODES.map((node) => {
                const collected = collectedSamples.includes(node.id);
                const analyzed = analyzedSamples.includes(node.id);
                const selected = node.id === activeSample.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedSampleId(node.id)}
                    className={`w-full p-3 rounded-lg text-left border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-slate-800/80 border-cyan-500/50'
                        : 'bg-slate-900/50 border-slate-800 hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                      <span className="uppercase text-cyan-400">
                        {node.sampleType} · {BIOME_LABELS[node.biome].name}
                      </span>
                      <span
                        className={
                          analyzed
                            ? 'text-emerald-400'
                            : collected
                            ? 'text-amber-300'
                            : 'text-slate-500'
                        }
                      >
                        {analyzed ? 'Analizada' : collected ? 'Lista' : 'Sin recoger'}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-slate-100 mt-1">{node.label}</div>
                  </button>
                );
              })}

              {/* Mystery Synthesis Box */}
              <div className="mt-4 p-3 rounded-lg border border-slate-800 bg-slate-900/60">
                <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-amber-300">
                  Dossier: Fenómeno del Velo Ácido ({solvedMysteryCount}/4)
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {solvedMysteryCount === 0 &&
                    'Recolecta y analiza muestras ambientales en los biomas para descifrar la causa de la acidez regional.'}
                  {solvedMysteryCount > 0 &&
                    solvedMysteryCount < 4 &&
                    'Pistas parciales desbloqueadas. Completa el análisis de las 4 muestras para revelar la solución completa.'}
                  {solvedMysteryCount === 4 &&
                    'Misterio resuelto: la combinación de taponamientos geotérmicos en el Cañón y emisiones laterales del volcán acidificaba las cuencas. Despejar los respiraderos restaura la región.'}
                </p>
              </div>
            </div>

            {/* Right Interactive Instrument Viewport */}
            <div className="md:col-span-8 overflow-y-auto forest-scroll p-6 space-y-5">
              {!isCollected ? (
                <div className="p-6 rounded-xl border border-slate-800 bg-slate-900/50 space-y-4">
                  <div className="text-xs font-mono-tabular uppercase text-amber-300">
                    Muestra pendiente de recolección en campo
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-100">
                    {activeSample.label}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Equipa el <strong className="text-white">Kit de Muestras [2]</strong> o acércate al vial luminoso en{' '}
                    <strong className="text-cyan-300">{BIOME_LABELS[activeSample.biome].name}</strong> y pulsa{' '}
                    <strong className="text-white">[E]</strong> para recolectar la muestra.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onTrackTarget(
                        activeSample.label,
                        activeSample.position[0],
                        activeSample.position[1],
                      );
                      onClose();
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>Guiar hacia la muestra</span>
                  </button>
                </div>
              ) : isAnalyzed ? (
                <div className="p-6 rounded-xl border border-emerald-500/35 bg-emerald-950/20 space-y-4">
                  <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Análisis completado</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-100">
                    {activeSample.findingTitle}
                  </h3>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activeSample.findingSummary}
                  </p>
                  <div className="p-3.5 rounded-lg border border-amber-500/30 bg-amber-950/25 text-xs text-amber-200 leading-relaxed">
                    {activeSample.mysteryFragment}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono-tabular uppercase text-cyan-400">
                        {activeSample.puzzleKind === 'microscope' && 'INSTRUMENTO: MICROSCOPÍA ÓPTICA'}
                        {activeSample.puzzleKind === 'dna' && 'INSTRUMENTO: SECUENCIADOR GENÓMICO'}
                        {activeSample.puzzleKind === 'taxonomy' && 'INSTRUMENTO: CLASIFICACIÓN TAXONÓMICA'}
                        {activeSample.puzzleKind === 'acoustics' && 'INSTRUMENTO: ESPECTRÓMETRO BIOACÚSTICO'}
                      </div>
                      <h3 className="font-display text-xl font-bold text-slate-100 mt-0.5">
                        {activeSample.label}
                      </h3>
                    </div>
                  </div>

                  {/* MINIGAME 1: MICROSCOPE */}
                  {activeSample.puzzleKind === 'microscope' && (
                    <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/70 space-y-4">
                      <div className="flex flex-col sm:flex-row items-center gap-5">
                        {/* Circular Optical Lens */}
                        <div className="relative w-44 h-44 rounded-full border-4 border-slate-700 bg-[#07131d] overflow-hidden shrink-0 flex items-center justify-center">
                          <svg
                            viewBox="0 0 120 120"
                            className="w-36 h-36 transition-all duration-150"
                            style={{
                              filter: `blur(${microscopeBlurPx.toFixed(1)}px)`,
                            }}
                          >
                            <circle
                              cx="60"
                              cy="60"
                              r="52"
                              fill="none"
                              stroke="rgba(148,163,184,0.22)"
                              strokeDasharray="3 3"
                            />
                            {/* Diatoms */}
                            <ellipse
                              cx="42"
                              cy="50"
                              rx="18"
                              ry="7"
                              transform="rotate(-22 42 50)"
                              fill={
                                stainVal === 'azul'
                                  ? '#38bdf8'
                                  : stainVal === 'fluorescente'
                                  ? '#a3e635'
                                  : '#94a3b8'
                              }
                              opacity="0.85"
                            />
                            <ellipse
                              cx="76"
                              cy="70"
                              rx="16"
                              ry="6"
                              transform="rotate(28 76 70)"
                              fill={
                                stainVal === 'azul'
                                  ? '#0ea5e9'
                                  : stainVal === 'fluorescente'
                                  ? '#4ade80'
                                  : '#64748b'
                              }
                              opacity="0.85"
                            />
                            {/* Acid sulfate micro-granules highlighted by blue stain */}
                            <circle
                              cx="58"
                              cy="42"
                              r="4"
                              fill={stainVal === 'azul' ? '#f59e0b' : '#475569'}
                            />
                            <circle
                              cx="64"
                              cy="82"
                              r="3.2"
                              fill={stainVal === 'azul' ? '#f59e0b' : '#475569'}
                            />
                          </svg>
                          <div className="absolute inset-0 pointer-events-none border border-cyan-500/20 rounded-full" />
                        </div>

                        <div className="flex-1 w-full space-y-4">
                          <div>
                            <div className="flex items-center justify-between text-xs font-mono-tabular text-slate-300 mb-1.5">
                              <span>CALIBRACIÓN DE ENFOQUE</span>
                              <span className="text-cyan-300">{focusVal} µm</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={focusVal}
                              onChange={(e) => setFocusVal(Number(e.target.value))}
                              className="w-full accent-cyan-400 cursor-pointer"
                            />
                          </div>

                          <div>
                            <div className="text-xs font-mono-tabular text-slate-300 mb-1.5">
                              TINCIÓN REACTIVA DE MUESTRA
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {(['ninguna', 'azul', 'fluorescente'] as const).map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => setStainVal(st)}
                                  className={`px-3 py-1.5 rounded-md text-xs font-medium border cursor-pointer whitespace-nowrap shrink-0 ${
                                    stainVal === st
                                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                                  }`}
                                >
                                  {st === 'ninguna'
                                    ? 'Sin tinción'
                                    : st === 'azul'
                                    ? 'Azul Metileno (Sulfatos)'
                                    : 'Verde Fluorescente'}
                                </button>
                              ))}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={handleVerifyMicroscope}
                            className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            Capturar lectura microscópica
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* MINIGAME 2: DNA SEQUENCING */}
                  {activeSample.puzzleKind === 'dna' && (
                    <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/70 space-y-4">
                      <div className="flex items-center gap-2 text-xs text-slate-300">
                        <Dna className="w-4 h-4 text-cyan-400" />
                        <span>
                          Construye la cadena complementaria de ADN (regla: <strong className="font-mono-tabular text-white">A↔T</strong> y{' '}
                          <strong className="font-mono-tabular text-white">C↔G</strong>).
                        </span>
                      </div>

                      <div className="grid grid-cols-6 gap-2 max-w-md">
                        {(activeSample.dnaSequence || 'ATCGTA').split('').map((base, idx) => (
                          <div
                            key={`${base}-${idx}`}
                            className="flex flex-col items-center gap-1.5 p-2 rounded-lg bg-slate-950 border border-slate-800 font-mono-tabular"
                          >
                            <span className="text-sm font-bold text-cyan-300">{base}</span>
                            <span className="text-[10px] text-slate-600">|</span>
                            <span
                              className={`text-sm font-bold ${
                                dnaInput[idx] ? 'text-emerald-300' : 'text-slate-600'
                              }`}
                            >
                              {dnaInput[idx] || '?'}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {(['A', 'T', 'C', 'G'] as const).map((b) => (
                          <button
                            key={b}
                            type="button"
                            onClick={() => {
                              const maxLen = (activeSample.dnaSequence || 'ATCGTA').length;
                              if (dnaInput.length < maxLen) {
                                setDnaInput((prev) => [...prev, b]);
                              }
                            }}
                            className="w-10 h-10 rounded-lg font-mono-tabular font-bold text-sm bg-slate-800 border border-slate-700 text-slate-100 hover:border-cyan-400 hover:text-cyan-200 cursor-pointer"
                          >
                            {b}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setDnaInput([])}
                          className="px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 border border-slate-700 text-slate-300 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Limpiar
                        </button>
                        <button
                          type="button"
                          onClick={handleVerifyDna}
                          className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Secuenciar gen
                        </button>
                      </div>
                    </div>
                  )}

                  {/* MINIGAME 3: TAXONOMY */}
                  {activeSample.puzzleKind === 'taxonomy' && (
                    <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/70 space-y-4">
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Esporas con emisión verde-azulada por luciferina recogidas sobre madera de roble húmeda. ¿A qué división y familia taxonómica pertenecen?
                      </p>
                      <div className="space-y-2">
                        {(activeSample.taxonOptions || []).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setSelectedTaxon(opt)}
                            className={`w-full p-3 rounded-lg border text-left text-xs font-mono-tabular transition-colors cursor-pointer ${
                              selectedTaxon === opt
                                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                                : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={handleVerifyTaxonomy}
                        className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Validar taxonomía
                      </button>
                    </div>
                  )}

                  {/* MINIGAME 4: BIOACOUSTICS */}
                  {activeSample.puzzleKind === 'acoustics' && (
                    <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/70 space-y-4">
                      <p className="text-xs text-slate-300 leading-relaxed">
                        La sonda de ceniza captó una vocalización territorial sobre el cráter. Reproduce el audio desconocido y compáralo con las firmas de referencia.
                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          soundEngine.playAnimalCall(
                            activeSample.acousticSpeciesId || 'halcon_crater',
                            0.14,
                          )
                        }
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500/20 border border-amber-400/40 text-amber-200 hover:bg-amber-500/30 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Volume2 className="w-4 h-4" />
                        <span>Reproducir grabación de campo</span>
                      </button>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {ACOUSTIC_CANDIDATES.map((spId) => {
                          const sp = SPECIES_CATALOG.find((s) => s.id === spId);
                          if (!sp) return null;
                          const selected = selectedAcousticId === spId;
                          return (
                            <div
                              key={spId}
                              className={`p-3 rounded-lg border transition-colors ${
                                selected
                                  ? 'bg-cyan-500/20 border-cyan-400'
                                  : 'bg-slate-950/60 border-slate-800'
                              }`}
                            >
                              <div className="text-xs font-semibold text-slate-100">{sp.name}</div>
                              <div className="text-[11px] font-mono-tabular text-slate-400 mt-0.5">
                                {sp.callFrequencyHz ?? 400} Hz
                              </div>
                              <div className="mt-2.5 flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => soundEngine.playAnimalCall(spId, 0.14)}
                                  className="px-2 py-1 rounded text-[11px] bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                                >
                                  Oír patrón
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedAcousticId(spId)}
                                  className={`px-2 py-1 rounded text-[11px] cursor-pointer ${
                                    selected
                                      ? 'bg-cyan-500 text-slate-950 font-semibold'
                                      : 'bg-slate-800 text-cyan-300 hover:bg-slate-700'
                                  }`}
                                >
                                  Elegir
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={handleVerifyAcoustic}
                        className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Confirmar huella acústica
                      </button>
                    </div>
                  )}

                  {puzzleFeedback && (
                    <div className="p-3 rounded-lg border border-slate-700 bg-slate-900 text-xs text-cyan-200">
                      {puzzleFeedback}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* REMEDIES TAB */
          <div className="flex-1 overflow-y-auto forest-scroll p-6 space-y-4">
            <div className="text-xs text-slate-300">
              Sintetiza medicinas naturales con las plantas que descubras en cada bioma y acércate al animal herido para curarlo con <strong className="text-white">[E]</strong>.
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {RESCUE_ANIMALS.map((animal) => {
                const crafted = craftedRemedies.includes(animal.remedyId);
                const healed = healedAnimals.includes(animal.id);
                const hasAllFlora = animal.requiredFloraIds.every((fid) =>
                  discoveredSpecies.includes(fid),
                );
                const floraNames = animal.requiredFloraIds
                  .map((fid) => SPECIES_CATALOG.find((s) => s.id === fid)?.name || fid)
                  .join(', ');

                return (
                  <div
                    key={animal.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-4 ${
                      healed
                        ? 'bg-emerald-950/25 border-emerald-500/35'
                        : 'bg-slate-900/60 border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="text-[11px] font-mono-tabular uppercase text-emerald-400">
                        {BIOME_LABELS[animal.biome].name} · {healed ? 'Curado' : 'Requiere atención'}
                      </div>
                      <h3 className="text-base font-bold text-slate-100 mt-1">{animal.name}</h3>
                      <p className="text-xs text-amber-300 mt-0.5">{animal.ailment}</p>
                      <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                        {animal.symptomSummary}
                      </p>

                      <div className="mt-3 pt-3 border-t border-slate-800 text-xs">
                        <div className="text-slate-400">Fórmula:</div>
                        <div className="font-semibold text-slate-200">{animal.remedyName}</div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          Ingrediente botánico:{' '}
                          <span className={hasAllFlora ? 'text-emerald-300' : 'text-rose-300'}>
                            {floraNames} ({hasAllFlora ? 'Catalogada' : 'Sin descubrir'})
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!crafted ? (
                        <button
                          type="button"
                          disabled={!hasAllFlora}
                          onClick={() => onRemedyCrafted(animal.remedyId)}
                          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            hasAllFlora
                              ? 'bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <FlaskConical className="w-3.5 h-3.5" />
                          <span>Preparar remedio</span>
                        </button>
                      ) : (
                        <span className="text-xs font-mono-tabular text-emerald-400">
                          {healed ? '✓ Paciente recuperado' : '✓ Remedio en mochila'}
                        </span>
                      )}

                      {!healed && (
                        <button
                          type="button"
                          onClick={() => {
                            onTrackTarget(
                              animal.name,
                              animal.position[0],
                              animal.position[1],
                            );
                            onClose();
                          }}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>Localizar</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
