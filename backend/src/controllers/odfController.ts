import { Request, Response } from 'express';
import { z } from 'zod';
import { OdfPanel, PonPort, FiberThread, NapBox } from '../models';
import { broadcastNetworkChange } from '../services/sseService';

export const listOdfs = async (req: Request, res: Response) => {
  try {
    const odfs = await OdfPanel.findAll({
      include: [
        {
          model: PonPort,
          as: 'puertos_pon',
          include: [
            {
              model: NapBox,
              as: 'cajas_nap',
              attributes: ['id_nap', 'identificador', 'zona', 'coordenadas_gps']
            }
          ]
        },
        {
          model: FiberThread,
          as: 'hilos_fibra'
        }
      ],
      order: [
        ['nombre', 'ASC'],
        [{ model: PonPort, as: 'puertos_pon' }, 'numero_puerto', 'ASC'],
        [{ model: FiberThread, as: 'hilos_fibra' }, 'numero_hilo', 'ASC']
      ]
    });

    res.json({
      success: true,
      data: odfs
    });
  } catch (error: any) {
    console.error('Error al listar ODFs:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getOdfById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const odf = await OdfPanel.findByPk(id, {
      include: [
        {
          model: PonPort,
          as: 'puertos_pon',
          include: [
            {
              model: NapBox,
              as: 'cajas_nap'
            }
          ]
        },
        {
          model: FiberThread,
          as: 'hilos_fibra'
        }
      ],
      order: [
        [{ model: PonPort, as: 'puertos_pon' }, 'numero_puerto', 'ASC'],
        [{ model: FiberThread, as: 'hilos_fibra' }, 'numero_hilo', 'ASC']
      ]
    });

    if (!odf) {
      res.status(404).json({ success: false, message: 'ODF Central no encontrado' });
      return;
    }

    res.json({
      success: true,
      data: odf
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateFiberThreadSchema = z.object({
  estado: z.enum(['Activo', 'Muerto', 'Reserva'])
});

export const updateFiberThread = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const parsed = updateFiberThreadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: 'Estado de hilo inválido', errors: parsed.error.errors });
      return;
    }

    const thread = await FiberThread.findByPk(id);
    if (!thread) {
      res.status(404).json({ success: false, message: 'Hilo de fibra no encontrado' });
      return;
    }

    thread.estado = parsed.data.estado;
    await thread.save();

    broadcastNetworkChange('ODF_CHANGED', { type: 'thread', id_hilo: thread.id_hilo, estado: thread.estado });

    res.json({
      success: true,
      message: `Hilo #${thread.numero_hilo} actualizado a '${thread.estado}'`,
      data: thread
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updatePonPortSchema = z.object({
  potencia_tx_dbm: z.number().min(-5).max(12).optional(),
  capacidad_maxima: z.number().int().min(16).max(256).optional()
});

export const updatePonPort = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const parsed = updatePonPortSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: 'Parámetros de puerto PON inválidos', errors: parsed.error.errors });
      return;
    }

    const pon = await PonPort.findByPk(id);
    if (!pon) {
      res.status(404).json({ success: false, message: 'Puerto PON no encontrado' });
      return;
    }

    if (parsed.data.potencia_tx_dbm !== undefined) {
      pon.potencia_tx_dbm = parsed.data.potencia_tx_dbm;
    }
    if (parsed.data.capacidad_maxima !== undefined) {
      pon.capacidad_maxima = parsed.data.capacidad_maxima;
    }
    await pon.save();

    broadcastNetworkChange('ODF_CHANGED', { type: 'pon', id_puerto_pon: pon.id_puerto_pon });

    res.json({
      success: true,
      message: `Puerto PON 1/${pon.numero_slot}/${pon.numero_puerto} actualizado correctamente`,
      data: pon
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const assignNapPonSchema = z.object({
  id_puerto_pon: z.string().uuid()
});

export const assignNapToPon = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const parsed = assignNapPonSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: 'ID de puerto PON inválido' });
      return;
    }

    const nap = await NapBox.findByPk(id);
    if (!nap) {
      res.status(404).json({ success: false, message: 'Caja NAP no encontrada' });
      return;
    }

    const pon = await PonPort.findByPk(parsed.data.id_puerto_pon);
    if (!pon) {
      res.status(404).json({ success: false, message: 'Puerto PON destino no encontrado' });
      return;
    }

    nap.id_puerto_pon = pon.id_puerto_pon;
    await nap.save();

    broadcastNetworkChange('ODF_CHANGED', { type: 'nap_pon', id_nap: nap.id_nap, id_puerto_pon: pon.id_puerto_pon });

    res.json({
      success: true,
      message: `Caja ${nap.identificador} vinculada a PON 1/${pon.numero_slot}/${pon.numero_puerto}`,
      data: nap
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
