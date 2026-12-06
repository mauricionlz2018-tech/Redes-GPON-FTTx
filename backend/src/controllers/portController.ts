import { Request, Response } from 'express';
import { Transaction, Op } from 'sequelize';
import { z } from 'zod';
import { sequelize, NapPort, Client, NapBox, PonPort, PortLog } from '../models';
import { broadcastNetworkChange } from '../services/sseService';

const assignPortSchema = z.object({
  id_puerto: z.string().min(1),
  id_nap: z.string().optional(),
  nap_identificador: z.string().optional(),
  indice_puerto: z.number().optional(),
  numero_cliente: z.string().min(2),
  nombre_completo: z.string().min(2),
  marca_ont: z.enum(['ZTE', 'V-SOL', 'TP-Link', 'Huawei']),
  direccion: z.string().min(2),
  ont_mac: z.string().min(5),
  potencia_rx_estimada: z.number().optional().default(-19.5)
});

/**
 * Asignación atómica de cliente a un puerto NAP con guardado definitivo en PostgreSQL
 */
export const assignPort = async (req: Request, res: Response) => {
  const parseResult = assignPortSchema.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({
      success: false,
      message: 'Datos de cliente o puerto inválidos',
      errors: parseResult.error.errors
    });
    return;
  }

  const {
    id_puerto,
    id_nap,
    nap_identificador,
    indice_puerto,
    numero_cliente,
    nombre_completo,
    marca_ont,
    direccion,
    ont_mac,
    potencia_rx_estimada
  } = parseResult.data;

  // Iniciar Transacción ACID
  const t: Transaction = await sequelize.transaction();

  try {
    let port: NapPort | null = null;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id_puerto);

    if (isUuid) {
      port = await NapPort.findByPk(id_puerto, {
        transaction: t,
        lock: t.LOCK.UPDATE
      });
    }

    // Si no se encontró por UUID (por ejemplo, identificadores de datos cargados previamente o datos locales)
    if (!port) {
      let nap: NapBox | null = null;
      if (id_nap && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id_nap)) {
        nap = await NapBox.findByPk(id_nap, { transaction: t });
      }
      if (!nap && nap_identificador) {
        nap = await NapBox.findOne({
          where: sequelize.where(
            sequelize.fn('lower', sequelize.col('identificador')),
            nap_identificador.trim().toLowerCase()
          ),
          transaction: t
        });
      }
      if (!nap && id_puerto.includes('-')) {
        const parts = id_puerto.split('-');
        if (parts.length >= 4) {
          const guessedIdent = `NAP-${parts[2].toUpperCase()}-${parts[3].toUpperCase()}`;
          nap = await NapBox.findOne({
            where: sequelize.where(
              sequelize.fn('lower', sequelize.col('identificador')),
              guessedIdent.toLowerCase()
            ),
            transaction: t
          });
        }
      }

      if (nap) {
        let portIndex = indice_puerto;
        if (!portIndex && id_puerto.includes('-')) {
          const parts = id_puerto.split('-');
          portIndex = parseInt(parts[parts.length - 1], 10);
        }

        if (portIndex) {
          port = await NapPort.findOne({
            where: {
              id_nap: nap.id_nap,
              indice_puerto: portIndex
            },
            transaction: t,
            lock: t.LOCK.UPDATE
          });
        }
      }
    }

    // Si la caja NAP o el puerto aún no existen en base de datos central, asegurar su creación
    if (!port) {
      const targetIdent = nap_identificador || 'NAP-SJR-01';
      let nap = await NapBox.findOne({
        where: sequelize.where(
          sequelize.fn('lower', sequelize.col('identificador')),
          targetIdent.trim().toLowerCase()
        ),
        transaction: t
      });

      if (!nap) {
        const ponPort = await PonPort.findOne({ transaction: t });
        nap = await NapBox.create(
          {
            identificador: targetIdent,
            zona: 'San José del Rincón',
            id_puerto_pon: ponPort?.id_puerto_pon || '00000000-0000-0000-0000-000000000001',
            total_puertos: 16,
            direccion_texto: direccion || 'Ubicación de red GPON',
            coordenadas_gps: { lat: 19.658, lng: -100.155 }
          },
          { transaction: t }
        );

        const newPorts = [];
        for (let i = 1; i <= 16; i++) {
          newPorts.push({
            id_nap: nap.id_nap,
            indice_puerto: i,
            estado: 'Libre' as const
          });
        }
        await NapPort.bulkCreate(newPorts, { transaction: t });
      }

      const portIndex = indice_puerto || 1;
      port = await NapPort.findOne({
        where: { id_nap: nap.id_nap, indice_puerto: portIndex },
        transaction: t,
        lock: t.LOCK.UPDATE
      });
    }

    if (!port) {
      await t.rollback();
      res.status(404).json({
        success: false,
        message: 'No se pudo localizar el puerto en la base de datos PostgreSQL'
      });
      return;
    }

    // 1. Validar estado del puerto bajo bloqueo pesimista (ACID / Anti-colisión 409 Conflict)
    if (port.estado !== 'Libre' && port.estado !== 'Reservado') {
      await t.rollback();
      res.status(409).json({
        success: false,
        code: 'ERR_PORT_CONCURRENCY_CONFLICT',
        message: `Conflicto de concurrencia: El puerto #${port.indice_puerto} se encuentra actualmente en estado '${port.estado}' y no puede ser asignado.`
      });
      return;
    }

    const existingPortClient = await Client.findOne({
      where: { id_puerto_nap: port.id_puerto },
      transaction: t
    });
    if (existingPortClient) {
      await t.rollback();
      res.status(409).json({
        success: false,
        code: 'ERR_PORT_CONCURRENCY_CONFLICT',
        message: `Conflicto: El puerto #${port.indice_puerto} ya tiene asignado al abonado '${existingPortClient.nombre_completo}'.`
      });
      return;
    }

    // 2. Verificar que el número de contrato o MAC de ONT no pertenezcan ya a otro puerto activo
    const normalizedCliente = numero_cliente.trim();
    const normalizedMac = ont_mac.trim().toUpperCase();
    const duplicateClient = await Client.findOne({
      where: {
        [Op.or]: [
          { numero_cliente: normalizedCliente },
          { ont_mac: normalizedMac }
        ]
      },
      transaction: t
    });

    if (duplicateClient) {
      await t.rollback();
      res.status(409).json({
        success: false,
        code: 'ERR_CLIENT_DUPLICATE_CONFLICT',
        message: `Conflicto: El número de contrato '${normalizedCliente}' o la MAC '${normalizedMac}' ya están activos en otro puerto.`
      });
      return;
    }

    const previousState = port.estado;

    // 3. Actualizar estado del puerto a 'Ocupado'
    port.estado = 'Ocupado';
    await port.save({ transaction: t });

    // 4. Crear el registro persistente del cliente en PostgreSQL
    const client = await Client.create(
      {
        numero_cliente: normalizedCliente,
        nombre_completo: nombre_completo.trim(),
        id_puerto_nap: port.id_puerto,
        marca_ont,
        direccion: direccion.trim(),
        ont_mac: normalizedMac,
        potencia_rx_estimada
      },
      { transaction: t }
    );

    // 5. Registrar en bitácora de auditoría (port_logs)
    await PortLog.create(
      {
        id_puerto: port.id_puerto,
        id_nap: port.id_nap,
        indice_puerto: port.indice_puerto,
        accion: 'ASIGNACION',
        estado_anterior: previousState,
        estado_nuevo: 'Ocupado',
        numero_cliente: client.numero_cliente,
        nombre_cliente: client.nombre_completo,
        usuario_responsable: req.user?.credencial_acceso || 'sistema',
        detalle: `Asignación de ONT ${client.marca_ont} (${client.ont_mac})`
      },
      { transaction: t }
    );

    // Confirmar transacción ACID
    await t.commit();

    broadcastNetworkChange('PORT_CHANGED', { action: 'assign', id_puerto: port.id_puerto, id_nap: port.id_nap, client });

    res.status(201).json({
      success: true,
      message: `Abonado '${client.nombre_completo}' asignado y guardado en PostgreSQL (Puerto #${port.indice_puerto}).`,
      data: {
        puerto: port,
        cliente: client
      }
    });
  } catch (error: any) {
    await t.rollback();
    console.error('Error en transacción de asignación de puerto:', error);
    res.status(500).json({
      success: false,
      message: 'Error en la base de datos al asignar el puerto: ' + error.message
    });
  }
};

/**
 * Liberar puerto y desvincular cliente
 * Permitido exclusivamente para roles Admin y Soporte.
 * Si un rol Técnico invoca esto, el middleware devuelve 403.
 */
export const releasePort = async (req: Request, res: Response) => {
  const { id } = req.params;
  const t = await sequelize.transaction();

  try {
    let port: NapPort | null = null;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

    if (isUuid) {
      port = await NapPort.findByPk(id, {
        transaction: t,
        lock: t.LOCK.UPDATE
      });
    }

    if (!port && id.includes('-')) {
      const parts = id.split('-');
      if (parts.length >= 4) {
        const guessedIdent = `NAP-${parts[2].toUpperCase()}-${parts[3].toUpperCase()}`;
        const portIndex = parseInt(parts[parts.length - 1], 10);
        const nap = await NapBox.findOne({
          where: sequelize.where(
            sequelize.fn('lower', sequelize.col('identificador')),
            guessedIdent.toLowerCase()
          ),
          transaction: t
        });
        if (nap && portIndex) {
          port = await NapPort.findOne({
            where: { id_nap: nap.id_nap, indice_puerto: portIndex },
            transaction: t,
            lock: t.LOCK.UPDATE
          });
        }
      }
    }

    if (!port) {
      await t.rollback();
      res.status(404).json({
        success: false,
        message: 'Puerto no encontrado en la base de datos.'
      });
      return;
    }

    const previousState = port.estado;
    const existingClient = await Client.findOne({
      where: { id_puerto_nap: port.id_puerto },
      transaction: t
    });

    // Registrar en bitácora antes de desvincular al abonado
    await PortLog.create(
      {
        id_puerto: port.id_puerto,
        id_nap: port.id_nap,
        indice_puerto: port.indice_puerto,
        accion: 'LIBERACION',
        estado_anterior: previousState,
        estado_nuevo: 'Libre',
        numero_cliente: existingClient?.numero_cliente || null,
        nombre_cliente: existingClient?.nombre_completo || null,
        usuario_responsable: req.user?.credencial_acceso || 'sistema',
        detalle: existingClient
          ? `Liberación de puerto y desvinculación de ${existingClient.nombre_completo}`
          : 'Liberación manual de puerto'
      },
      { transaction: t }
    );

    // Desvincular el cliente asociado
    await Client.destroy({
      where: { id_puerto_nap: port.id_puerto },
      transaction: t
    });

    port.estado = 'Libre';
    await port.save({ transaction: t });

    await t.commit();

    broadcastNetworkChange('PORT_CHANGED', { action: 'release', id_puerto: port.id_puerto, id_nap: port.id_nap });

    res.json({
      success: true,
      message: `Puerto #${port.indice_puerto} liberado correctamente. Estado actual: Libre.`
    });
  } catch (error: any) {
    await t.rollback();
    console.error('Error al liberar puerto:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateStatusSchema = z.object({
  estado: z.enum(['Libre', 'Ocupado', 'Dañado', 'Reservado', 'En Mantenimiento'])
});

/**
 * Modificar manualmente el estado de un puerto (Libre, Reservado, Dañado, En Mantenimiento)
 * Permitido para Admin, Soporte y Técnico de campo.
 */
export const updatePortStatus = async (req: Request, res: Response) => {
  const { id } = req.params;
  const parseResult = updateStatusSchema.safeParse(req.body);

  if (!parseResult.success) {
    res.status(400).json({
      success: false,
      message: 'Estado de puerto inválido',
      errors: parseResult.error.errors
    });
    return;
  }

  const nuevoEstado = parseResult.data.estado;
  const t = await sequelize.transaction();

  try {
    const port = await NapPort.findByPk(id, {
      transaction: t,
      lock: t.LOCK.UPDATE
    });

    if (!port) {
      await t.rollback();
      res.status(404).json({ success: false, message: 'Puerto no encontrado' });
      return;
    }

    const linkedClient = await Client.findOne({
      where: { id_puerto_nap: port.id_puerto },
      transaction: t
    });

    if (port.estado === 'Ocupado' || linkedClient) {
      if (req.user?.rol === 'Tecnico') {
        await t.rollback();
        res.status(403).json({
          success: false,
          message: 'Acceso denegado: un técnico no puede modificar ni liberar un puerto ocupado.'
        });
        return;
      }
      if (nuevoEstado !== 'Ocupado') {
        await t.rollback();
        res.status(409).json({
          success: false,
          message: 'El puerto está Ocupado o tiene un abonado vinculado. Usa DELETE /puertos/:id/liberar primero.'
        });
        return;
      }
    }

    if (nuevoEstado === 'Ocupado' && !linkedClient) {
      await t.rollback();
      res.status(400).json({
        success: false,
        message: 'No se puede marcar un puerto como Ocupado sin un abonado asignado. Usa la asignación de abonado.'
      });
      return;
    }

    const previousState = port.estado;

    port.estado = nuevoEstado;
    await port.save({ transaction: t });

    await PortLog.create(
      {
        id_puerto: port.id_puerto,
        id_nap: port.id_nap,
        indice_puerto: port.indice_puerto,
        accion: 'CAMBIO_ESTADO',
        estado_anterior: previousState,
        estado_nuevo: nuevoEstado,
        numero_cliente: linkedClient?.numero_cliente || null,
        nombre_cliente: linkedClient?.nombre_completo || null,
        usuario_responsable: req.user?.credencial_acceso || 'sistema',
        detalle: `Cambio de estado de '${previousState}' a '${nuevoEstado}'`
      },
      { transaction: t }
    );

    await t.commit();

    broadcastNetworkChange('PORT_CHANGED', {
      action: 'status',
      id_puerto: port.id_puerto,
      id_nap: port.id_nap,
      estado: port.estado
    });

    res.json({
      success: true,
      message: `Estado del puerto #${port.indice_puerto} actualizado a '${port.estado}'`,
      data: port
    });
  } catch (error: any) {
    await t.rollback();
    res.status(500).json({ success: false, message: error.message });
  }
};

const uuidParamSchema = z.string().uuid();

/**
 * Consultar bitácora de auditoría de un puerto específico
 */
export const getPortLogs = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!uuidParamSchema.safeParse(id).success) {
      res.status(400).json({ success: false, message: 'ID de puerto inválido (UUID requerido)' });
      return;
    }
    const logs = await PortLog.findAll({
      where: { id_puerto: id },
      order: [['createdAt', 'DESC']],
      limit: 50
    });
    res.json({ success: true, data: logs });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Consultar bitácora de auditoría de todos los puertos de una caja NAP
 */
export const getNapPortLogs = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!uuidParamSchema.safeParse(id).success) {
      res.status(400).json({ success: false, message: 'ID de caja NAP inválido (UUID requerido)' });
      return;
    }
    const logs = await PortLog.findAll({
      where: { id_nap: id },
      order: [['createdAt', 'DESC']],
      limit: 100
    });
    res.json({ success: true, data: logs });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

