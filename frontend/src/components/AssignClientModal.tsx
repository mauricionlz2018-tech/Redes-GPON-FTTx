import React, { useState } from 'react';
import { NapBox, NapPort, Client } from '../types';
import { useNetwork } from '../context/NetworkContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../api/client';
import { putCachedClientImmediate, putCachedNapImmediate, broadcastRealtimeEvent } from '../services/realtimeSync';
import { UserCheck, X, WifiOff, CheckCircle2, AlertCircle, Clock } from 'lucide-react';

interface AssignClientModalProps {
  nap: NapBox;
  port: NapPort;
  onClose: () => void;
  onAssignedSuccess: () => void;
}

export const AssignClientModal: React.FC<AssignClientModalProps> = ({
  nap,
  port,
  onClose,
  onAssignedSuccess
}) => {
  const { isOnline, enqueueAssignment } = useNetwork();
  const { t } = useLanguage();

  // Generar código de cliente sugerido
  const initialClientCode = `CLI-${Math.floor(10000 + Math.random() * 90000)}`;

  const [formData, setFormData] = useState({
    numero_cliente: initialClientCode,
    nombre_completo: '',
    marca_ont: 'ZTE' as 'ZTE' | 'Huawei' | 'V-SOL' | 'TP-Link',
    direccion: nap.direccion_texto,
    ont_mac: '',
    potencia_rx_estimada: '-19.5' as string | number
  });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Validación básica de MAC
    const macRegex = /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/;
    if (!macRegex.test(formData.ont_mac)) {
      setErrorMsg(t('forms.assignClient.invalidMac'));
      return;
    }

    if (!formData.nombre_completo.trim()) {
      setErrorMsg(t('forms.assignClient.fillRequired'));
      return;
    }

    const payload = {
      id_puerto: port.id_puerto,
      id_nap: nap.id_nap,
      nap_identificador: nap.identificador,
      indice_puerto: port.indice_puerto,
      ...formData,
      potencia_rx_estimada: Number(formData.potencia_rx_estimada) || -19.5
    };

    setLoading(true);

    const newClient: Client = {
      id_cliente: `cli-${Date.now()}`,
      numero_cliente: formData.numero_cliente.trim(),
      nombre_completo: formData.nombre_completo.trim(),
      id_puerto_nap: port.id_puerto,
      marca_ont: formData.marca_ont,
      direccion: formData.direccion.trim(),
      ont_mac: formData.ont_mac.trim().toUpperCase(),
      potencia_rx_estimada: Number(formData.potencia_rx_estimada) || -19.5,
      puerto_nap: {
        ...port,
        caja_nap: {
          id_nap: nap.id_nap,
          identificador: nap.identificador,
          zona: nap.zona,
          direccion_texto: nap.direccion_texto,
          coordenadas_gps: nap.coordenadas_gps,
          total_puertos: nap.total_puertos
        } as any
      }
    };

    const applyLocalAssignment = (savedClient: Client) => {
      const previousState = port.estado;
      port.estado = 'Ocupado';
      port.cliente = savedClient;
      if (nap.metricas) {
        nap.metricas.ocupados += 1;
        if (previousState === 'Reservado' && nap.metricas.reservados) {
          nap.metricas.reservados = Math.max(0, nap.metricas.reservados - 1);
        } else {
          nap.metricas.libres = Math.max(0, nap.metricas.libres - 1);
        }
        nap.metricas.porcentajeSaturacion = Math.round((nap.metricas.ocupados / nap.total_puertos) * 100);
        if (nap.metricas.porcentajeSaturacion >= 100) nap.metricas.estadoSaturacion = 'saturada';
        else if (nap.metricas.porcentajeSaturacion >= 80) nap.metricas.estadoSaturacion = 'alerta';
        else nap.metricas.estadoSaturacion = 'disponible';
      }
      putCachedClientImmediate(savedClient);
      putCachedNapImmediate(nap);
      broadcastRealtimeEvent({ type: 'CLIENT_ASSIGNED', client: savedClient, nap });
    };

    try {
      if (isOnline) {
        // En línea: ejecutar transacción atómica en backend y validar respuesta real (sin falsos positivos)
        const response = await api.post('/puertos/asignar', payload);
        const serverClientData = response.data?.data?.cliente || response.data?.data || {};
        const mergedClient: Client = { ...newClient, ...serverClientData };
        applyLocalAssignment(mergedClient);
        onAssignedSuccess();
        onClose();
      } else {
        // Fuera de línea real: encolar en Dexie IndexedDB
        await enqueueAssignment(payload);
        applyLocalAssignment(newClient);
        onAssignedSuccess();
        onClose();
      }
    } catch (err: any) {
      if (err?.response) {
        // Error real del servidor (400, 403, 409 Conflict, etc.): NO mentir al usuario ni encolar
        const serverMsg =
          err.response.data?.message ||
          `Error del servidor (${err.response.status}) al asignar el puerto.`;
        setErrorMsg(serverMsg);
        if (err.response.status === 409) {
          onAssignedSuccess(); // Refrescar estado real de la NAP
        }
      } else {
        // Sin respuesta de red: encolar para sincronización offline
        console.warn('Sin conexión con el servidor, encolando asignación localmente:', err);
        try {
          await enqueueAssignment(payload);
          applyLocalAssignment(newClient);
          onAssignedSuccess();
          onClose();
        } catch (enqueueErr: any) {
          setErrorMsg(enqueueErr?.message || 'Error al guardar la asignación en cola offline.');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl max-w-lg w-full p-6 shadow-2xl relative text-slate-900 dark:text-white transition-colors">
        {/* Botón cerrar */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Encabezado */}
        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-3 mb-4">
          <div className="p-2.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-lg">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-slate-900 dark:text-white">{t('forms.assignClient.title')}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('forms.assignClient.subtitle')} &bull; Caja <span className="text-sky-600 dark:text-sky-400 font-semibold">{nap.identificador}</span> &bull; Puerto{' '}
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">#{port.indice_puerto}</span>
            </p>
          </div>
        </div>

        {/* Indicador si el puerto estaba apartado/reservado */}
        {port.estado === 'Reservado' && (
          <div className="mb-4 p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-lg flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300 animate-fadeIn">
            <Clock className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              Este puerto estaba <strong>Reservado (Apartado)</strong> para orden de instalación programada. Al completar los datos, se activará enlazado al cliente.
            </span>
          </div>
        )}

        {/* Indicador de modo Offline si aplica */}
        {!isOnline && (
          <div className="mb-4 p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-lg flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
            <WifiOff className="w-4 h-4 flex-shrink-0" />
            <span>
              {t('forms.assignClient.offlineNotice')}
            </span>
          </div>
        )}

        {/* Mensaje de error */}
        {errorMsg && (
          <div className="mb-4 p-3 bg-red-500/10 dark:bg-red-950/50 border border-red-500/30 dark:border-red-800 rounded-lg flex items-center gap-2 text-xs text-red-700 dark:text-red-200">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-500 dark:text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('forms.assignClient.clientCode')}
              </label>
              <input
                type="text"
                required
                value={formData.numero_cliente}
                onChange={(e) => setFormData({ ...formData, numero_cliente: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('forms.assignClient.ontBrand')}
              </label>
              <select
                value={formData.marca_ont}
                onChange={(e) => setFormData({ ...formData, marca_ont: e.target.value as any })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
              >
                <option value="ZTE">ZTE (F660 / F670)</option>
                <option value="Huawei">Huawei (HG8245H)</option>
                <option value="V-SOL">V-SOL (V2804)</option>
                <option value="TP-Link">TP-Link (TX-VG1530)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t('forms.assignClient.clientName')}
            </label>
            <input
              type="text"
              required
              placeholder={t('forms.assignClient.clientNamePlaceholder')}
              value={formData.nombre_completo}
              onChange={(e) => setFormData({ ...formData, nombre_completo: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('forms.assignClient.ontMac')}
              </label>
              <input
                type="text"
                required
                placeholder="48:2C:EA:12:34:56"
                value={formData.ont_mac}
                onChange={(e) => setFormData({ ...formData, ont_mac: e.target.value.toUpperCase() })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500 font-mono uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('forms.assignClient.rxPower')}
              </label>
              <input
                type="number"
                step="any"
                value={formData.potencia_rx_estimada}
                onChange={(e) =>
                  setFormData({ ...formData, potencia_rx_estimada: e.target.value })
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t('forms.assignClient.address')}
            </label>
            <textarea
              rows={2}
              required
              value={formData.direccion}
              onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          {/* Botones de acción */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium transition-colors cursor-pointer"
            >
              {t('forms.assignClient.cancel')}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition-all shadow-md flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {loading
                  ? t('forms.assignClient.saving')
                  : isOnline
                  ? t('forms.assignClient.confirm')
                  : t('forms.assignClient.confirmOffline')}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
