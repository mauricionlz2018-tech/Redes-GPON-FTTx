import { sequelize } from '../config/database';
import { User } from './User';
import { OdfPanel } from './OdfPanel';
import { PonPort } from './PonPort';
import { FiberThread } from './FiberThread';
import { NapBox } from './NapBox';
import { NapPort } from './NapPort';
import { Client } from './Client';
import { MileageLog } from './MileageLog';
import { InfrastructurePoste } from './InfrastructurePoste';
import { InfrastructureMufa } from './InfrastructureMufa';
import { InfrastructureRoute } from './InfrastructureRoute';
import { InfrastructureGasa } from './InfrastructureGasa';
import { PortLog } from './PortLog';

// Relaciones ODF -> PON Ports
OdfPanel.hasMany(PonPort, { foreignKey: 'id_odf', as: 'puertos_pon', onDelete: 'CASCADE' });
PonPort.belongsTo(OdfPanel, { foreignKey: 'id_odf', as: 'odf' });

// Relaciones ODF -> Hilos de fibra
OdfPanel.hasMany(FiberThread, { foreignKey: 'id_odf_origen', as: 'hilos_fibra', onDelete: 'CASCADE' });
FiberThread.belongsTo(OdfPanel, { foreignKey: 'id_odf_origen', as: 'odf' });

// Relaciones PON Port -> NAP Boxes
PonPort.hasMany(NapBox, { foreignKey: 'id_puerto_pon', as: 'cajas_nap', onDelete: 'RESTRICT' });
NapBox.belongsTo(PonPort, { foreignKey: 'id_puerto_pon', as: 'puerto_pon' });

// Relaciones NAP Box -> NAP Ports
NapBox.hasMany(NapPort, { foreignKey: 'id_nap', as: 'puertos', onDelete: 'CASCADE' });
NapPort.belongsTo(NapBox, { foreignKey: 'id_nap', as: 'caja_nap' });

// Relaciones NAP Port <-> Client (1 a 1 estricta; allowNull: false en Client)
NapPort.hasOne(Client, { foreignKey: 'id_puerto_nap', as: 'cliente', onDelete: 'CASCADE' });
Client.belongsTo(NapPort, { foreignKey: 'id_puerto_nap', as: 'puerto_nap' });

// Sincronizar tablas núcleo y secundarias de forma ordenada y segura
(async () => {
  const coreModels = [User, OdfPanel, PonPort, FiberThread, NapBox, NapPort, Client];
  for (const model of coreModels) {
    try {
      await model.sync({ alter: false });
    } catch (err: any) {
      console.warn(`Aviso: sincronización de tabla ${model.tableName} diferida:`, err?.message);
    }
  }
  const secondaryModels = [
    MileageLog,
    InfrastructurePoste,
    InfrastructureMufa,
    InfrastructureRoute,
    InfrastructureGasa,
    PortLog
  ];
  for (const model of secondaryModels) {
    try {
      await model.sync({ alter: false });
    } catch (err: any) {
      console.warn(`Aviso: sincronización de tabla ${model.tableName} diferida:`, err?.message);
    }
  }
})();

export {
  sequelize,
  User,
  OdfPanel,
  PonPort,
  FiberThread,
  NapBox,
  NapPort,
  Client,
  MileageLog,
  InfrastructurePoste,
  InfrastructureMufa,
  InfrastructureRoute,
  InfrastructureGasa,
  PortLog
};


