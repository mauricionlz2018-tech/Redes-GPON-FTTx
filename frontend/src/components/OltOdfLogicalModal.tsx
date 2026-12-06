import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Server,
  Layers,
  Cpu,
  Activity,
  GitBranch,
  Network,
  CheckCircle2,
  Box,
  Radio,
  Info,
  Sliders,
  Gauge,
  MapPin,
  AlertTriangle
} from 'lucide-react';
import { OdfPanel, NapBox, FiberRoute } from '../types';
import { calculateGpsDistanceMeters } from '../utils/geoUtils';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

const OLT_COPY = {
  es: {
    defaultTitle: 'Arquitectura Lógica OLT / ODF',
    classBadge: 'GPON ITU-T G.984.2 / Clase C+ (ODN 17-32 dB)',
    defaultLoc: 'Centro de Operaciones de Red (NOC) - San José del Rincón',
    closeWin: 'Cerrar ventana',
    tab1: '1. Trazabilidad de Ruta Lógica',
    tab2: '2. Chasis OLT & Puertos PON',
    ports16: '16 Puertos',
    tab3: '3. Distribuidor Pasivo ODF',
    strands48: '48 Hilos TIA-598',
    tab4: '4. Presupuesto Óptico',
    traceTitle: 'Inspección de Ruta Lógica Extremo a Extremo (Trace Route Óptico)',
    traceDesc: 'Selecciona una Caja NAP para trazar dinámicamente todo el enlace óptico, hilo ODF, mufa y cálculo exacto de dBm',
    napLabel: 'Caja NAP:',
    viewOnMap: 'Ver en Mapa',
    topoTitle: 'Topología Fotónica Lógica y Física:',
    activeBox: 'Caja Activa:',
    pathFromOlt: 'Trayecto desde OLT:',
    oltActive: '1. OLT Activa',
    portLabel: 'Puerto:',
    odfCentral: '2. ODF Central',
    passive: 'Pasivo',
    tray1: 'Bandeja #1',
    strandLabel: 'Hilo:',
    odfConn: 'Conector ODF: -0.35 dB SC/APC',
    mufaTorpedo: '3. Mufa Torpedo',
    trunk48: 'Troncal 48H',
    subscribers: 'Abonados',
    saturation: 'Saturación:',
    rxDown: 'Rx Bajada:',
    marginLabel: 'Margen:',
    ontClient: '5. ONT Cliente',
    downLabel: 'Bajada (1490 nm):',
    upLabel: 'Subida (1310 nm):',
    odnTopo: 'Topología ODN:',
    odnCascade: 'División en Cascada 1:8 × 1:16 = 1:128 Máx. por Puerto PON',
    odnSfp: 'Transceptores SFP GPON Clase C+ (Presupuesto ODN: 17 a 32 dB)',
    optOk: 'Enlace Óptico Óptimo (Margen ≥ 5.0 dB)',
    optWarn: 'Alerta de Margen (3.0 a 4.9 dB)',
    optCrit: 'Enlace Crítico (< 3.0 dB)',
    diffTitle: 'Diferenciación de Capa Activa (OLT) vs Pasiva (ODF)',
    diffDesc: 'La OLT (Optical Line Terminal) es el equipo activo de conmutación electrónica que emite luz láser modulada mediante transceptores SFP GPON Clase C+ (+4.50 a +5.00 dBm). Cada puerto PON alimenta una red óptica pasiva mediante splitteo jerárquico 1:128 (1:8 troncal + 1:16 en NAP). El ODF organiza y fusiona físicamente estos hilos hacia la planta externa.',
    chassis: 'Chasis OLT',
    gponCard: 'Tarjeta GPON (Slot 1)',
    gponCardVal: 'GPFD 16 Puertos SFP GPON',
    splitLimit: 'Límite Físico de División',
    splitLimitVal: '1:128 Máx (1:8 × 1:16)',
    totalOnts: 'Abonados ONT Totales',
    ponTitle: 'Puertos GPON SFP (Tarjeta Slot 1) - Capacidad 128 ONTs/PON',
    ponHint: 'Selecciona un puerto PON para ver su carga',
    logicalDetail: 'Detalle Lógico de',
    statusLabel: 'Estado:',
    txPowerLabel: 'Potencia Tx:',
    utilization: 'Utilización',
    napsAssoc: 'Cajas NAP asociadas a este puerto PON',
    noNapsPon: 'No hay cajas NAP asignadas a este puerto PON (Puerto disponible para expansión).',
    odfInfo: 'El ODF Pasivo distribuye los 48 hilos ópticos hacia la troncal 48H divididos en 4 bandejas de 12 fusiones cada una, identificados bajo el código de colores internacional TIA-598.',
    portsScApc: '12 Puertos SC/APC',
    colStrand: 'Hilo',
    colColor: 'Color TIA-598',
    colPort: 'Puerto OLT',
    colState: 'Estado',
    colDest: 'Destino de Fibra Troncal',
    budgetFormulaTitle: 'Cálculo de Presupuesto de Enlace Óptico (Valores de Diseño) - Clases según ITU-T G.984.2:',
    budgetFormula: 'Atenuación Total = (Distancia × Coef. Fibra [0.25 / 0.35 dB/km]) + (Fusiones × 0.10 dB) + (4 Conectores × 0.35 dB) + Pérdida Splitters',
    distLabel: 'Distancia del Tramo OLT - NAP',
    split1Label: 'Splitter Primario en Mufa:',
    split1Sub: 'Ubicado en Mufa Torpedo Troncal',
    split2Label: 'Splitter Secundario en NAP:',
    split2Sub: 'Distribución de puertos por caja NAP',
    noSplit1: 'Sin Splitter Primario (0 dB)',
    lossWord: 'Pérdida',
    resTx: 'Potencia Tx (OLT):',
    resClass: 'Clase C+ GPON',
    resFiberLoss: 'Pérdida Fibra',
    resUp: 'Subida:',
    resTotalAtt: 'Atenuación Total:',
    resRxOnt: 'Potencia Rx (ONT):',
    verdictOk: 'Veredicto del Enlace: Óptimo (Margen ≥ 5.0 dB Conforme)',
    verdictWarn: 'Veredicto del Enlace: Aceptable / Alerta de Margen (3.0 a 4.9 dB)',
    verdictCrit: 'Veredicto del Enlace: Crítico / Requiere Optimización (< 3.0 dB)',
    ontSens: 'Sensibilidad ONT: -30.00 dBm (Clase C+) | Margen Bajada:',
    marginUpLabel: 'Margen Subida:',
    critMargin: 'Margen Crítico',
    acceptBtn: 'Entendido y Aceptar'
  },
  en: {
    defaultTitle: 'OLT / ODF Logical Architecture',
    classBadge: 'GPON ITU-T G.984.2 / Class C+ (ODN 17-32 dB)',
    defaultLoc: 'Network Operations Center (NOC) - San José del Rincón',
    closeWin: 'Close window',
    tab1: '1. Logical Path Trace',
    tab2: '2. OLT Chassis & PON Ports',
    ports16: '16 Ports',
    tab3: '3. Passive ODF Distributor',
    strands48: '48 Strands TIA-598',
    tab4: '4. Optical Budget',
    traceTitle: 'End-to-End Logical Route Inspection (Optical Trace Route)',
    traceDesc: 'Select a NAP Box to dynamically trace the full optical link, ODF strand, closure, and exact dBm calculation',
    napLabel: 'NAP Box:',
    viewOnMap: 'View on Map',
    topoTitle: 'Logical & Physical Photonic Topology:',
    activeBox: 'Active Box:',
    pathFromOlt: 'Path from OLT:',
    oltActive: '1. Active OLT',
    portLabel: 'Port:',
    odfCentral: '2. Central ODF',
    passive: 'Passive',
    tray1: 'Tray #1',
    strandLabel: 'Strand:',
    odfConn: 'ODF Connector: -0.35 dB SC/APC',
    mufaTorpedo: '3. Torpedo Closure',
    trunk48: '48F Trunk',
    subscribers: 'Subscribers',
    saturation: 'Saturation:',
    rxDown: 'Downstream Rx:',
    marginLabel: 'Margin:',
    ontClient: '5. Client ONT',
    downLabel: 'Downstream (1490 nm):',
    upLabel: 'Upstream (1310 nm):',
    odnTopo: 'ODN Topology:',
    odnCascade: 'Cascaded Split 1:8 × 1:16 = 1:128 Max per PON Port',
    odnSfp: 'GPON Class C+ SFP Transceivers (ODN Budget: 17 to 32 dB)',
    optOk: 'Optimal Optical Link (Margin ≥ 5.0 dB)',
    optWarn: 'Margin Alert (3.0 to 4.9 dB)',
    optCrit: 'Critical Link (< 3.0 dB)',
    diffTitle: 'Active Layer (OLT) vs Passive Layer (ODF)',
    diffDesc: 'The OLT (Optical Line Terminal) is the active electronic switching equipment emitting modulated laser light via GPON Class C+ SFP transceivers (+4.50 to +5.00 dBm). Each PON port feeds a passive optical network through a 1:128 hierarchical split (1:8 trunk + 1:16 in NAP). The ODF physically organizes and splices these strands toward the outside plant.',
    chassis: 'OLT Chassis',
    gponCard: 'GPON Board (Slot 1)',
    gponCardVal: 'GPFD 16-Port SFP GPON',
    splitLimit: 'Physical Split Limit',
    splitLimitVal: '1:128 Max (1:8 × 1:16)',
    totalOnts: 'Total ONT Subscribers',
    ponTitle: 'GPON SFP Ports (Slot 1 Board) - Capacity 128 ONTs/PON',
    ponHint: 'Select a PON port to inspect its load',
    logicalDetail: 'Logical Detail for',
    statusLabel: 'Status:',
    txPowerLabel: 'Tx Power:',
    utilization: 'Utilization',
    napsAssoc: 'NAP Boxes associated with this PON port',
    noNapsPon: 'No NAP boxes assigned to this PON port (Available for expansion).',
    odfInfo: 'The Passive ODF distributes 48 optical strands toward the 48F trunk across 4 trays of 12 splices each, identified by the international TIA-598 color code.',
    portsScApc: '12 SC/APC Ports',
    colStrand: 'Strand',
    colColor: 'TIA-598 Color',
    colPort: 'OLT Port',
    colState: 'Status',
    colDest: 'Trunk Fiber Destination',
    budgetFormulaTitle: 'Optical Link Budget Calculation (Design Values) - ITU-T G.984.2 Classes:',
    budgetFormula: 'Total Attenuation = (Distance × Fiber Coef. [0.25 / 0.35 dB/km]) + (Splices × 0.10 dB) + (4 Connectors × 0.35 dB) + Splitter Loss',
    distLabel: 'OLT - NAP Link Distance',
    split1Label: 'Primary Splitter in Closure:',
    split1Sub: 'Located in Trunk Torpedo Closure',
    split2Label: 'Secondary Splitter in NAP:',
    split2Sub: 'Port distribution per NAP box',
    noSplit1: 'No Primary Splitter (0 dB)',
    lossWord: 'Loss',
    resTx: 'Tx Power (OLT):',
    resClass: 'Class C+ GPON',
    resFiberLoss: 'Fiber Loss',
    resUp: 'Upstream:',
    resTotalAtt: 'Total Attenuation:',
    resRxOnt: 'Rx Power (ONT):',
    verdictOk: 'Link Verdict: Optimal (Margin ≥ 5.0 dB Compliant)',
    verdictWarn: 'Link Verdict: Acceptable / Margin Alert (3.0 to 4.9 dB)',
    verdictCrit: 'Link Verdict: Critical / Needs Optimization (< 3.0 dB)',
    ontSens: 'ONT Sensitivity: -30.00 dBm (Class C+) | Downstream Margin:',
    marginUpLabel: 'Upstream Margin:',
    critMargin: 'Critical Margin',
    acceptBtn: 'Got It & Accept'
  },
  pt: {
    defaultTitle: 'Arquitetura Lógica OLT / ODF',
    classBadge: 'GPON ITU-T G.984.2 / Classe C+ (ODN 17-32 dB)',
    defaultLoc: 'Centro de Operações de Rede (NOC) - San José del Rincón',
    closeWin: 'Fechar janela',
    tab1: '1. Rastreabilidade de Rota Lógica',
    tab2: '2. Chassi OLT & Portas PON',
    ports16: '16 Portas',
    tab3: '3. Distribuidor Passivo ODF',
    strands48: '48 Fibras TIA-598',
    tab4: '4. Orçamento Óptico',
    traceTitle: 'Inspeção de Rota Lógica Ponta a Ponta (Trace Route Óptico)',
    traceDesc: 'Selecione uma Caixa NAP para rastrear dinamicamente todo o enlace óptico, fibra ODF, emenda e cálculo exato de dBm',
    napLabel: 'Caixa NAP:',
    viewOnMap: 'Ver no Mapa',
    topoTitle: 'Topologia Fotônica Lógica e Física:',
    activeBox: 'Caixa Ativa:',
    pathFromOlt: 'Trajeto desde OLT:',
    oltActive: '1. OLT Ativa',
    portLabel: 'Porta:',
    odfCentral: '2. ODF Central',
    passive: 'Passivo',
    tray1: 'Bandeja #1',
    strandLabel: 'Fibra:',
    odfConn: 'Conector ODF: -0.35 dB SC/APC',
    mufaTorpedo: '3. Caixa de Emenda',
    trunk48: 'Tronco 48FO',
    subscribers: 'Assinantes',
    saturation: 'Saturação:',
    rxDown: 'Rx Descida:',
    marginLabel: 'Margem:',
    ontClient: '5. ONT Cliente',
    downLabel: 'Descida (1490 nm):',
    upLabel: 'Subida (1310 nm):',
    odnTopo: 'Topologia ODN:',
    odnCascade: 'Divisão em Cascata 1:8 × 1:16 = 1:128 Máx. por Porta PON',
    odnSfp: 'Transceptores SFP GPON Classe C+ (Orçamento ODN: 17 a 32 dB)',
    optOk: 'Enlace Óptico Ótimo (Margem ≥ 5.0 dB)',
    optWarn: 'Alerta de Margem (3.0 a 4.9 dB)',
    optCrit: 'Enlace Crítico (< 3.0 dB)',
    diffTitle: 'Diferenciação de Camada Ativa (OLT) vs Passiva (ODF)',
    diffDesc: 'A OLT (Optical Line Terminal) é o equipamento ativo de comutação eletrônica que emite luz laser modulada por transceptores SFP GPON Classe C+ (+4.50 a +5.00 dBm). Cada porta PON alimenta uma rede óptica passiva via divisão hierárquica 1:128 (1:8 tronco + 1:16 na NAP). O ODF organiza e fusiona fisicamente essas fibras para a planta externa.',
    chassis: 'Chassi OLT',
    gponCard: 'Placa GPON (Slot 1)',
    gponCardVal: 'GPFD 16 Portas SFP GPON',
    splitLimit: 'Limite Físico de Divisão',
    splitLimitVal: '1:128 Máx (1:8 × 1:16)',
    totalOnts: 'Assinantes ONT Totais',
    ponTitle: 'Portas GPON SFP (Placa Slot 1) - Capacidade 128 ONTs/PON',
    ponHint: 'Selecione uma porta PON para ver sua carga',
    logicalDetail: 'Detalhe Lógico de',
    statusLabel: 'Estado:',
    txPowerLabel: 'Potência Tx:',
    utilization: 'Utilização',
    napsAssoc: 'Caixas NAP associadas a esta porta PON',
    noNapsPon: 'Não há caixas NAP atribuídas a esta porta PON (Porta disponível para expansão).',
    odfInfo: 'O ODF Passivo distribui as 48 fibras ópticas para o tronco 48FO divididas em 4 bandejas de 12 fusões cada, identificadas pelo código de cores internacional TIA-598.',
    portsScApc: '12 Portas SC/APC',
    colStrand: 'Fibra',
    colColor: 'Cor TIA-598',
    colPort: 'Porta OLT',
    colState: 'Estado',
    colDest: 'Destino da Fibra Tronco',
    budgetFormulaTitle: 'Cálculo de Orçamento de Enlace Óptico (Valores de Projeto) - Classes ITU-T G.984.2:',
    budgetFormula: 'Atenuação Total = (Distância × Coef. Fibra [0.25 / 0.35 dB/km]) + (Fusões × 0.10 dB) + (4 Conectores × 0.35 dB) + Perda Splitters',
    distLabel: 'Distância do Trecho OLT - NAP',
    split1Label: 'Splitter Primário na Emenda:',
    split1Sub: 'Localizado na Caixa de Emenda Tronco',
    split2Label: 'Splitter Secundário na NAP:',
    split2Sub: 'Distribuição de portas por caixa NAP',
    noSplit1: 'Sem Splitter Primário (0 dB)',
    lossWord: 'Perda',
    resTx: 'Potência Tx (OLT):',
    resClass: 'Classe C+ GPON',
    resFiberLoss: 'Perda na Fibra',
    resUp: 'Subida:',
    resTotalAtt: 'Atenuação Total:',
    resRxOnt: 'Potência Rx (ONT):',
    verdictOk: 'Veredicto do Enlace: Ótimo (Margem ≥ 5.0 dB Conforme)',
    verdictWarn: 'Veredicto do Enlace: Aceitável / Alerta de Margem (3.0 a 4.9 dB)',
    verdictCrit: 'Veredicto do Enlace: Crítico / Requer Otimização (< 3.0 dB)',
    ontSens: 'Sensibilidade ONT: -30.00 dBm (Classe C+) | Margem Descida:',
    marginUpLabel: 'Margem Subida:',
    critMargin: 'Margem Crítica',
    acceptBtn: 'Entendi e Aceitar'
  }
} as const;


interface OltOdfLogicalModalProps {
  isOpen: boolean;
  onClose: () => void;
  odf?: OdfPanel | null;
  naps?: NapBox[];
  routes?: FiberRoute[];
  onSelectNapOnMap?: (nap: NapBox) => void;
  onOdfUpdated?: () => void;
}

export const OltOdfLogicalModal: React.FC<OltOdfLogicalModalProps> = ({
  isOpen,
  onClose,
  odf,
  naps = [],
  routes = [],
  onSelectNapOnMap,
  onOdfUpdated
}) => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const copy = OLT_COPY[language] || OLT_COPY.es;
  const [activeTab, setActiveTab] = useState<'trace' | 'olt' | 'odf' | 'budget'>('trace');
  const [dbOdf, setDbOdf] = useState<any | null>(null);
  const [updatingThreadId, setUpdatingThreadId] = useState<string | null>(null);
  const [reassigningPon, setReassigningPon] = useState<boolean>(false);
  const [updatingPonId, setUpdatingPonId] = useState<string | null>(null);
  const canEditOdf = user?.rol === 'Admin' || user?.rol === 'Soporte';

  const handleReassignNapPon = async (id_nap: string, id_puerto_pon: string) => {
    if (!canEditOdf || !id_puerto_pon) return;
    try {
      setReassigningPon(true);
      await api.patch(`/odf/naps/${id_nap}/pon`, { id_puerto_pon });
      await fetchRealOdf();
      onOdfUpdated?.();
    } catch (err) {
      console.error('Error reasignando NAP a PON:', err);
    } finally {
      setReassigningPon(false);
    }
  };

  const handleAdjustPonTx = async (id_puerto_pon: string, currentTx: number, delta: number) => {
    if (!canEditOdf || !id_puerto_pon) return;
    const nextTx = Number(Math.min(10, Math.max(0, currentTx + delta)).toFixed(2));
    try {
      setUpdatingPonId(id_puerto_pon);
      await api.patch(`/odf/pon/${id_puerto_pon}`, { potencia_tx_dbm: nextTx });
      await fetchRealOdf();
    } catch (err) {
      console.error('Error actualizando potencia PON:', err);
    } finally {
      setUpdatingPonId(null);
    }
  };

  const fetchRealOdf = async () => {
    try {
      const res = await api.get('/odf');
      if (res.data?.success && Array.isArray(res.data.data) && res.data.data.length > 0) {
        setDbOdf(res.data.data[0]);
      }
    } catch (err) {
      console.warn('No se pudo cargar ODF desde BD:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchRealOdf();
    }
  }, [isOpen]);

  const handleToggleThreadState = async (id_hilo: string, currentState: string) => {
    const nextState = currentState === 'Activo' ? 'Reserva' : currentState === 'Reserva' ? 'Muerto' : 'Activo';
    try {
      setUpdatingThreadId(id_hilo);
      await api.patch(`/odf/hilos/${id_hilo}`, { estado: nextState });
      await fetchRealOdf();
    } catch (err) {
      console.error('Error actualizando hilo ODF:', err);
    } finally {
      setUpdatingThreadId(null);
    }
  };
  const [selectedPonIndex, setSelectedPonIndex] = useState<number>(0);

  // Lista ordenada y deduplicada de 26 NAPs
  const sortedNaps = useMemo(() => {
    const seen = new Set<string>();
    return naps
      .filter((n) => {
        const key = (n.identificador || n.id_nap).toLowerCase().replace(/[^a-z0-9]/g, '');
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => a.identificador.localeCompare(b.identificador, undefined, { numeric: true }));
  }, [naps]);

  const [selectedNapId, setSelectedNapId] = useState<string>(() => sortedNaps[0]?.id_nap || '');

  // NAP actualmente seleccionada para Trazabilidad
  const targetNap = useMemo(() => {
    return sortedNaps.find((n) => n.id_nap === selectedNapId) || sortedNaps[0];
  }, [sortedNaps, selectedNapId]);

  // Índice de la NAP seleccionada en el arreglo ordenado (0 a 25)
  const targetNapIndex = useMemo(() => {
    const idx = sortedNaps.findIndex((n) => n.id_nap === targetNap?.id_nap);
    return idx >= 0 ? idx : 0;
  }, [sortedNaps, targetNap]);

  // Coordenadas fijas de la Cabecera ODF Central (San José del Rincón)
  const odfCoords = useMemo(() => {
    if (odf?.coordenadas_gps && typeof odf.coordenadas_gps.lat === 'number') {
      return odf.coordenadas_gps;
    }
    return { lat: 19.6450, lng: -99.8200 };
  }, [odf]);

  const totalActiveOntsGlobal = useMemo(() => {
    return sortedNaps.reduce((acc, n) => acc + (n.metricas?.ocupados || 0), 0);
  }, [sortedNaps]);

  // Mapeo Lógico Jerárquico de Puertos PON conectado a /api/v1/odf y nap.puerto_pon / id_puerto_pon
  const ponPortsData = useMemo(() => {
    const dbPons: any[] = Array.isArray(dbOdf?.puertos_pon) ? dbOdf.puertos_pon : [];
    const authoritativeNapToPon = new Map<string, number>();
    dbPons.forEach((p: any) => {
      if (Array.isArray(p.cajas_nap)) {
        p.cajas_nap.forEach((cn: any) => {
          if (cn?.id_nap) authoritativeNapToPon.set(cn.id_nap, p.numero_puerto);
        });
      }
    });

    const odfColors: Record<number, { name: string; bg: string }> = {
      1: { name: 'Azul', bg: 'bg-blue-600' },
      2: { name: 'Naranja', bg: 'bg-orange-500' },
      3: { name: 'Verde', bg: 'bg-green-600' },
      4: { name: 'Café', bg: 'bg-amber-900' }
    };

    const mufasMap: Record<number, { name: string; kmMufa: number }> = {
      1: { name: 'Mufa Torpedo 01 (SJR Sur)', kmMufa: 1.85 },
      2: { name: 'Mufa Torpedo 02 (SJR Centro)', kmMufa: 2.40 },
      3: { name: 'Mufa Torpedo 03 (La Presa)', kmMufa: 3.10 },
      4: { name: 'Mufa Torpedo 04 (San Francisco)', kmMufa: 3.85 }
    };

    return Array.from({ length: 16 }, (_, idx) => {
      const portNum = idx + 1;
      const dbPon = dbPons.find((p) => p.numero_puerto === portNum);

      // Agrupar NAPs priorizando la relación autoritativa de dbOdf (evita duplicados tras reasignar)
      const assignedNaps = sortedNaps.filter((n) => {
        const authPortNum = authoritativeNapToPon.get(n.id_nap);
        if (authPortNum !== undefined) {
          return authPortNum === portNum;
        }
        if (dbPon && n.id_puerto_pon === dbPon.id_puerto_pon) return true;
        if (n.puerto_pon?.numero_puerto === portNum) return true;
        return false;
      });

      const totalActiveOnts = assignedNaps.reduce((acc, n) => acc + (n.metricas?.ocupados || 0), 0);
      const maxPonCapacity = dbPon?.capacidad_maxima || 128;
      const txPower = typeof dbPon?.potencia_tx_dbm === 'number' ? dbPon.potencia_tx_dbm : 4.5 + (portNum - 1) * 0.15;
      const odfColor = odfColors[portNum] || { name: 'Gris', bg: 'bg-slate-500' };
      const mufa = mufasMap[portNum] || { name: `Mufa Torpedo 0${portNum}`, kmMufa: 2.0 };

      return {
        id_puerto_pon: dbPon?.id_puerto_pon || null,
        portNum,
        name: `PON 1/${dbPon?.numero_slot || 1}/${portNum}`,
        slot: dbPon?.numero_slot || 1,
        txPower,
        status: assignedNaps.length > 0 || dbPon ? 'En Servicio' : 'Disponible',
        maxPonCapacity,
        activeOnts: totalActiveOnts,
        assignedNaps,
        utilizationPct: Math.round((totalActiveOnts / maxPonCapacity) * 100),
        odfHiloNumber: portNum,
        odfColorName: odfColor.name,
        odfColorBg: odfColor.bg,
        mufaName: mufa.name,
        kmMufa: mufa.kmMufa
      };
    });
  }, [sortedNaps, dbOdf]);

    const activePon = ponPortsData[selectedPonIndex] || ponPortsData[0];

  // Identificar el puerto PON al que pertenece la NAP seleccionada
  const assignedPonForTargetNap = useMemo(() => {
    if (targetNap) {
      const match = ponPortsData.find((p) =>
        p.assignedNaps.some((an) => an.id_nap === targetNap.id_nap) ||
        (targetNap.puerto_pon?.numero_puerto && p.portNum === targetNap.puerto_pon.numero_puerto)
      );
      if (match) return match;
    }
    return ponPortsData[0];
  }, [targetNap, ponPortsData]);

  // Distancia GPS real entre el ODF central y la NAP seleccionada (con factor de curvatura de calle 1.25x)
  const realDistanceKm = useMemo(() => {
    if (!targetNap?.coordenadas_gps || typeof targetNap.coordenadas_gps.lat !== 'number') {
      return 2.85;
    }
    const directMeters = calculateGpsDistanceMeters(
      odfCoords.lat,
      odfCoords.lng,
      targetNap.coordenadas_gps.lat,
      targetNap.coordenadas_gps.lng
    );
    // Ruta en calle real (estimada a 1.25x la línea recta geodésica, mínimo 1.8 km)
    const routeKm = Math.max(1.8, (directMeters * 1.25) / 1000);
    return Number(routeKm.toFixed(2));
  }, [targetNap, odfCoords]);

  // Matriz de 48 Hilos de Fibra en 4 Bandejas ODF con código estándar de colores TIA-598
  const odfTrays = useMemo(() => {
    const tia598Colors = [
      { name: 'Azul', bg: 'bg-blue-600' },
      { name: 'Naranja', bg: 'bg-orange-500' },
      { name: 'Verde', bg: 'bg-green-600' },
      { name: 'Café', bg: 'bg-amber-900' },
      { name: 'Gris', bg: 'bg-slate-500' },
      { name: 'Blanco', bg: 'bg-slate-200 border border-slate-400' },
      { name: 'Rojo', bg: 'bg-red-600' },
      { name: 'Negro', bg: 'bg-slate-900' },
      { name: 'Amarillo', bg: 'bg-yellow-500' },
      { name: 'Violeta', bg: 'bg-purple-600' },
      { name: 'Rosa', bg: 'bg-pink-500' },
      { name: 'Aqua', bg: 'bg-cyan-500' }
    ];

    return [1, 2, 3, 4].map((trayNum) => {
      const hilos = Array.from({ length: 12 }, (_, hIdx) => {
        const hiloGlobal = (trayNum - 1) * 12 + hIdx + 1;
        const color = tia598Colors[hIdx];
        let estado = 'Reserva Técnica';
        let destino = 'Tubo Secundario ODF';
        let ponAsociado = '-';

        if (hiloGlobal === 1) {
          estado = 'Activo / Fusión Primaria';
          destino = 'Troncal 48H -> Mufa Torpedo 01 (Splitter 1:8)';
          ponAsociado = 'PON 1/1/1';
        } else if (hiloGlobal === 2) {
          estado = 'Activo / Fusión Primaria';
          destino = 'Troncal 48H -> Mufa Torpedo 02 (Splitter 1:8)';
          ponAsociado = 'PON 1/1/2';
        } else if (hiloGlobal === 3) {
          estado = 'Activo / Fusión Primaria';
          destino = 'Troncal 48H -> Mufa Torpedo 03 (Splitter 1:8)';
          ponAsociado = 'PON 1/1/3';
        } else if (hiloGlobal === 4) {
          estado = 'Activo / Fusión Primaria';
          destino = 'Troncal 48H -> Mufa Torpedo 04 (Splitter 1:8)';
          ponAsociado = 'PON 1/1/4';
        } else if (hiloGlobal <= 12) {
          estado = 'Derivación Proyectada';
          destino = `Troncal 48H (Tubo ${trayNum})`;
        }

          const dbThread = Array.isArray(dbOdf?.hilos_fibra)
          ? dbOdf.hilos_fibra.find((h: any) => h.numero_hilo === hiloGlobal)
          : null;

        return {
          id_hilo: dbThread?.id_hilo || null,
          hiloGlobal,
          colorName: color.name,
          colorBg: color.bg,
          estado: dbThread?.estado || estado,
          destino,
          ponAsociado
        };
      });

      return {
        trayNum,
        name: `Bandeja ${trayNum} (Hilos ${(trayNum - 1) * 12 + 1} al ${trayNum * 12})`,
        hilos
      };
    });
  }, [dbOdf]);

  // CÁLCULO MATEMÁTICO BIDIRECCIONAL DE PRESUPUESTO ÓPTICO (ITU-T G.984.2 CLASE C+)
  const opticalBudgetForTargetNap = useMemo(() => {
    // 1. Pérdidas por Elementos Pasivos Fijos (Splitters PLC)
    const lossSplitter1 = 10.50; // Splitter 1:8 primario en Mufa
    const lossSplitter2 = 13.80; // Splitter 1:16 secundario en NAP
    const lossSplitters = Number((lossSplitter1 + lossSplitter2).toFixed(2)); // 24.30 dB

    // 2. Conectores: 4 pares acoplados SC/APC (Patchcord OLT, ODF front, NAP input, ONT drop) x 0.35 dB
    const numConectores = 4;
    const lossConectores = Number((numConectores * 0.35).toFixed(2)); // 1.40 dB

    // 3. Fusiones Térmicas de Arco: N empalmes x 0.10 dB (variable según mufas del tramo)
    const numFusiones = realDistanceKm > 5.0 ? 5 : realDistanceKm > 2.5 ? 4 : 3;
    const lossFusiones = Number((numFusiones * 0.10).toFixed(2)); // 0.30 a 0.50 dB (múltiplo exacto de 0.10 dB)

    // 4. Trayecto Bajada / Downstream (1490 nm, fibra G.652D @ 0.25 dB/km)
    const alphaFibraDown = 0.25;
    const lossFibraDown = Number((realDistanceKm * alphaFibraDown).toFixed(2));
    const atenuacionTotalDown = Number(
      (lossSplitters + lossConectores + lossFusiones + lossFibraDown).toFixed(2)
    );
    const txDown = assignedPonForTargetNap.txPower; // OLT Tx (+4.50 a +4.95 dBm)
    const rxDown = Number((txDown - atenuacionTotalDown).toFixed(2));
    const sensibilidadOntClaseC = -30.00; // Sensibilidad ONT GPON Clase C+
    const margenDown = Number((rxDown - sensibilidadOntClaseC).toFixed(2));

    // 5. Trayecto Subida / Upstream (1310 nm, fibra G.652D @ 0.35 dB/km)
    const alphaFibraUp = 0.35;
    const lossFibraUp = Number((realDistanceKm * alphaFibraUp).toFixed(2));
    const atenuacionTotalUp = Number(
      (lossSplitters + lossConectores + lossFusiones + lossFibraUp).toFixed(2)
    );
    const txUp = 2.50; // Potencia Tx ONT típica (+0.5 a +5.0 dBm)
    const rxUp = Number((txUp - atenuacionTotalUp).toFixed(2));
    const sensibilidadOltClaseC = -32.00; // Sensibilidad OLT GPON Clase C+
    const margenUp = Number((rxUp - sensibilidadOltClaseC).toFixed(2));

    // 6. Peor caso para el veredicto del enlace (Worst-case)
    const peorAtenuacion = Math.max(atenuacionTotalDown, atenuacionTotalUp);
    const peorMargen = Math.min(margenDown, margenUp);

    // Semáforo de 3 niveles según ingeniería óptica:
    // Verde (Óptimo): margen >= 5.0 dB
    // Ámbar (Aceptable / Alerta de Margen): margen entre 3.0 y 4.99 dB
    // Rojo (Crítico): margen < 3.0 dB
    const estado: 'Optimo' | 'Aceptable' | 'Critico' =
      peorMargen >= 5.0 ? 'Optimo' : peorMargen >= 3.0 ? 'Aceptable' : 'Critico';

    return {
      txDown,
      txUp,
      lossSplitter1,
      lossSplitter2,
      lossSplitters,
      numConectores,
      lossConectores,
      numFusiones,
      lossFusiones,
      lossFibraDown,
      lossFibraUp,
      atenuacionTotalDown,
      atenuacionTotalUp,
      rxDown,
      rxUp,
      sensibilidadOntClaseC,
      sensibilidadOltClaseC,
      margenDown,
      margenUp,
      peorAtenuacion,
      peorMargen,
      estado
    };
  }, [assignedPonForTargetNap, realDistanceKm]);

  // Estados interactivos para la Pestaña 4 (Calculadora / Simulador de Presupuesto)
  const [simDistanceKm, setSimDistanceKm] = useState<number>(() => realDistanceKm || 2.8);
  const [simTxPower, setSimTxPower] = useState<number>(4.5);
  const [simSplit1, setSimSplit1] = useState<'1:2' | '1:4' | '1:8' | 'directo'>('1:8');
  const [simSplit2, setSimSplit2] = useState<'1:8' | '1:16' | '1:32'>('1:16');
  const [simFusions, setSimFusions] = useState<number>(4);

  // Sincronizar automáticamente la distancia del simulador con la NAP seleccionada
  useEffect(() => {
    if (realDistanceKm > 0) {
      setSimDistanceKm(realDistanceKm);
    }
  }, [realDistanceKm]);

  const splitLossTable: Record<string, number> = {
    '1:2': 3.70,
    '1:4': 7.20,
    '1:8': 10.50,
    '1:16': 13.80,
    '1:32': 17.10,
    'directo': 0.00
  };

  const calculatedSimBudget = useMemo(() => {
    const lSp1 = splitLossTable[simSplit1] ?? 10.50;
    const lSp2 = splitLossTable[simSplit2] ?? 13.80;
    const lSplitters = Number((lSp1 + lSp2).toFixed(2));
    const numCon = 4;
    const lCon = Number((numCon * 0.35).toFixed(2)); // 1.40 dB
    const lFus = Number((simFusions * 0.10).toFixed(2));

    // Bajada (1490 nm)
    const lFibraDown = Number((simDistanceKm * 0.25).toFixed(2));
    const atenuacionDown = Number((lSplitters + lCon + lFus + lFibraDown).toFixed(2));
    const rxDown = Number((simTxPower - atenuacionDown).toFixed(2));
    const margenDown = Number((rxDown - (-30.00)).toFixed(2));

    // Subida (1310 nm)
    const lFibraUp = Number((simDistanceKm * 0.35).toFixed(2));
    const atenuacionUp = Number((lSplitters + lCon + lFus + lFibraUp).toFixed(2));
    const rxUp = Number((2.50 - atenuacionUp).toFixed(2));
    const margenUp = Number((rxUp - (-32.00)).toFixed(2));

    const peorMargen = Math.min(margenDown, margenUp);
    const estado: 'Optimo' | 'Aceptable' | 'Critico' =
      peorMargen >= 5.0 ? 'Optimo' : peorMargen >= 3.0 ? 'Aceptable' : 'Critico';

    return {
      lSplitters,
      lCon,
      lFus,
      lFibraDown,
      lFibraUp,
      atenuacionDown,
      atenuacionUp,
      rxDown,
      rxUp,
      margenDown,
      margenUp,
      peorMargen,
      estado
    };
  }, [simDistanceKm, simTxPower, simSplit1, simSplit2, simFusions]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-5xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden my-auto text-slate-900 dark:text-white flex flex-col max-h-[92vh] transition-colors">
        
        {/* Cabecera del Modal con estilo uniforme del sistema */}
        <div className="bg-slate-100 dark:bg-slate-800 px-3.5 sm:px-6 py-3 sm:py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="p-2 bg-sky-500/20 text-sky-600 dark:text-sky-400 rounded-xl shrink-0">
              <Server className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
                  {odf?.nombre || copy.defaultTitle}
                </h2>
                <span className="text-[10px] sm:text-[11px] font-semibold bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 px-2 py-0.5 rounded-full border border-sky-200 dark:border-sky-800 shrink-0">
                  {copy.classBadge}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                {odf?.ubicacion_central || copy.defaultLoc}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer shrink-0 ml-2"
            title={copy.closeWin}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barra de Pestañas táctil y adaptativa para móviles */}
        <div className="bg-slate-50 dark:bg-slate-900/60 px-3 sm:px-6 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
          <button
            onClick={() => setActiveTab('trace')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'trace'
                ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 border border-slate-200 dark:border-slate-700 shadow-xs font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 font-medium'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.tab1}</span>
          </button>

          <button
            onClick={() => setActiveTab('olt')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'olt'
                ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 border border-slate-200 dark:border-slate-700 shadow-xs font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 font-medium'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.tab2}</span>
            <span className="text-[10px] bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 px-1.5 py-0.2 rounded-full font-mono">
              {copy.ports16}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('odf')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'odf'
                ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 border border-slate-200 dark:border-slate-700 shadow-xs font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 font-medium'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.tab3}</span>
            <span className="text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-1.5 py-0.2 rounded-full font-mono">
              {copy.strands48}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('budget')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'budget'
                ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 border border-slate-200 dark:border-slate-700 shadow-xs font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 font-medium'
            }`}
          >
            <Gauge className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.tab4}</span>
          </button>
        </div>

        {/* Cuerpo del Modal con Scroll Suave */}
        <div className="p-3 sm:p-6 overflow-y-auto flex-1 space-y-4 sm:space-y-5">

          {/* ========================================================== */}
          {/* PESTAÑA 1: TRAZABILIDAD LÓGICA EXTREMO A EXTREMO           */}
          {/* ========================================================== */}
          {activeTab === 'trace' && (
            <div className="space-y-4 sm:space-y-5 animate-fadeIn">
              {/* Barra de Selección de Caja bien distribuida y contenida sin desbordamiento */}
              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 min-w-0">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {copy.traceTitle}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {copy.traceDesc}
                    </div>
                  </div>

                  {/* Selector + Botón Centrar perfectamente acotados */}
                  <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0 min-w-0">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">{copy.napLabel}</span>
                    <select
                      value={selectedNapId}
                      onChange={(e) => setSelectedNapId(e.target.value)}
                      className="text-xs font-bold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white cursor-pointer focus:ring-1 focus:ring-sky-500 w-auto min-w-[180px] max-w-[220px] truncate"
                    >
                      {sortedNaps.map((n) => (
                        <option key={n.id_nap} value={n.id_nap}>
                          {n.identificador} ({n.zona})
                        </option>
                      ))}
                    </select>

                    {targetNap?.identificador && canEditOdf && assignedPonForTargetNap?.id_puerto_pon && (
                      <select
                        aria-label="Puerto PON asignado"
                        value={assignedPonForTargetNap.id_puerto_pon}
                        disabled={reassigningPon}
                        onChange={(e) => handleReassignNapPon(targetNap.id_nap, e.target.value)}
                        className="text-xs font-mono font-bold bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 rounded-lg px-2 py-1.5 text-indigo-800 dark:text-indigo-200 cursor-pointer disabled:opacity-50"
                        title="Reasignar Caja NAP a otro Puerto PON en PostgreSQL"
                      >
                        {ponPortsData.filter((p) => p.id_puerto_pon).map((p) => (
                          <option key={p.id_puerto_pon!} value={p.id_puerto_pon!}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    )}

                    {targetNap && onSelectNapOnMap && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectNapOnMap(targetNap);
                          onClose();
                        }}
                        className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 active:bg-sky-700 text-white font-semibold rounded-lg text-xs shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                        title={`Centrar ${targetNap.identificador} en el mapa interactivo`}
                      >
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>{copy.viewOnMap}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Diagrama de Trazabilidad Lógica: 100% DINÁMICO SEGÚN LA CAJA SELECCIONADA */}
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 sm:p-5 bg-slate-50/50 dark:bg-slate-800/30 space-y-3.5 sm:space-y-4">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <span>{copy.topoTitle}</span>
                  <span className="text-[11px] font-normal normal-case text-slate-500">
                    {copy.activeBox} <strong className="text-slate-900 dark:text-white">{targetNap?.identificador}</strong> &bull; {copy.pathFromOlt} <strong>{realDistanceKm} km</strong>
                  </span>
                </div>

                {/* Diagrama Lógico Visual de Nodos (SVG) */}
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-3 overflow-x-auto">
                  <svg viewBox="0 0 780 96" className="w-full min-w-[600px] h-20 select-none">
                    <defs>
                      <marker id="arrow-gpon" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M 0 1 L 10 5 L 0 9 z" fill="#0284c7" />
                      </marker>
                    </defs>
                    <line x1="120" y1="48" x2="165" y2="48" stroke="#0284c7" strokeWidth="2.5" markerEnd="url(#arrow-gpon)" />
                    <line x1="275" y1="48" x2="320" y2="48" stroke="#0284c7" strokeWidth="2.5" markerEnd="url(#arrow-gpon)" />
                    <line x1="430" y1="48" x2="475" y2="48" stroke="#d97706" strokeWidth="2.5" markerEnd="url(#arrow-gpon)" />
                    <line x1="585" y1="48" x2="630" y2="48" stroke="#10b981" strokeWidth="2.5" markerEnd="url(#arrow-gpon)" />

                    <rect x="10" y="20" width="110" height="56" rx="10" fill="#eef2ff" stroke="#4f46e5" strokeWidth="1.5" />
                    <text x="65" y="42" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#312e81">OLT MA5800</text>
                    <text x="65" y="59" textAnchor="middle" fontSize="10" fill="#4338ca">{assignedPonForTargetNap.name}</text>

                    <rect x="165" y="20" width="110" height="56" rx="10" fill="#f0f9ff" stroke="#0284c7" strokeWidth="1.5" />
                    <text x="220" y="42" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#0c4a6e">ODF Central</text>
                    <text x="220" y="59" textAnchor="middle" fontSize="10" fill="#0369a1">#{assignedPonForTargetNap.odfHiloNumber} ({assignedPonForTargetNap.odfColorName})</text>

                    <rect x="320" y="20" width="110" height="56" rx="10" fill="#fffbeb" stroke="#d97706" strokeWidth="1.5" />
                    <text x="375" y="42" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#78350f">Splitter 1:8</text>
                    <text x="375" y="59" textAnchor="middle" fontSize="10" fill="#b45309">-{opticalBudgetForTargetNap.lossSplitter1} dB</text>

                    <rect x="475" y="20" width="110" height="56" rx="10" fill="#ecfdf5" stroke="#10b981" strokeWidth="1.5" />
                    <text x="530" y="42" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#064e3b">{targetNap?.identificador || 'NAP'}</text>
                    <text x="530" y="59" textAnchor="middle" fontSize="10" fill="#047857">Split 1:16</text>

                    <rect x="630" y="20" width="135" height="56" rx="10" fill="#faf5ff" stroke="#9333ea" strokeWidth="1.5" />
                    <text x="697" y="42" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#581c87">{targetNap?.metricas?.ocupados ?? 0}/{targetNap?.total_puertos ?? 16} ONTs</text>
                    <text x="697" y="59" textAnchor="middle" fontSize="10" fill="#7e22ce">Rx: {opticalBudgetForTargetNap.rxDown} dBm</text>
                  </svg>
                </div>

                {/* Cadena de Bloques de Red */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3">
                  {/* Bloque 1: OLT Activa Dinámica */}
                  <div className="bg-white dark:bg-slate-800 p-3.5 rounded-lg border-l-4 border-indigo-600 border-t border-r border-b border-slate-200 dark:border-slate-700 shadow-xs text-xs space-y-1">
                    <div className="flex items-center justify-between text-indigo-700 dark:text-indigo-400 font-bold">
                      <span className="flex items-center gap-1.5">
                        <Cpu className="w-3.5 h-3.5" />
                        {copy.oltActive}
                      </span>
                      <span className="text-[10px] bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-1.5 py-0.2 rounded font-mono border border-indigo-200 dark:border-indigo-800">
                        NOC
                      </span>
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white pt-0.5">Huawei MA5800</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400">
                      {copy.portLabel} <strong className="text-indigo-600 dark:text-indigo-300">{assignedPonForTargetNap.name}</strong>
                    </div>
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono font-bold pt-1 border-t border-slate-100 dark:border-slate-700/60">
                      Tx: +{assignedPonForTargetNap.txPower.toFixed(2)} dBm
                    </div>
                  </div>

                  {/* Bloque 2: Repartidor Pasivo ODF Dinámico */}
                  <div className="bg-white dark:bg-slate-800 p-3.5 rounded-lg border-l-4 border-sky-600 border-t border-r border-b border-slate-200 dark:border-slate-700 shadow-xs text-xs space-y-1">
                    <div className="flex items-center justify-between text-sky-700 dark:text-sky-400 font-bold">
                      <span className="flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5" />
                        {copy.odfCentral}
                      </span>
                      <span className="text-[10px] bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 px-1.5 py-0.2 rounded font-mono border border-sky-200 dark:border-sky-800">
                        {copy.passive}
                      </span>
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white pt-0.5">{copy.tray1}</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400">
                      {copy.strandLabel} <strong className="text-sky-600 dark:text-sky-300">#{assignedPonForTargetNap.odfHiloNumber} ({assignedPonForTargetNap.odfColorName})</strong>
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono pt-1 border-t border-slate-100 dark:border-slate-700/60">
                      {copy.odfConn}
                    </div>
                  </div>

                  {/* Bloque 3: Mufa Torpedo de Empalme Dinámica */}
                  <div className="bg-white dark:bg-slate-800 p-3.5 rounded-lg border-l-4 border-amber-600 border-t border-r border-b border-slate-200 dark:border-slate-700 shadow-xs text-xs space-y-1">
                    <div className="flex items-center justify-between text-amber-700 dark:text-amber-400 font-bold">
                      <span className="flex items-center gap-1.5">
                        <GitBranch className="w-3.5 h-3.5" />
                        {copy.mufaTorpedo}
                      </span>
                      <span className="text-[10px] bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 px-1.5 py-0.2 rounded font-mono border border-amber-200 dark:border-amber-800">
                        1:8 Split
                      </span>
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white pt-0.5 truncate" title={assignedPonForTargetNap.mufaName}>
                      {assignedPonForTargetNap.mufaName.split('(')[0]}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400">
                      {copy.trunk48} (Km {assignedPonForTargetNap.kmMufa})
                    </div>
                    <div className="text-[10px] text-amber-600 dark:text-amber-400 font-mono font-bold pt-1 border-t border-slate-100 dark:border-slate-700/60">
                      Splitter 1:8: -{opticalBudgetForTargetNap.lossSplitter1} dB
                    </div>
                  </div>

                  {/* Bloque 4: Caja NAP Dinámica */}
                  <div className="bg-white dark:bg-slate-800 p-3.5 rounded-lg border-l-4 border-emerald-600 border-t border-r border-b border-slate-200 dark:border-slate-700 shadow-xs text-xs space-y-1">
                    <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 font-bold">
                      <span className="flex items-center gap-1.5">
                        <Box className="w-3.5 h-3.5" />
                        4. {targetNap?.identificador || 'Caja NAP'}
                      </span>
                      <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.2 rounded font-mono border border-emerald-200 dark:border-emerald-800">
                        1:16 Split
                      </span>
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white pt-0.5 truncate" title={targetNap?.direccion_texto || 'Poste CFE'}>
                      {targetNap?.direccion_texto || 'Poste CFE'}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400">
                      Fibra: {realDistanceKm} km (-{opticalBudgetForTargetNap.lossFibraDown} dB @ 1490nm)
                    </div>
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono font-bold pt-1 border-t border-slate-100 dark:border-slate-700/60">
                      Splitter 1:16: -{opticalBudgetForTargetNap.lossSplitter2} dB
                    </div>
                  </div>

                  {/* Bloque 5: Abonado ONT Calculado Matemáticamente */}
                  <div className="bg-white dark:bg-slate-800 p-3.5 rounded-lg border-l-4 border-purple-600 border-t border-r border-b border-slate-200 dark:border-slate-700 shadow-xs text-xs space-y-1 sm:col-span-2 lg:col-span-1">
                    <div className="flex items-center justify-between text-purple-700 dark:text-purple-400 font-bold">
                      <span className="flex items-center gap-1.5">
                        <Radio className="w-3.5 h-3.5" />
                        {copy.ontClient}
                      </span>
                      <span className="text-[10px] bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 px-1.5 py-0.2 rounded font-mono border border-purple-200 dark:border-purple-800">
                        Drop FTTx
                      </span>
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white pt-0.5">
                      {targetNap?.metricas?.ocupados ?? 0}/{targetNap?.total_puertos ?? 16} {copy.subscribers}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400">
                      {copy.saturation} <strong>{targetNap?.metricas?.porcentajeSaturacion ?? 0}%</strong>
                    </div>
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono font-bold pt-1 border-t border-slate-100 dark:border-slate-700/60">
                      {copy.rxDown} {opticalBudgetForTargetNap.rxDown} dBm ({copy.marginLabel} +{opticalBudgetForTargetNap.margenDown} dB)
                    </div>
                  </div>
                </div>

                {/* Resumen Matemático del Presupuesto Óptico Bidireccional */}
                <div className="bg-white dark:bg-slate-800 p-3 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs text-slate-700 dark:text-slate-300 shadow-xs">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                      <span className="font-bold text-sky-700 dark:text-sky-400">{copy.downLabel}</span> Rx = Tx (+{opticalBudgetForTargetNap.txDown.toFixed(2)}) − Splitters ({opticalBudgetForTargetNap.lossSplitters.toFixed(2)} dB) − 4x Conectores ({opticalBudgetForTargetNap.lossConectores.toFixed(2)} dB) − {opticalBudgetForTargetNap.numFusiones}x Fusiones ({opticalBudgetForTargetNap.lossFusiones.toFixed(2)} dB) − Fibra {realDistanceKm} km ({opticalBudgetForTargetNap.lossFibraDown.toFixed(2)} dB) = <strong className="text-slate-900 dark:text-white">{opticalBudgetForTargetNap.rxDown.toFixed(2)} dBm</strong> ({copy.marginLabel} +{opticalBudgetForTargetNap.margenDown.toFixed(2)} dB)
                    </div>
                    <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                      <span className="font-bold text-indigo-700 dark:text-indigo-400">{copy.upLabel}</span> Rx = Tx ONT (+{opticalBudgetForTargetNap.txUp.toFixed(2)}) − Atenuación ({opticalBudgetForTargetNap.atenuacionTotalUp.toFixed(2)} dB @ 0.35 dB/km) = <strong className="text-slate-900 dark:text-white">{opticalBudgetForTargetNap.rxUp.toFixed(2)} dBm</strong> (Margen OLT: +{opticalBudgetForTargetNap.margenUp.toFixed(2)} dB)
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 text-[11px]">
                      {copy.odnTopo} <strong>{copy.odnCascade}</strong> &bull; {copy.odnSfp}
                    </div>
                  </div>

                  <div
                    className={`px-3 py-2 rounded-xl border flex items-center gap-2 font-bold text-xs shrink-0 ${
                      opticalBudgetForTargetNap.estado === 'Optimo'
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                        : opticalBudgetForTargetNap.estado === 'Aceptable'
                        ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                        : 'bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800 text-red-800 dark:text-red-300'
                    }`}
                  >
                    {opticalBudgetForTargetNap.estado === 'Optimo' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    )}
                    <span>
                      {opticalBudgetForTargetNap.estado === 'Optimo'
                        ? copy.optOk
                        : opticalBudgetForTargetNap.estado === 'Aceptable'
                        ? copy.optWarn
                        : copy.optCrit}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* PESTAÑA 2: CHASIS OLT ACTIVA & MATRIZ DE PUERTOS PON      */}
          {/* ========================================================== */}
          {activeTab === 'olt' && (
            <div className="space-y-4 sm:space-y-5 animate-fadeIn">
              {/* Tarjeta Informativa de Distinción OLT vs ODF */}
              <div className="bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/70 rounded-xl p-3 sm:p-3.5 flex items-start gap-2.5 sm:gap-3 text-xs">
                <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-sky-950 dark:text-sky-200">
                    {copy.diffTitle}
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-[11px] sm:text-xs">
                    {copy.diffDesc}
                  </p>
                </div>
              </div>

              {/* Ficha Técnica de Hardware OLT */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="bg-white dark:bg-slate-800 p-3 rounded-lg border border-slate-200 dark:border-slate-700 shadow-xs">
                  <span className="text-slate-500 dark:text-slate-400 text-[11px] block">{copy.chassis}</span>
                  <span className="font-bold text-slate-900 dark:text-white">Huawei SmartAX MA5800</span>
                </div>
                <div className="bg-white dark:bg-slate-800 p-3 rounded-lg border border-slate-200 dark:border-slate-700 shadow-xs">
                  <span className="text-slate-500 dark:text-slate-400 text-[11px] block">{copy.gponCard}</span>
                  <span className="font-bold text-slate-900 dark:text-white">{copy.gponCardVal}</span>
                </div>
                <div className="bg-white dark:bg-slate-800 p-3 rounded-lg border border-slate-200 dark:border-slate-700 shadow-xs">
                  <span className="text-slate-500 dark:text-slate-400 text-[11px] block">{copy.splitLimit}</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{copy.splitLimitVal}</span>
                </div>
                <div className="bg-white dark:bg-slate-800 p-3 rounded-lg border border-slate-200 dark:border-slate-700 shadow-xs">
                  <span className="text-slate-500 dark:text-slate-400 text-[11px] block">{copy.totalOnts}</span>
                  <span className="font-bold text-sky-600 dark:text-sky-400">
                    {totalActiveOntsGlobal} ONTs ({sortedNaps.length} NAPs)
                  </span>
                </div>
              </div>

              {/* Matriz Visual de los {copy.ports16} PON de la OLT con denominador 128 */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Radio className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                    <span>{copy.ponTitle}</span>
                  </h3>
                  <span className="text-[11px] text-slate-500 hidden sm:inline">{copy.ponHint}</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2">
                  {ponPortsData.map((pon, idx) => {
                    const isSelected = idx === selectedPonIndex;
                    return (
                      <button
                        key={pon.name}
                        onClick={() => setSelectedPonIndex(idx)}
                        className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer relative overflow-hidden ${
                          isSelected
                            ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 ring-2 ring-sky-500 shadow-xs'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-mono text-xs font-black text-slate-900 dark:text-white">
                            {pon.name}
                          </span>
                          <span
                            className={`w-2 h-2 rounded-full ${
                              pon.status === 'En Servicio' ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 flex justify-between">
                          <span>Tx: {pon.txPower.toFixed(2)} dBm</span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-1">
                          <div className="flex-1 bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-sky-500 h-full rounded-full"
                              style={{ width: `${Math.min(100, pon.utilizationPct)}%` }}
                            />
                          </div>
                          <span className="text-[9px] font-mono font-bold text-slate-600 dark:text-slate-300">
                            {pon.activeOnts}/128
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Detalle del Puerto PON Seleccionado */}
              <div className="bg-white dark:bg-slate-800 p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-700/60 pb-3">
                  <div>
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {copy.logicalDetail} {activePon.name}
                    </span>
                    <span className="text-xs text-slate-500 ml-2">
                      {copy.statusLabel} <strong className="text-emerald-600 dark:text-emerald-400">{activePon.status}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs flex-wrap">
                    <span className="bg-slate-100 dark:bg-slate-700 px-2.5 py-1 rounded-md font-mono text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <span>{copy.txPowerLabel} +{activePon.txPower.toFixed(2)} dBm</span>
                      {canEditOdf && activePon.id_puerto_pon && (
                        <>
                          <button
                            type="button"
                            disabled={updatingPonId === activePon.id_puerto_pon}
                            onClick={() => handleAdjustPonTx(activePon.id_puerto_pon!, activePon.txPower, -0.5)}
                            className="px-1.5 py-0.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded hover:bg-slate-200 dark:hover:bg-slate-600 cursor-pointer disabled:opacity-50"
                            title="Reducir Tx 0.5 dBm"
                          >
                            -0.5
                          </button>
                          <button
                            type="button"
                            disabled={updatingPonId === activePon.id_puerto_pon}
                            onClick={() => handleAdjustPonTx(activePon.id_puerto_pon!, activePon.txPower, 0.5)}
                            className="px-1.5 py-0.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded hover:bg-slate-200 dark:hover:bg-slate-600 cursor-pointer disabled:opacity-50"
                            title="Aumentar Tx 0.5 dBm"
                          >
                            +0.5
                          </button>
                        </>
                      )}
                    </span>
                    <span className="bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 px-2.5 py-1 rounded-md font-semibold">
                      {activePon.activeOnts}/128 ONTs ({activePon.utilizationPct}% {copy.utilization})
                    </span>
                  </div>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-400">
                  <span className="font-semibold text-slate-900 dark:text-white">{copy.napsAssoc} ({activePon.assignedNaps.length} NAPs):</span>
                  {activePon.assignedNaps.length === 0 ? (
                    <p className="mt-1 text-slate-400 italic">{copy.noNapsPon}</p>
                  ) : (
                    <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {activePon.assignedNaps.map((n) => (
                        <div
                          key={n.id_nap}
                          className="bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-between"
                        >
                          <div>
                            <span className="font-bold text-slate-900 dark:text-white block">{n.identificador}</span>
                            <span className="text-[11px] text-slate-500">{n.zona}</span>
                          </div>
                          <span className="font-mono font-bold text-xs bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                            {n.metricas?.ocupados || 0}/16
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* PESTAÑA 3: DISTRIBUIDOR PASIVO ODF (48 HILOS TIA-598)      */}
          {/* ========================================================== */}
          {activeTab === 'odf' && (
            <div className="space-y-4 sm:space-y-5 animate-fadeIn">
              <div className="bg-slate-50 dark:bg-slate-800/50 p-3 sm:p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs flex items-start gap-2.5">
                <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[11px] sm:text-xs">
                  {copy.odfInfo}
                </p>
              </div>

              <div className="space-y-3.5 sm:space-y-4">
                {odfTrays.map((tray) => (
                  <div key={tray.trayNum} className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-xs">
                    <div className="bg-slate-100 dark:bg-slate-800 px-3.5 sm:px-4 py-2 sm:py-2.5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                        <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                        {tray.name}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {copy.portsScApc}
                      </span>
                    </div>

                    {/* Tabla con ancho mínimo garantizado y badges whitespace-nowrap sin roturas */}
                    <div className="overflow-x-auto scrollbar-thin">
                      <table className="w-full text-left text-xs min-w-[620px]">
                        <thead className="bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 text-[11px] uppercase border-b border-slate-200 dark:border-slate-800">
                          <tr>
                            <th className="py-2.5 px-3 font-semibold w-16 text-center">{copy.colStrand}</th>
                            <th className="py-2.5 px-3 font-semibold w-32">{copy.colColor}</th>
                            <th className="py-2.5 px-3 font-semibold w-28">{copy.colPort}</th>
                            <th className="py-2.5 px-3 font-semibold w-48 whitespace-nowrap">{copy.colState}</th>
                            <th className="py-2.5 px-3 font-semibold min-w-[200px]">{copy.colDest}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                          {tray.hilos.map((hilo) => (
                            <tr key={hilo.hiloGlobal} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                              <td className="py-2.5 px-3 font-mono font-bold text-slate-900 dark:text-white text-center">
                                #{hilo.hiloGlobal}
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <span className="inline-flex items-center gap-1.5 font-medium">
                                  <span className={`w-3 h-3 rounded-full shrink-0 ${hilo.colorBg}`} />
                                  <span className="text-slate-700 dark:text-slate-300">{hilo.colorName}</span>
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-mono font-bold text-sky-600 dark:text-sky-400 whitespace-nowrap">
                                {hilo.ponAsociado}
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                {hilo.id_hilo && (user?.rol === 'Admin' || user?.rol === 'Soporte') ? (
                                  <button
                                    type="button"
                                    disabled={updatingThreadId === hilo.id_hilo}
                                    onClick={() => handleToggleThreadState(hilo.id_hilo, hilo.estado)}
                                    title="Clic para cambiar estado del hilo en PostgreSQL"
                                    className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap cursor-pointer transition-all hover:opacity-80 disabled:opacity-50 ${
                                      hilo.estado.includes('Activo')
                                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                                        : hilo.estado === 'Muerto'
                                        ? 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-300 dark:border-slate-700'
                                    }`}
                                  >
                                    {updatingThreadId === hilo.id_hilo ? '...' : hilo.estado}
                                  </button>
                                ) : (
                                  <span
                                    className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap ${
                                      hilo.estado.includes('Activo')
                                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                    }`}
                                  >
                                    {hilo.estado}
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 text-[11px]">
                                {hilo.destino}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* PESTAÑA 4: CALCULADORA DE PRESUPUESTO ÓPTICO              */}
          {/* ========================================================== */}
          {activeTab === 'budget' && (
            <div className="space-y-4 sm:space-y-5 animate-fadeIn">
              {/* Fórmula Teórica con soporte perfecto para modo claro y oscuro */}
              <div className="bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                <div className="font-semibold text-sky-700 dark:text-sky-400 flex items-center gap-2">
                  <Activity className="w-4 h-4 shrink-0" />
                  <span>{copy.budgetFormulaTitle}</span>
                </div>
                <div className="font-mono bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-center overflow-x-auto text-[11px] sm:text-xs">
                  {copy.budgetFormula}
                </div>
              </div>

              {/* Controles de Simulación */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                <div className="bg-white dark:bg-slate-800 p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-2.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    {copy.distLabel} ({simDistanceKm} km):
                  </label>
                  <input
                    type="range"
                    min="0.5"
                    max="15.0"
                    step="0.1"
                    value={simDistanceKm}
                    onChange={(e) => setSimDistanceKm(parseFloat(e.target.value))}
                    className="w-full accent-sky-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-500 font-mono">
                    <span>0.5 km</span>
                    <span>{simDistanceKm} km</span>
                    <span>15 km</span>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-800 p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-2.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    {copy.split1Label}
                  </label>
                  <select
                    value={simSplit1}
                    onChange={(e: any) => setSimSplit1(e.target.value)}
                    className="w-full text-xs font-bold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-2 text-slate-900 dark:text-white"
                  >
                    <option value="1:2">Splitter 1:2 ({copy.lossWord} 3.70 dB)</option>
                    <option value="1:4">Splitter 1:4 ({copy.lossWord} 7.20 dB)</option>
                    <option value="1:8">Splitter 1:8 ({copy.lossWord} 10.50 dB)</option>
                    <option value="directo">{copy.noSplit1}</option>
                  </select>
                  <span className="text-[11px] text-slate-500 block">{copy.split1Sub}</span>
                </div>

                <div className="bg-white dark:bg-slate-800 p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-2.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    {copy.split2Label}
                  </label>
                  <select
                    value={simSplit2}
                    onChange={(e: any) => setSimSplit2(e.target.value)}
                    className="w-full text-xs font-bold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-2 text-slate-900 dark:text-white"
                  >
                    <option value="1:8">Splitter 1:8 ({copy.lossWord} 10.50 dB)</option>
                    <option value="1:16">Splitter 1:16 ({copy.lossWord} 13.80 dB)</option>
                    <option value="1:32">Splitter 1:32 ({copy.lossWord} 17.10 dB)</option>
                  </select>
                  <span className="text-[11px] text-slate-500 block">{copy.split2Sub}</span>
                </div>
              </div>

              {/* Resultados de Atenuación y Potencia Rx con exactitud matemática */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
                  <span className="text-slate-500 text-[11px] block">{copy.resTx}</span>
                  <span className="text-base font-black text-slate-900 dark:text-white">
                    +{simTxPower.toFixed(2)} dBm
                  </span>
                  <span className="text-[10px] text-slate-400 block font-mono">{copy.resClass}</span>
                </div>

                <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
                  <span className="text-slate-500 text-[11px] block">{copy.resFiberLoss} ({simDistanceKm} km):</span>
                  <span className="text-base font-black text-slate-900 dark:text-white">
                    {calculatedSimBudget.lFibraDown} dB
                  </span>
                  <span className="text-[10px] text-slate-400 block font-mono">1490nm ({copy.resUp} {calculatedSimBudget.lFibraUp} dB)</span>
                </div>

                <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
                  <span className="text-slate-500 text-[11px] block">{copy.resTotalAtt}</span>
                  <span className="text-base font-black text-rose-600 dark:text-rose-400">
                    {calculatedSimBudget.atenuacionDown} dB
                  </span>
                  <span className="text-[10px] text-slate-400 block font-mono">{copy.resUp} {calculatedSimBudget.atenuacionUp} dB</span>
                </div>

                <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
                  <span className="text-slate-500 text-[11px] block">{copy.resRxOnt}</span>
                  <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                    {calculatedSimBudget.rxDown} dBm
                  </span>
                  <span className="text-[10px] text-slate-400 block font-mono">Rx OLT: {calculatedSimBudget.rxUp} dBm</span>
                </div>
              </div>

              {/* Veredicto de Enlace y Margen de Operación */}
              <div
                className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs font-medium ${
                  calculatedSimBudget.estado === 'Optimo'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : calculatedSimBudget.estado === 'Aceptable'
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                    : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  {calculatedSimBudget.estado === 'Optimo' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  )}
                  <div>
                    <span className="font-bold">
                      {calculatedSimBudget.estado === 'Optimo'
                        ? copy.verdictOk
                        : calculatedSimBudget.estado === 'Aceptable'
                        ? copy.verdictWarn
                        : copy.verdictCrit}
                    </span>
                    <span className="block text-[11px] opacity-80">
                      {copy.ontSens} +{calculatedSimBudget.margenDown} dB | {copy.marginUpLabel} +{calculatedSimBudget.margenUp} dB
                    </span>
                  </div>
                </div>

                <span className="self-start sm:self-auto px-2.5 py-1 bg-white dark:bg-slate-800 rounded-lg font-mono font-bold text-xs shadow-xs border border-slate-200 dark:border-slate-700">
                  +{calculatedSimBudget.peorMargen} dB {copy.critMargin}
                </span>
              </div>
            </div>
          )}

        </div>

        {/* Pie del Modal con estilo idéntico a los otros modales */}
        <div className="bg-slate-50 dark:bg-slate-950 px-3.5 sm:px-6 py-2.5 sm:py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer text-center"
          >
            {copy.acceptBtn}
          </button>
        </div>

      </div>
    </div>
  );
};
