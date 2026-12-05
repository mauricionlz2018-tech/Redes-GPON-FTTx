import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Client } from '../types';
import { mockNaps } from '../data/mockGponData';
import { useLanguage } from '../context/LanguageContext';
import api from '../api/client';
import {
  getCachedClientsSync,
  saveCachedClients,
  subscribeToRealtime
} from '../services/realtimeSync';
import { Search, Users, Wifi, Filter, RefreshCw, Server, Edit3, ShieldCheck, X, MapPin } from 'lucide-react';
import { EditClientModal } from '../components/EditClientModal';
import { TablePagination } from '../components/TablePagination';

export const ClientsPage: React.FC = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  // Carga instantánea de clientes desde caché local en 0ms
  const [clients, setClients] = useState<Client[]>(() => getCachedClientsSync());
  const [search, setSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState('todas');
  const [loading, setLoading] = useState(() => getCachedClientsSync().length === 0);
  const [clientToEdit, setClientToEdit] = useState<Client | null>(null);

  // Estados de paginación (20 registros por página por defecto)
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  const fetchClients = useCallback(async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) setLoading(true);
      const res = await api.get('/clientes');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setClients(res.data.data);
        saveCachedClients(res.data.data);
      } else {
        throw new Error('Respuesta inválida');
      }
    } catch (e) {
      console.warn('Backend no disponible, conservando abonados en caché...');
      if (clients.length === 0) {
        const allMockClients: Client[] = [];
        mockNaps.forEach((nap) => {
          (nap.puertos || []).forEach((port) => {
            if (port.cliente) {
              allMockClients.push({
                ...port.cliente,
                puerto_nap: {
                  ...port,
                  caja_nap: { id_nap: nap.id_nap, identificador: nap.identificador, zona: nap.zona, direccion_texto: nap.direccion_texto, coordenadas_gps: nap.coordenadas_gps, total_puertos: nap.total_puertos } as any
                }
              });
            }
          });
        });
        setClients(allMockClients);
        saveCachedClients(allMockClients);
      }
    } finally {
      setLoading(false);
    }
  }, [clients.length]);

  useEffect(() => {
    fetchClients(false);
  }, [fetchClients]);

  // Suscripción a eventos en tiempo real (cuando se asigna o edita un cliente en cualquier pestaña o dispositivo)
  useEffect(() => {
    const unsubscribe = subscribeToRealtime((event) => {
      if (event.type === 'DATA_REFRESH_REQUESTED') {
        fetchClients(false);
      } else if (event.type === 'CLIENT_ASSIGNED') {
        setClients((prev) => {
          const updated = [event.client, ...prev.filter((c) => c.id_cliente !== event.client.id_cliente)];
          saveCachedClients(updated);
          return updated;
        });
      } else if (event.type === 'CLIENT_UPDATED') {
        setClients((prev) => {
          const updated = prev.map((c) => (c.id_cliente === event.client.id_cliente ? event.client : c));
          saveCachedClients(updated);
          return updated;
        });
      } else if (event.type === 'CLIENT_RELEASED') {
        setClients((prev) => {
          const updated = prev.filter((c) => c.id_puerto_nap !== event.id_puerto);
          saveCachedClients(updated);
          return updated;
        });
      }
    });

    const handleFocus = () => {
      fetchClients(false);
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      unsubscribe();
      window.removeEventListener('focus', handleFocus);
    };
  }, [fetchClients]);

  // Búsqueda automática e instantánea (0ms de latencia, insensible a mayúsculas y acentos)
  const filteredClients = useMemo(() => {
    const term = search
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

    return clients.filter((c) => {
      if (brandFilter !== 'todas' && c.marca_ont !== brandFilter) return false;
      if (!term) return true;

      const norm = (str?: string) =>
        (str || '')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');

      return (
        norm(c.nombre_completo).includes(term) ||
        norm(c.numero_cliente).includes(term) ||
        norm(c.ont_mac).includes(term) ||
        norm(c.direccion).includes(term) ||
        norm(c.puerto_nap?.caja_nap?.identificador).includes(term) ||
        norm(c.puerto_nap?.caja_nap?.zona).includes(term)
      );
    });
  }, [clients, search, brandFilter]);

  // Cálculo de paginación
  const totalPages = Math.max(1, Math.ceil(filteredClients.length / itemsPerPage));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * itemsPerPage;
  const paginatedClients = filteredClients.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Encabezado */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 transition-colors">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            {t('clients.title')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t('clients.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm">
            {t('clients.totalActive')}: <strong className="text-sky-600 dark:text-sky-400">{filteredClients.length}</strong>
          </span>
          <button
            onClick={() => fetchClients(true)}
            className="p-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 shadow-sm cursor-pointer"
            title="Recargar abonados"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Banner Informativo de Privacidad y Protección de Datos */}
      <div className="bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/70 p-3 sm:p-4 rounded-xl flex items-start gap-3 text-xs text-sky-900 dark:text-sky-200 shadow-sm">
        <ShieldCheck className="w-5 h-5 text-sky-600 dark:text-sky-400 flex-shrink-0 mt-0.5" />
        <div className="flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-bold text-sky-950 dark:text-sky-100 flex items-center gap-1.5">
              {t('disclaimer.bannerTitle')}
            </span>
            <button
              onClick={() => window.dispatchEvent(new CustomEvent('open-gpon-disclaimer'))}
              className="text-[11px] underline font-semibold text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-white cursor-pointer"
            >
              {t('disclaimer.viewFullNotice')}
            </button>
          </div>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            {t('disclaimer.bannerDesc')}
          </p>
        </div>
      </div>

      {/* Controles de Búsqueda y Filtro */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl flex flex-wrap items-center justify-between gap-3 shadow-sm dark:shadow-md transition-colors">
        <div className="relative flex-1 min-w-[260px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-3 pointer-events-none" />
          <input
            type="text"
            placeholder={t('clients.searchPlaceholder')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg pl-9 pr-8 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
          {search && (
            <button
              onClick={() => {
                setSearch('');
                setCurrentPage(1);
              }}
              className="absolute right-2.5 top-2.5 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
              title="Borrar búsqueda"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 dark:text-slate-500" />
          <span className="text-xs text-slate-600 dark:text-slate-400">{t('clients.filterBrand')}:</span>
          <select
            value={brandFilter}
            onChange={(e) => {
              setBrandFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500 cursor-pointer"
          >
            <option value="todas">{t('clients.allBrands')}</option>
            <option value="ZTE">ZTE</option>
            <option value="Huawei">Huawei</option>
            <option value="V-SOL">V-SOL</option>
            <option value="TP-Link">TP-Link</option>
          </select>
        </div>
      </div>

      {/* Tabla de Clientes */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm dark:shadow-xl transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 uppercase font-semibold text-[11px] border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">{t('clients.colCode')}</th>
                <th className="px-4 py-3">{t('clients.colName')}</th>
                <th className="px-4 py-3">{t('clients.colNap')}</th>
                <th className="px-4 py-3">{t('clients.colOnt')}</th>
                <th className="px-4 py-3">{t('clients.colMac')}</th>
                <th className="px-4 py-3">{t('clients.colPower')}</th>
                <th className="px-4 py-3">{t('clients.colAddress')}</th>
                <th className="px-4 py-3 text-right">{t('clients.colActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {paginatedClients.map((client) => {
                const nap = client.puerto_nap?.caja_nap;
                const portIndex = client.puerto_nap?.indice_puerto;
                const rx = client.potencia_rx_estimada;

                // Calidad de la señal óptica
                let rxColor = 'text-emerald-600 dark:text-emerald-400 font-semibold';
                if (rx < -24) rxColor = 'text-red-600 dark:text-red-400 font-semibold';
                else if (rx < -22) rxColor = 'text-amber-600 dark:text-amber-400 font-semibold';

                return (
                  <tr key={client.id_cliente} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-4 py-3 font-mono font-medium text-sky-600 dark:text-sky-400 whitespace-nowrap">
                      {client.numero_cliente}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                      {client.nombre_completo}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {nap ? (
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">{nap.identificador}</span>
                          <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-sky-700 dark:text-sky-400 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded font-medium">
                            P#{portIndex}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500">{t('clients.noNap')}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded text-[11px] font-medium">
                        {client.marca_ont}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {client.ont_mac}
                    </td>
                    <td className="px-4 py-3 font-mono whitespace-nowrap">
                      <span className={rxColor}>{rx} dBm</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400 max-w-xs truncate" title={client.direccion}>
                      {client.direccion}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {nap && (
                          <button
                            onClick={() =>
                              navigate(
                                `/mapa?nap=${encodeURIComponent(nap.identificador || nap.id_nap)}&port=${portIndex || ''}`
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900 border border-emerald-300 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-300 text-xs transition-colors font-medium cursor-pointer"
                            title="Ubicar caja NAP y puerto en el Mapa"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            <span>Mapa</span>
                          </button>
                        )}
                        <button
                          onClick={() => setClientToEdit(client)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900 border border-sky-300 dark:border-sky-800/80 text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-white text-xs transition-colors font-medium cursor-pointer"
                          title="Editar datos del abonado"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{t('common.edit')}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredClients.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    {t('clients.noClients')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pestañas de Navegación / Paginación (20 registros por página) */}
        <TablePagination
          currentPage={safeCurrentPage}
          totalItems={filteredClients.length}
          itemsPerPage={itemsPerPage}
          onPageChange={(page) => setCurrentPage(page)}
          onItemsPerPageChange={(newSize) => {
            setItemsPerPage(newSize);
            setCurrentPage(1);
          }}
          itemName="abonados"
          pageSizeOptions={[10, 20, 50, 100]}
        />
      </div>

      {/* Modal para editar datos del abonado */}
      {clientToEdit && (
        <EditClientModal
          client={clientToEdit}
          onClose={() => setClientToEdit(null)}
          onClientUpdated={(updated) => {
            setClients((prev) =>
              prev.map((c) => (c.id_cliente === updated.id_cliente ? { ...c, ...updated } : c))
            );
            setClientToEdit(null);
          }}
        />
      )}
    </div>
  );
};

