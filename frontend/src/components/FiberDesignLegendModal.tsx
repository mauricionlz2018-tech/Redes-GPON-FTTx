import React from 'react';
import { X, Network, GitCommit, Layers, Info } from 'lucide-react';
import { FIBER_DESIGN_COLORS } from './standardFiberIcons';
import { getRouteDistance } from '../utils/geoUtils';
import { FiberRoute, EmpalmeClosure } from '../types';
import { useLanguage } from '../context/LanguageContext';

const LEGEND_COPY = {
  es: {
    f96: 'Fibra 96H Troncal',
    f48: 'Fibra 48H Troncal',
    f12t: 'Fibra 12H Troncal',
    f12d: 'Fibra 12H Distribución',
    reserveShort: '0.00 km (En Reserva / Fase 2)',
    expansionCap: 'Capacidad de Ampliación',
    closuresLabel: 'Mufas de Empalme:',
    slackLabel: 'Gasas de Reserva:',
    cfePolesLabel: 'Postes CFE:',
    propPolesLabel: 'Postes Propuestos:',
    splicesTitle: 'Tipo Fusiones Ópticas',
    splicesSub: 'Estándares de empalme por fusión térmica en la red de fibra',
    s1Title: '1. Fusión de Paso (Troncal a Troncal)',
    s1Badge: 'Continuidad',
    s1Desc: 'Unión hilo a hilo directa (1:1) entre cables principales de 96H o 48H manteniendo el código de colores estricto para continuidad de la ruta troncal interurbana.',
    s2Title: '2. Fusión de Derivación (Troncal a Ramal/NAP)',
    s2Badge: 'Splitter',
    s2Desc: 'Derivación de un hilo troncal alimentador hacia la entrada IN de un divisor óptico o caja terminal NAP para alimentar clústeres residenciales.',
    s3Title: '3. Fusión en Sangría (Mid-Span Access)',
    s3Badge: 'Sin corte',
    s3Desc: 'Se abre una ventana longitudinal en la cubierta del cable sin cortar las fibras restantes, extrayendo únicamente los hilos requeridos en la mufa.',
    s4Title: '4. Remate y Conectorización SC/APC',
    s4Badge: 'Bandeja',
    s4Desc: 'Empalme con pigtails preconectorizados SC/APC con pulido angular de 8° para pérdidas de retorno óptico > 60 dB.',
    colorCodeTitle: 'Código Cromático de Hilos (TIA-598)',
    colors: ['1. Azul', '2. Nar', '3. Verde', '4. Café', '5. Gris', '6. Blan', '7. Rojo', '8. Neg'],
    symbolsTitle: 'Simbología para el Diseño',
    symbolsSub: 'Iconografía de plano conforme al estándar de ingeniería de red',
    sym1Title: 'Divisor Óptico 1:8 Troncal',
    sym1Desc: 'Triángulo azul con 8 salidas acopladas hacia el siguiente nivel de distribución.',
    sym2Title: 'Divisor Óptico 1:8 NAP',
    sym2Desc: 'Triángulo magenta con caja interior para acometidas directas a abonados.',
    sym3Title: 'Caja Terminal NAP (8 / 16 Puertos)',
    sym3Desc: 'Punto de acceso al usuario final con semáforo de saturación en tiempo real.',
    sym4Title: 'Cierre de Empalme / Mufa Torpedo',
    sym4Desc: 'Cilindro domo hermético IP68 para fusión de cables principales y derivaciones.',
    sym5Title: 'Gasa / Reserva Técnica (30m / 50m)',
    sym5Desc: 'Reserva de fibra enrollada en poste para mantenimiento y contingencias de corte.',
    sym6Title: 'Poste Propuesto (Rojo) & CFE (Gris)',
    sym6Desc: 'Círculo rojo para postes proyectados por ingeniería; gris para infraestructura CFE.',
    footerNote: 'Todos los elementos han sido importados con alta precisión geodésica directamente desde el plano Troncal IXT-JOC.kmz. Puedes añadir nuevas rutas troncales, ramales y mufas con cálculo de distancia automático desde la barra de herramientas.',
    acceptBtn: 'Entendido y Aceptar'
  },
  en: {
    f96: '96F Trunk Fiber',
    f48: '48F Trunk Fiber',
    f12t: '12F Trunk Fiber',
    f12d: '12F Distribution Fiber',
    reserveShort: '0.00 km (Reserve / Phase 2)',
    expansionCap: 'Expansion Capacity',
    closuresLabel: 'Splice Closures:',
    slackLabel: 'Slack Loops:',
    cfePolesLabel: 'CFE Poles:',
    propPolesLabel: 'Proposed Poles:',
    splicesTitle: 'Optical Splice Types',
    splicesSub: 'Thermal fusion splicing standards across the fiber network',
    s1Title: '1. Pass-Through Splice (Trunk to Trunk)',
    s1Badge: 'Continuity',
    s1Desc: 'Direct 1:1 fiber-to-fiber splice between 96F or 48F main cables preserving strict color coding for intercity trunk continuity.',
    s2Title: '2. Branch Splice (Trunk to Branch/NAP)',
    s2Badge: 'Splitter',
    s2Desc: 'Drops a feeder trunk strand into the IN port of an optical splitter or NAP terminal box to serve residential clusters.',
    s3Title: '3. Mid-Span Access (Ring Cut)',
    s3Badge: 'Uncut',
    s3Desc: 'Opens a longitudinal window in the cable jacket without cutting remaining fibers, extracting only the required strands inside the closure.',
    s4Title: '4. Termination & SC/APC Connectorization',
    s4Badge: 'Tray',
    s4Desc: 'Splicing with pre-terminated SC/APC pigtails featuring an 8° angled polish for optical return loss > 60 dB.',
    colorCodeTitle: 'Fiber Color Code (TIA-598)',
    colors: ['1. Blue', '2. Org', '3. Green', '4. Brown', '5. Slate', '6. White', '7. Red', '8. Black'],
    symbolsTitle: 'Design Symbology',
    symbolsSub: 'Map iconography following network engineering standards',
    sym1Title: '1:8 Trunk Optical Splitter',
    sym1Desc: 'Blue triangle with 8 coupled outputs feeding the next distribution tier.',
    sym2Title: '1:8 NAP Optical Splitter',
    sym2Desc: 'Magenta triangle with inner box for direct subscriber drop connections.',
    sym3Title: 'NAP Terminal Box (8 / 16 Ports)',
    sym3Desc: 'End-user access point with real-time saturation status indicator.',
    sym4Title: 'Splice Closure / Torpedo Dome',
    sym4Desc: 'IP68 hermetic dome enclosure for main trunk and branch fiber splicing.',
    sym5Title: 'Slack Loop / Technical Reserve (30m / 50m)',
    sym5Desc: 'Coiled fiber reserve on pole for maintenance and fiber-cut contingencies.',
    sym6Title: 'Proposed Pole (Red) & CFE (Gray)',
    sym6Desc: 'Red circle for engineering-projected poles; gray for existing CFE utility poles.',
    footerNote: 'All elements were imported with high geodetic precision from the Troncal IXT-JOC.kmz design. You can add new trunk routes, branches, and closures with automatic distance calculation from the toolbar.',
    acceptBtn: 'Got It & Accept'
  },
  pt: {
    f96: 'Fibra 96FO Tronco',
    f48: 'Fibra 48FO Tronco',
    f12t: 'Fibra 12FO Tronco',
    f12d: 'Fibra 12FO Distribuição',
    reserveShort: '0.00 km (Reserva / Fase 2)',
    expansionCap: 'Capacidade de Expansão',
    closuresLabel: 'Caixas de Emenda:',
    slackLabel: 'Sobras Técnicas:',
    cfePolesLabel: 'Postes CFE:',
    propPolesLabel: 'Postes Propostos:',
    splicesTitle: 'Tipos de Fusões Ópticas',
    splicesSub: 'Padrões de emenda por fusão térmica na rede de fibra',
    s1Title: '1. Fusão de Passagem (Tronco a Tronco)',
    s1Badge: 'Continuidade',
    s1Desc: 'União fibra a fibra direta (1:1) entre cabos principais de 96FO ou 48FO mantendo o código de cores rigoroso para continuidade da rota tronco.',
    s2Title: '2. Fusão de Derivação (Tronco a Ramal/NAP)',
    s2Badge: 'Splitter',
    s2Desc: 'Derivação de uma fibra tronco alimentadora para a entrada IN de um divisor óptico ou caixa terminal NAP para atender grupos residenciais.',
    s3Title: '3. Fusão em Sangria (Mid-Span Access)',
    s3Badge: 'Sem corte',
    s3Desc: 'Abre-se uma janela longitudinal na capa do cabo sem cortar as fibras restantes, extraindo apenas as fibras necessárias na emenda.',
    s4Title: '4. Terminação e Conectorização SC/APC',
    s4Badge: 'Bandeja',
    s4Desc: 'Emenda com pigtails pré-conectorizados SC/APC com polimento angular de 8° para perda de retorno óptico > 60 dB.',
    colorCodeTitle: 'Código de Cores de Fibras (TIA-598)',
    colors: ['1. Azul', '2. Lar', '3. Verde', '4. Marrom', '5. Cinza', '6. Bran', '7. Verm', '8. Pret'],
    symbolsTitle: 'Simbologia para o Projeto',
    symbolsSub: 'Iconografia de mapa conforme padrão de engenharia de rede',
    sym1Title: 'Divisor Óptico 1:8 Tronco',
    sym1Desc: 'Triângulo azul com 8 saídas acopladas para o próximo nível de distribuição.',
    sym2Title: 'Divisor Óptico 1:8 NAP',
    sym2Desc: 'Triângulo magenta com caixa interna para conexões diretas a assinantes.',
    sym3Title: 'Caixa Terminal NAP (8 / 16 Portas)',
    sym3Desc: 'Ponto de acesso ao usuário final com semáforo de saturação em tempo real.',
    sym4Title: 'Caixa de Emenda / Torpedo',
    sym4Desc: 'Cilindro domo hermético IP68 para fusão de cabos principais e derivações.',
    sym5Title: 'Sobra Técnica (30m / 50m)',
    sym5Desc: 'Reserva de fibra enrolada em poste para manutenção e contingências de rompimento.',
    sym6Title: 'Poste Proposto (Vermelho) & CFE (Cinza)',
    sym6Desc: 'Círculo vermelho para postes projetados pela engenharia; cinza para infraestrutura CFE.',
    footerNote: 'Todos os elementos foram importados com alta precisão geodésica a partir do projeto Troncal IXT-JOC.kmz. Você pode adicionar novas rotas tronco, ramais e emendas com cálculo automático de distância pela barra de ferramentas.',
    acceptBtn: 'Entendi e Aceitar'
  }
} as const;

interface FiberDesignLegendModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeRoutes?: FiberRoute[];
  activeEmpalmes?: EmpalmeClosure[];
  totalGasasCount?: number;
  totalPostesCfeCount?: number;
  totalPostesPropuestosCount?: number;
}

interface CalculatedMetrics {
  totalMetros: number;
  totalKm: number;
  rutas96H_metros: number;
  rutas48H_metros: number;
  rutas24H_metros: number;
  rutas12HTroncal_metros: number;
  rutas12HDist_metros: number;
  totalMufas: number;
  totalGasas: number;
  totalPostesCfe: number;
  totalPostesPropuestos: number;
  totalRutasTrazadas: number;
}

export const FiberDesignLegendModal: React.FC<FiberDesignLegendModalProps> = ({
  isOpen,
  onClose,
  activeRoutes = [],
  activeEmpalmes,
  totalGasasCount = 31,
  totalPostesCfeCount = 803,
  totalPostesPropuestosCount = 144
}) => {
  const { t, language } = useLanguage();
  const copy = LEGEND_COPY[language] || LEGEND_COPY.es;
  if (!isOpen) return null;

  const calculatedMetrics: CalculatedMetrics = React.useMemo(() => {
    let totM = 0;
    let r96 = 0;
    let r48 = 0;
    let r24 = 0;
    let r12T = 0;
    let r12D = 0;

    activeRoutes.forEach((r) => {
      const { metros: dist } = getRouteDistance(r);
      totM += dist;
      const st = (r.subtipo || '').toLowerCase();
      const cap = r.hilos || 0;
      if (cap === 96 || st.includes('96')) {
        r96 += dist;
      } else if (cap === 48 || st.includes('48')) {
        r48 += dist;
      } else if (cap === 24 || st.includes('24')) {
        r24 += dist;
      } else if (cap === 12 && (st.includes('distribuc') || r.tipo === 'ramal')) {
        r12D += dist;
      } else if (cap === 12 || st.includes('12')) {
        r12T += dist;
      } else {
        r48 += dist;
      }
    });

    return {
      totalMetros: Math.round(totM),
      totalKm: Number((totM / 1000).toFixed(2)),
      rutas96H_metros: Math.round(r96),
      rutas48H_metros: Math.round(r48),
      rutas24H_metros: Math.round(r24),
      rutas12HTroncal_metros: Math.round(r12T),
      rutas12HDist_metros: Math.round(r12D),
      totalMufas: activeEmpalmes ? activeEmpalmes.length : 11,
      totalGasas: totalGasasCount,
      totalPostesCfe: totalPostesCfeCount,
      totalPostesPropuestos: totalPostesPropuestosCount,
      totalRutasTrazadas: activeRoutes.length
    };
  }, [activeRoutes, activeEmpalmes, totalGasasCount, totalPostesCfeCount, totalPostesPropuestosCount]);


  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden my-auto text-slate-900 dark:text-white transition-colors">
        {/* Cabecera del Modal */}
        <div className="bg-slate-100 dark:bg-slate-800 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-sky-500/20 text-sky-600 dark:text-sky-400 rounded-xl shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                {t('legendModal.title')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('legendModal.subtitle')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer shrink-0"
            title={t('common.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* TABLA DE METRAJES Y DISTANCIAS TOTALES */}
          <div className="bg-gradient-to-br from-slate-50 to-sky-50/40 dark:from-slate-800/50 dark:to-slate-900/50 rounded-xl p-3.5 sm:p-4 border border-sky-200/80 dark:border-slate-700 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
              <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Network className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <span>{t('legendModal.totalFiberCompute')}</span>
              </h3>
              <span className="text-xs font-semibold bg-sky-600 text-white px-3 py-1 rounded-full shadow-xs self-start sm:self-auto">
                {t('legendModal.totalNetwork', { km: calculatedMetrics.totalKm.toLocaleString(), m: calculatedMetrics.totalMetros.toLocaleString() })}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* 96H Troncal */}
              <div className="bg-white dark:bg-slate-800 p-3 rounded-lg border-l-4 border-purple-800 shadow-xs">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <span className="w-3 h-1 rounded" style={{ backgroundColor: FIBER_DESIGN_COLORS.fibraTroncal96H }} />
                  {copy.f96}
                </div>
                <div className="text-base font-black text-purple-950 dark:text-purple-300 mt-1">
                  {calculatedMetrics.rutas96H_metros > 0
                    ? `${(calculatedMetrics.rutas96H_metros / 1000).toFixed(2)} km`
                    : copy.reserveShort}
                </div>
                <div className="text-[10px] text-slate-500 font-mono">
                  {calculatedMetrics.rutas96H_metros > 0
                    ? `${calculatedMetrics.rutas96H_metros.toLocaleString()} ML`
                    : copy.expansionCap}
                </div>
              </div>


              {/* 48H Troncal */}
              <div className="bg-white dark:bg-slate-800 p-3 rounded-lg border-l-4 border-amber-800 shadow-xs">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <span className="w-3 h-1 rounded" style={{ backgroundColor: FIBER_DESIGN_COLORS.fibraTroncal48H }} />
                  {copy.f48}
                </div>
                <div className="text-base font-black text-amber-950 dark:text-amber-300 mt-1">
                  {(calculatedMetrics.rutas48H_metros / 1000).toFixed(2)} km
                </div>
                <div className="text-[10px] text-slate-500 font-mono">
                  {calculatedMetrics.rutas48H_metros.toLocaleString()} ML
                </div>
              </div>

              {/* 12H Troncal */}
              <div className="bg-white dark:bg-slate-800 p-3 rounded-lg border-l-4 border-pink-600 shadow-xs">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <span className="w-3 h-1 rounded" style={{ backgroundColor: FIBER_DESIGN_COLORS.fibraTroncal12H }} />
                  {copy.f12t}
                </div>
                <div className="text-base font-black text-pink-900 dark:text-pink-300 mt-1">
                  {(calculatedMetrics.rutas12HTroncal_metros / 1000).toFixed(2)} km
                </div>
                <div className="text-[10px] text-slate-500 font-mono">
                  {calculatedMetrics.rutas12HTroncal_metros.toLocaleString()} ML
                </div>
              </div>

              {/* 12H Distribución */}
              <div className="bg-white dark:bg-slate-800 p-3 rounded-lg border-l-4 border-cyan-400 shadow-xs">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <span className="w-3 h-1 rounded" style={{ backgroundColor: FIBER_DESIGN_COLORS.fibraDistribucion12H }} />
                  {copy.f12d}
                </div>
                <div className="text-base font-black text-cyan-900 dark:text-cyan-300 mt-1">
                  {(calculatedMetrics.rutas12HDist_metros / 1000).toFixed(2)} km
                </div>
                <div className="text-[10px] text-slate-500 font-mono">
                  {calculatedMetrics.rutas12HDist_metros.toLocaleString()} ML
                </div>
              </div>
            </div>

            {/* Elementos físicos inventariados */}
            <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between text-xs text-slate-600 dark:text-slate-300 gap-2">
              <div className="flex items-center gap-1.5">
                <GitCommit className="w-3.5 h-3.5 text-sky-600" />
                <span>{copy.closuresLabel} <strong>{calculatedMetrics.totalMufas}</strong></span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-blue-600">∞</span>
                <span>{copy.slackLabel} <strong>{calculatedMetrics.totalGasas}</strong></span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-500 inline-block" />
                <span>{copy.cfePolesLabel} <strong>{calculatedMetrics.totalPostesCfe}</strong></span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" />
                <span>{copy.propPolesLabel} <strong>{calculatedMetrics.totalPostesPropuestos}</strong></span>
              </div>
            </div>
          </div>

          {/* GRID COMPARATIVO: TIPO FUSIONES vs SIMBOLOGÍA PARA EL DISEÑO */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* 1. COLUMNA IZQUIERDA: TIPO FUSIONES */}
            <div className="bg-white dark:bg-slate-800/80 rounded-xl p-4 border border-slate-200 dark:border-slate-700 shadow-sm">
              <div className="border-b border-slate-200 dark:border-slate-700 pb-2 mb-3">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 text-xs font-mono font-bold">
                    &gt;&lt;
                  </span>
                  {copy.splicesTitle}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {copy.splicesSub}
                </p>
              </div>

              <div className="space-y-3 text-xs">
                {/* Fusión de Paso */}
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
                  <div className="font-semibold text-slate-900 dark:text-white flex items-center justify-between">
                    <span>{copy.s1Title}</span>
                    <span className="text-[10px] bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded">
                      {copy.s1Badge}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 mt-1 text-[11px] leading-relaxed">
                    {copy.s1Desc}
                  </p>
                </div>

                {/* Fusión de Derivación */}
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
                  <div className="font-semibold text-slate-900 dark:text-white flex items-center justify-between">
                    <span>{copy.s2Title}</span>
                    <span className="text-[10px] bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 px-1.5 py-0.5 rounded">
                      Splitter
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 mt-1 text-[11px] leading-relaxed">
                    {copy.s2Desc}
                  </p>
                </div>

                {/* Fusión de Sangría */}
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
                  <div className="font-semibold text-slate-900 dark:text-white flex items-center justify-between">
                    <span>{copy.s3Title}</span>
                    <span className="text-[10px] bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded">
                      {copy.s3Badge}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 mt-1 text-[11px] leading-relaxed">
                    {copy.s3Desc}
                  </p>
                </div>

                {/* Remate de Fibras */}
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
                  <div className="font-semibold text-slate-900 dark:text-white flex items-center justify-between">
                    <span>{copy.s4Title}</span>
                    <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 px-1.5 py-0.5 rounded">
                      {copy.s4Badge}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 mt-1 text-[11px] leading-relaxed">
                    {copy.s4Desc}
                  </p>
                </div>

                {/* Código de Colores TIA-598 */}
                <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <div className="font-semibold text-[11px] text-slate-700 dark:text-slate-300 mb-1.5">
                    {copy.colorCodeTitle}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 text-[10px] font-mono">
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> {copy.colors[0]}</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-orange-500" /> {copy.colors[1]}</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-green-600" /> {copy.colors[2]}</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-900" /> {copy.colors[3]}</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-slate-400" /> {copy.colors[4]}</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-white border border-slate-400" /> {copy.colors[5]}</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-red-600" /> {copy.colors[6]}</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-black border border-white" /> {copy.colors[7]}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. COLUMNA DERECHA: SIMBOLOGÍA PARA EL DISEÑO */}
            <div className="bg-white dark:bg-slate-800/80 rounded-xl p-4 border border-slate-200 dark:border-slate-700 shadow-sm">
              <div className="border-b border-slate-200 dark:border-slate-700 pb-2 mb-3">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-pink-100 dark:bg-pink-900/50 text-pink-700 dark:text-pink-300 text-xs font-bold">
                    ▲
                  </span>
                  {copy.symbolsTitle}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {copy.symbolsSub}
                </p>
              </div>

              <div className="space-y-2.5 text-xs">
                {/* 1. {copy.sym1Title} */}
                <div className="flex items-center gap-3 p-2 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
                  <div className="w-10 h-8 flex items-center justify-center shrink-0">
                    <svg width="34" height="24" viewBox="0 0 34 24" fill="none">
                      <polygon points="26,2 6,12 26,22" fill="#1e88e5" stroke="#ffffff" strokeWidth="1.5" />
                      <line x1="2" y1="12" x2="6" y2="12" stroke="#ffffff" strokeWidth="2" />
                      <line x1="26" y1="5" x2="32" y2="5" stroke="#2563eb" strokeWidth="1.5" />
                      <line x1="26" y1="9" x2="32" y2="9" stroke="#f97316" strokeWidth="1.5" />
                      <line x1="26" y1="13" x2="32" y2="13" stroke="#16a34a" strokeWidth="1.5" />
                      <line x1="26" y1="17" x2="32" y2="17" stroke="#dc2626" strokeWidth="1.5" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">Divisor Óptico 1:8 Troncal</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {copy.sym1Desc}
                    </div>
                  </div>
                </div>

                {/* 2. {copy.sym2Title} */}
                <div className="flex items-center gap-3 p-2 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
                  <div className="w-10 h-8 flex items-center justify-center shrink-0">
                    <svg width="34" height="24" viewBox="0 0 34 24" fill="none">
                      <polygon points="26,2 6,12 26,22" fill="#d81b60" stroke="#ffffff" strokeWidth="1.5" />
                      <rect x="15" y="8" width="6" height="8" fill="#ffffff" stroke="#d81b60" strokeWidth="1" rx="1" />
                      <line x1="2" y1="12" x2="6" y2="12" stroke="#ffffff" strokeWidth="2" />
                      <line x1="26" y1="5" x2="32" y2="5" stroke="#2563eb" strokeWidth="1.5" />
                      <line x1="26" y1="9" x2="32" y2="9" stroke="#f97316" strokeWidth="1.5" />
                      <line x1="26" y1="13" x2="32" y2="13" stroke="#16a34a" strokeWidth="1.5" />
                      <line x1="26" y1="17" x2="32" y2="17" stroke="#dc2626" strokeWidth="1.5" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">Divisor Óptico 1:8 NAP</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {copy.sym2Desc}
                    </div>
                  </div>
                </div>

                {/* 3. Caja NAP */}
                <div className="flex items-center gap-3 p-2 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
                  <div className="w-10 h-8 flex items-center justify-center shrink-0">
                    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
                      <polygon points="13,2 24,22 2,22" fill="#10b981" stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
                      <rect x="10" y="12" width="6" height="6" rx="1" fill="#ffffff" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{copy.sym3Title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {copy.sym3Desc}
                    </div>
                  </div>
                </div>

                {/* 4. Cierre de Empalme / Mufa */}
                <div className="flex items-center gap-3 p-2 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
                  <div className="w-10 h-8 flex items-center justify-center shrink-0">
                    <svg width="34" height="20" viewBox="0 0 34 20" fill="none">
                      <rect x="2" y="3" width="30" height="14" rx="7" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
                      <path d="M12 6 L20 14 M12 14 L20 6" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{copy.sym4Title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {copy.sym4Desc}
                    </div>
                  </div>
                </div>

                {/* 5. Gasa / Reserva Técnica */}
                <div className="flex items-center gap-3 p-2 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
                  <div className="w-10 h-8 flex items-center justify-center shrink-0">
                    <div className="w-7 h-7 rounded-full bg-blue-600 border border-white text-white font-bold flex items-center justify-center text-xs">
                      ∞
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{copy.sym5Title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {copy.sym5Desc}
                    </div>
                  </div>
                </div>

                {/* 6. Postes Propuestos vs CFE */}
                <div className="flex items-center gap-3 p-2 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
                  <div className="w-10 h-8 flex items-center justify-center gap-2 shrink-0">
                    <div className="w-3.5 h-3.5 rounded-full bg-red-600 ring-2 ring-red-300" title="Poste Propuesto" />
                    <div className="w-3 h-3 rounded-full bg-slate-600 text-[6px] text-white flex items-center justify-center" title="Poste CFE">
                      +
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{copy.sym6Title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {copy.sym6Desc}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 bg-sky-50 dark:bg-sky-950/30 p-3 rounded-xl border border-sky-200 dark:border-sky-800">
            <Info className="w-4 h-4 text-sky-600 shrink-0" />
            <span>
              {copy.footerNote}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 dark:bg-slate-950 px-6 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-bold text-xs rounded-xl transition-all cursor-pointer shadow-sm"
          >
            {copy.acceptBtn}
          </button>
        </div>
      </div>
    </div>
  );
};

