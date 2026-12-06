import React, { useState } from 'react';
import { NapBox, NapPort, UserRole, Client } from '../types';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../api/client';
import { putCachedNapImmediate, broadcastRealtimeEvent } from '../services/realtimeSync';
import {
  Server,
  User,
  Radio,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  PlusCircle,
  Trash2,
  Wrench,
  ShieldAlert,
  Info,
  Edit3,
  X,
  ArrowUp,
  Navigation,
  Clock,
  RotateCcw
} from 'lucide-react';
import { EditClientModal } from './EditClientModal';

interface NapPortMatrixProps {
  nap: NapBox;
  initialPortIndex?: number | null;
  onPortSelectToAssign: (port: NapPort) => void;
  onRefreshNap: () => void;
  onScrollToMap?: () => void;
  onRequestRoute?: (nap: NapBox) => void;
  onDeleteNapRequest?: (nap: NapBox) => void;
}

export const NapPortMatrix: React.FC<NapPortMatrixProps> = ({
  nap,
  initialPortIndex,
  onPortSelectToAssign,
  onRefreshNap,
  onScrollToMap,
  onRequestRoute,
  onDeleteNapRequest
}) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [selectedPort, setSelectedPort] = useState<NapPort | null>(null);
  const [portToRelease, setPortToRelease] = useState<NapPort | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isEditClientModalOpen, setIsEditClientModalOpen] = useState<boolean>(false);
  const [rbacError, setRbacError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [showAuditModal, setShowAuditModal] = useState<boolean>(false);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = useState<boolean>(false);
  const [logsError, setLogsError] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialPortIndex && Array.isArray(nap.puertos)) {
      const targetPort = nap.puertos.find((p) => p.indice_puerto === initialPortIndex);
      if (targetPort) {
        setSelectedPort(targetPort);
      }
    }
  }, [initialPortIndex, nap.id_nap]);

  const handleOpenAuditLogs = async () => {
    setShowAuditModal(true);
    setLoadingLogs(true);
    setLogsError(null);
    try {
      const res = await api.get(`/naps/${nap.id_nap}/logs`);
      if (res.data?.success && Array.isArray(res.data.data)) {
        setAuditLogs(res.data.data);
      } else {
        setAuditLogs([]);
      }
    } catch (err: any) {
      setAuditLogs([]);
      setLogsError(err?.response?.data?.message || 'No se pudo consultar la bitácora en el servidor.');
    } finally {
      setLoadingLogs(false);
    }
  };

  const ports = nap.puertos || [];

  // Iniciar flujo de liberación con modal visual estilizado (sin window.confirm)
  const handleReleaseClick = (port: NapPort) => {
    setRbacError(null);
    setPortToRelease(port);
  };

  // Confirmar y ejecutar la liberación del puerto en backend y UI (sin falsos positivos)
  const handleConfirmReleasePort = async () => {
    if (!portToRelease) return;

    try {
      setIsProcessing(true);
      setRbacError(null);

      await api.delete(`/puertos/${portToRelease.id_puerto}/liberar`);

      portToRelease.estado = 'Libre';
      portToRelease.cliente = null;
      if (nap.metricas) {
        nap.metricas.ocupados = Math.max(0, nap.metricas.ocupados - 1);
        nap.metricas.libres = Math.min(nap.total_puertos, nap.metricas.libres + 1);
        nap.metricas.porcentajeSaturacion = Math.round((nap.metricas.ocupados / nap.total_puertos) * 100);
        if (nap.metricas.porcentajeSaturacion >= 100) nap.metricas.estadoSaturacion = 'saturada';
        else if (nap.metricas.porcentajeSaturacion >= 80) nap.metricas.estadoSaturacion = 'alerta';
        else nap.metricas.estadoSaturacion = 'disponible';
      }

      await putCachedNapImmediate(nap);
      broadcastRealtimeEvent({ type: 'CLIENT_RELEASED', id_puerto: portToRelease.id_puerto, id_nap: nap.id_nap });

      setActionSuccess(`Puerto #${portToRelease.indice_puerto} liberado exitosamente.`);
      setPortToRelease(null);
      setSelectedPort(null);
      onRefreshNap();
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        'No se pudo liberar el puerto en el servidor. Verifica tus permisos o conexión.';
      setRbacError(msg);
      setPortToRelease(null);
    } finally {
      setIsProcessing(false);
    }
  };

  // Cambiar estado a Dañado / Libre / Reservado / En Mantenimiento (Admin / Soporte / Técnico)
  const handleChangeStatus = async (port: NapPort, nuevoEstado: string) => {
    try {
      setIsProcessing(true);
      setRbacError(null);
      await api.patch(`/puertos/${port.id_puerto}/estado`, { estado: nuevoEstado });
      setActionSuccess(
        nuevoEstado === 'Reservado'
          ? `Puerto #${port.indice_puerto} apartado exitosamente para orden de instalación programada.`
          : `Estado del puerto #${port.indice_puerto} cambiado a '${nuevoEstado}'.`
      );
      setSelectedPort(null);
      onRefreshNap();
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        'No se pudo actualizar el estado del puerto en el servidor.';
      setRbacError(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteClick = () => {
    if (user?.rol === 'Tecnico') {
      setRbacError(t('matrix.rbacDeleteError'));
      return;
    }
    if (onDeleteNapRequest) {
      onDeleteNapRequest(nap);
    }
  };

  const getPortBadgeStyle = (estado: string) => {
    switch (estado) {
      case 'Libre':
        return {
          bg: 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/40 text-emerald-700 dark:text-emerald-300',
          led: 'bg-emerald-500 shadow-emerald-500/50 shadow-sm',
          label: t('ports.free')
        };
      case 'Ocupado':
        return {
          bg: 'bg-sky-500/10 hover:bg-sky-500/20 border-sky-500/40 text-sky-700 dark:text-sky-300',
          led: 'bg-sky-500 shadow-sky-500/50 shadow-sm',
          label: t('ports.occupied')
        };
      case 'Dañado':
        return {
          bg: 'bg-red-500/10 hover:bg-red-500/20 border-red-500/40 text-red-700 dark:text-red-400',
          led: 'bg-red-500 shadow-red-500/50 shadow-sm',
          label: t('ports.damaged')
        };
      case 'Reservado':
        return {
          bg: 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/50 text-amber-800 dark:text-amber-300',
          led: 'bg-amber-500 shadow-amber-500/60 shadow-sm animate-pulse',
          label: t('ports.reserved')
        };
      default:
        return {
          bg: 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-700/30 dark:hover:bg-slate-700/50 border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-400',
          led: 'bg-slate-400 dark:bg-slate-500',
          label: estado
        };
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm dark:shadow-xl transition-colors">
      {/* Cabecera del Chasis de la NAP */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-3 mb-4 space-y-2.5">
        {/* Fila 1: Título de la NAP, Zona y Badge de Saturación */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Server className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0" />
              <h3 className="font-bold text-base text-slate-900 dark:text-white truncate">
                {nap.identificador}
              </h3>
              <span className="text-[11px] text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 font-medium shrink-0">
                {nap.zona}
              </span>
            </div>
            {nap.direccion_texto && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2" title={nap.direccion_texto}>
                {nap.direccion_texto}
              </p>
            )}
          </div>

          {/* Badge de Saturación en esquina superior derecha */}
          <div className="text-right shrink-0">
            <span className="text-[10px] text-slate-400 dark:text-slate-500 block leading-tight">
              {t('matrix.saturation')}
            </span>
            <span
              className={`inline-block text-xs font-bold px-2 py-0.5 rounded mt-0.5 ${
                (nap.metricas?.porcentajeSaturacion ?? 0) >= 80
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {nap.metricas?.porcentajeSaturacion ?? 0}% ({nap.metricas?.ocupados ?? 0}/{nap.total_puertos})
            </span>
            {!!(nap.metricas?.reservados && nap.metricas.reservados > 0) && (
              <span className="block text-[10px] text-amber-700 dark:text-amber-300 font-bold mt-0.5 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/30">
                {nap.metricas.reservados} {t('matrix.reservedOrange')}
              </span>
            )}
          </div>
        </div>

        {/* Fila 2: Botones de Acción de la Caja (Ruta, Volver a Mapa, Eliminar) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:flex lg:items-center gap-1.5 sm:gap-2">
          {onRequestRoute && (
            <button
              onClick={() => onRequestRoute(nap)}
              className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900 border border-indigo-200 dark:border-indigo-800/80 px-2 py-1.5 rounded-lg transition-all shadow-xs active:scale-95 cursor-pointer min-w-0"
              title={t('matrix.routeToBox')}
            >
              <Navigation className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t('matrix.routeToBox')}</span>
            </button>
          )}

          {onScrollToMap && (
            <button
              onClick={onScrollToMap}
              className="lg:hidden flex items-center justify-center gap-1 text-[11px] font-semibold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900 border border-sky-200 dark:border-sky-800/80 px-2 py-1.5 rounded-lg transition-all shadow-xs active:scale-95 cursor-pointer min-w-0"
              title={t('matrix.backToMap')}
            >
              <ArrowUp className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t('matrix.backToMap')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenAuditLogs}
            className="flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 px-2 py-1.5 rounded-lg transition-all shadow-xs active:scale-95 cursor-pointer min-w-0"
            title="Ver bitácora de auditoría de puertos"
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Bitácora</span>
          </button>

          {onDeleteNapRequest && (
            <button
              onClick={handleDeleteClick}
              className={`flex items-center justify-center gap-1 text-[11px] font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/60 hover:bg-red-100 dark:hover:bg-red-900/80 border border-red-200 dark:border-red-800/80 px-2 py-1.5 rounded-lg transition-all shadow-xs active:scale-95 cursor-pointer min-w-0 ${
                onScrollToMap ? 'col-span-2 sm:col-span-1 lg:col-auto' : ''
              }`}
              title={t('matrix.deleteBox')}
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t('matrix.deleteBox')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Alerta de RBAC (403) si un técnico intenta acción prohibida */}
      {rbacError && (
        <div className="mb-4 p-3 bg-red-500/10 dark:bg-red-950/50 border border-red-500/30 dark:border-red-800/80 rounded-lg flex items-start gap-2.5 text-xs text-red-800 dark:text-red-200 animate-fadeIn">
          <ShieldAlert className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <strong className="block font-semibold text-red-700 dark:text-red-300">Acceso Restringido por Perfil</strong>
            <span>{rbacError}</span>
          </div>
          <button
            onClick={() => setRbacError(null)}
            className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-white p-0.5 rounded cursor-pointer"
            title="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Aviso de acción exitosa */}
      {actionSuccess && (
        <div className="mb-4 p-2.5 bg-emerald-500/10 dark:bg-emerald-950/40 border border-emerald-500/30 dark:border-emerald-800/60 rounded-lg flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-200 animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
          <button
            onClick={() => setActionSuccess(null)}
            className="text-emerald-500 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-white p-0.5 rounded cursor-pointer"
            title="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Matriz física de 16 puertos en 2 filas de 8 */}
      <div className="space-y-2 mb-4">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 px-1">
          <span>{t('matrix.distributionMatrix', { count: ports.length })}</span>
          <span className="text-[11px] text-slate-400 dark:text-slate-500">{t('matrix.tapToManage')}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-100 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800/80">
          {ports.map((port) => {
            const style = getPortBadgeStyle(port.estado);
            const isSelected = selectedPort?.id_puerto === port.id_puerto;

            return (
              <button
                key={port.id_puerto}
                onClick={() => setSelectedPort(port)}
                className={`relative flex flex-col items-center justify-between p-2 rounded-lg border text-center transition-all cursor-pointer ${
                  style.bg
                } ${
                  isSelected
                    ? 'ring-2 ring-sky-500 dark:ring-sky-400 scale-105 shadow-md z-10'
                    : 'hover:scale-102'
                }`}
              >
                {/* LED Indicador */}
                <div className="flex items-center justify-between w-full mb-1">
                  <span className={`w-2 h-2 rounded-full ${style.led}`} />
                  <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">
                    #{port.indice_puerto}
                  </span>
                </div>

                {/* Ícono de Estado */}
                <div className="my-1">
                  {port.estado === 'Ocupado' ? (
                    <User className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  ) : port.estado === 'Libre' ? (
                    <Radio className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  ) : port.estado === 'Reservado' ? (
                    <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-pulse" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-red-500 dark:text-red-400" />
                  )}
                </div>

                <span className="text-[10px] font-semibold truncate max-w-full">
                  {style.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Leyenda de Estados del Hardware y Señalización LED */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center justify-between gap-1.5 p-2 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-xs shrink-0" />
            <span>{t('matrix.greenFree')}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500 shadow-xs shrink-0" />
            <span>{t('matrix.blueOccupied')}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-xs animate-pulse shrink-0" />
            <span>{t('matrix.amberReserved')}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-xs shrink-0" />
            <span>{t('matrix.redDamaged')}</span>
          </div>
        </div>
      </div>

      {/* Detalle y Operaciones del Puerto Seleccionado */}
      {selectedPort && (
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 bg-slate-50 dark:bg-slate-800/50 space-y-3 transition-all animate-fadeIn">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700/80 pb-2">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-slate-900 dark:text-white">
                {t('matrix.portDetail', { num: selectedPort.indice_puerto })}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  getPortBadgeStyle(selectedPort.estado).bg
                }`}
              >
                {selectedPort.estado === 'Libre'
                  ? t('ports.free')
                  : selectedPort.estado === 'Ocupado'
                  ? t('ports.occupied')
                  : selectedPort.estado === 'Dañado'
                  ? t('ports.damaged')
                  : selectedPort.estado === 'En Mantenimiento'
                  ? 'En Mantenimiento'
                  : t('ports.reserved')}
              </span>
            </div>
            <button
              onClick={() => setSelectedPort(null)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Información del Cliente si está ocupado */}
          {selectedPort.cliente ? (
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white dark:bg-slate-800 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                <div>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 block">{t('clients.clientName')}:</span>
                  <strong className="text-slate-900 dark:text-white font-semibold">
                    {selectedPort.cliente.nombre_completo}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 block">{t('clients.contractNumber')}:</span>
                  <strong className="text-sky-600 dark:text-sky-400 font-mono">
                    {selectedPort.cliente.numero_cliente}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 block">{t('clients.colAddress')}:</span>
                  <span>{selectedPort.cliente.direccion}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 block">{t('matrix.ontBrandMac')}:</span>
                  <span>
                    {selectedPort.cliente.marca_ont} (MAC: {selectedPort.cliente.ont_mac || 'N/A'})
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 block">{t('matrix.opticalPower')}:</span>
                  <span
                    className={`font-semibold ${
                      selectedPort.cliente.potencia_rx_estimada && selectedPort.cliente.potencia_rx_estimada < -27
                        ? 'text-red-500'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {selectedPort.cliente.potencia_rx_estimada
                      ? `${selectedPort.cliente.potencia_rx_estimada} dBm (${t('matrix.optimalRange')})`
                      : `-19.2 dBm (${t('matrix.simulated')})`}
                  </span>
                </div>
              </div>

              {/* Botón para Editar Datos del Abonado (Todos los roles tienen acceso para correcciones en campo) */}
              <button
                onClick={() => setIsEditClientModalOpen(true)}
                className="w-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs py-1.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 transition-colors flex items-center justify-center gap-1.5 shadow-sm active:scale-95"
              >
                <Edit3 className="w-3.5 h-3.5 text-sky-500" />
                <span>{t('matrix.editClientBtn')}</span>
              </button>
            </div>
          ) : selectedPort.estado === 'Reservado' ? (
            <div className="text-xs p-3 bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/30 dark:border-amber-500/40 rounded-xl text-amber-900 dark:text-amber-200 flex items-start gap-2.5 animate-fadeIn">
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <strong className="font-semibold text-amber-900 dark:text-amber-200 block">
                  {t('matrix.reservedPortNotice')}
                </strong>
                <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 leading-relaxed">
                  {t('matrix.reservedPortDesc')}
                </p>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500 dark:text-slate-400 p-2.5 bg-white dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/80">
              {selectedPort.estado === 'Libre'
                ? t('matrix.freePortDesc')
                : t('matrix.damagedPortDesc')}
            </div>
          )}

          {/* Botones de Acción sobre el Puerto */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {/* 1. Acciones cuando el puerto está Libre */}
            {selectedPort.estado === 'Libre' && (
              <>
                <button
                  onClick={() => onPortSelectToAssign(selectedPort)}
                  className="flex-1 bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs py-2 px-3.5 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                  title="Conectar acometida a nuevo abonado"
                >
                  <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('matrix.assignDropBtn')}</span>
                </button>

                <button
                  onClick={() => handleChangeStatus(selectedPort, 'Reservado')}
                  disabled={isProcessing}
                  className="flex-1 sm:flex-none bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-semibold text-xs py-2 px-3 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-xs active:scale-95 cursor-pointer disabled:opacity-50"
                  title="Apartar este puerto para una orden de instalación programada"
                >
                  <Clock className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{t('matrix.reserveOrderBtn')}</span>
                </button>
              </>
            )}

            {/* 2. Acciones cuando el puerto está Reservado (Apartado) */}
            {selectedPort.estado === 'Reservado' && (
              <>
                <button
                  onClick={() => onPortSelectToAssign(selectedPort)}
                  className="flex-1 bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs py-2 px-3.5 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                  title="Completar la instalación programada y vincular cliente en este puerto"
                >
                  <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('matrix.assignDropBtn')}</span>
                </button>

                <button
                  onClick={() => handleChangeStatus(selectedPort, 'Libre')}
                  disabled={isProcessing}
                  className="flex-1 sm:flex-none bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-semibold text-xs py-2 px-3 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-xs active:scale-95 cursor-pointer disabled:opacity-50"
                  title="Cancelar el apartado y regresar puerto a Libre"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
                  <span>{t('matrix.releasePortBtn')}</span>
                </button>
              </>
            )}

            {/* 3. Acción cuando el puerto está Ocupado (Admin / Soporte) */}
            {selectedPort.estado === 'Ocupado' && (user?.rol === 'Admin' || user?.rol === 'Soporte') && (
              <button
                onClick={() => handleReleaseClick(selectedPort)}
                disabled={isProcessing}
                className="flex-1 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/50 text-red-600 dark:text-red-300 border border-red-200 dark:border-red-800/80 font-semibold text-xs py-2 px-3 rounded-lg transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 active:scale-95 cursor-pointer"
                title="Liberar puerto ocupado y desvincular abonado"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span>{t('matrix.releasePortBtn')}</span>
              </button>
            )}

            {/* 4. Mantenimiento de Puertos (Admin / Soporte / Técnico): Dañado, En Mantenimiento o Libre */}
            {selectedPort.estado !== 'Ocupado' && (
              <>
                <button
                  onClick={() =>
                    handleChangeStatus(
                      selectedPort,
                      selectedPort.estado === 'Dañado' ? 'Libre' : 'Dañado'
                    )
                  }
                  disabled={isProcessing}
                  className="sm:flex-none bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-semibold text-xs py-2 px-3 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-xs active:scale-95 cursor-pointer disabled:opacity-50"
                  title={selectedPort.estado === 'Dañado' ? 'Marcar como reparado y Libre' : 'Marcar como puerto Dañado'}
                >
                  <Wrench className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
                  <span>{selectedPort.estado === 'Dañado' ? t('matrix.markFreeBtn') : t('matrix.markDamagedBtn')}</span>
                </button>
                <button
                  onClick={() =>
                    handleChangeStatus(
                      selectedPort,
                      selectedPort.estado === 'En Mantenimiento' ? 'Libre' : 'En Mantenimiento'
                    )
                  }
                  disabled={isProcessing}
                  className="sm:flex-none bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-semibold text-xs py-2 px-3 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-xs active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  <Wrench className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                  <span>{selectedPort.estado === 'En Mantenimiento' ? t('matrix.markFreeBtn') : 'En Mantenimiento'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal de Confirmación para Liberar Puerto (Reemplaza alert/confirm nativo) */}
      {portToRelease && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden transition-all animate-scaleUp">
            {/* Cabecera */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-amber-50/60 dark:bg-amber-950/30">
              <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400">
                <div className="p-2 bg-amber-100 dark:bg-amber-900/40 rounded-xl">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Confirmar Liberación de Puerto
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Desvinculación de abonado y liberación de acometida
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPortToRelease(null)}
                disabled={isProcessing}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Contenido */}
            <div className="p-5 space-y-3.5 text-xs text-slate-600 dark:text-slate-300">
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-900 dark:text-white">
                    Puerto #{portToRelease.indice_puerto}
                  </span>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-semibold">
                    {nap.identificador}
                  </span>
                </div>
                {portToRelease.cliente && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1">
                    <p className="font-medium text-slate-800 dark:text-slate-200">
                      Abonado: <span className="font-bold text-slate-900 dark:text-white">{portToRelease.cliente.nombre_completo}</span>
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Contrato: <span className="font-mono">{portToRelease.cliente.numero_cliente}</span> | ONT MAC: <span className="font-mono">{portToRelease.cliente.ont_mac}</span>
                    </p>
                  </div>
                )}
              </div>

              <div className="p-3.5 bg-red-50/60 dark:bg-red-950/30 border border-red-200/60 dark:border-red-900/40 rounded-xl text-red-800 dark:text-red-300 text-[11px] space-y-1">
                <p className="font-semibold text-xs text-red-700 dark:text-red-300">¿Estás seguro de liberar el puerto #{portToRelease.indice_puerto}?</p>
                <p className="text-[11px] leading-relaxed">
                  El abonado será desvinculado de la caja terminal y el puerto pasará inmediatamente a estado <strong>Libre</strong> para nuevas asignaciones.
                </p>
              </div>
            </div>

            {/* Acciones */}
            <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setPortToRelease(null)}
                disabled={isProcessing}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmReleasePort}
                disabled={isProcessing}
                className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 active:scale-95 disabled:opacity-50 rounded-lg shadow-md shadow-red-950/20 transition-all cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isProcessing ? 'Liberando puerto...' : 'Sí, Liberar Puerto'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para Editar Datos del Abonado */}
      {isEditClientModalOpen && selectedPort?.cliente && (
        <EditClientModal
          client={selectedPort.cliente}
          onClose={() => setIsEditClientModalOpen(false)}
          onClientUpdated={(updatedClient: Client) => {
            selectedPort.cliente = updatedClient;
            setActionSuccess(`Datos del abonado ${updatedClient.nombre_completo} actualizados.`);
            onRefreshNap();
          }}
        />
      )}

      {/* Modal de Bitácora de Auditoría (port_logs) */}
      {showAuditModal && (
        <div className="fixed inset-0 z-[10002] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Clock className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                    Bitácora de Auditoría — {nap.identificador}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Historial persistente de asignaciones, liberaciones y cambios de estado
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAuditModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto flex-1 space-y-2 text-xs">
              {loadingLogs ? (
                <div className="py-8 text-center text-slate-500">Cargando bitácora...</div>
              ) : logsError ? (
                <div className="py-8 text-center text-red-500 font-medium">{logsError}</div>
              ) : auditLogs.length === 0 ? (
                <div className="py-8 text-center text-slate-500">
                  No hay eventos registrados en la bitácora para esta caja NAP todavía.
                </div>
              ) : (
                auditLogs.map((log: any) => (
                  <div
                    key={log.id_log}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sky-700 dark:text-sky-400">
                          Puerto #{log.indice_puerto}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200">
                          {log.accion}
                        </span>
                        <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                          {log.estado_anterior} &rarr; {log.estado_nuevo}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {(log.createdAt || log.created_at) ? new Date(log.createdAt || log.created_at).toLocaleString() : ''}
                      </span>
                    </div>
                    {log.detalle && (
                      <p className="text-[11px] text-slate-700 dark:text-slate-300">{log.detalle}</p>
                    )}
                    <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-0.5">
                      <span>Responsable: <strong>{log.usuario_responsable}</strong></span>
                      {log.numero_cliente && (
                        <span>Cliente: <strong className="font-mono">{log.numero_cliente}</strong></span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
