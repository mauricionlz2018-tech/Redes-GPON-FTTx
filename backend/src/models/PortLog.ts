import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

export type PortLogAction = 'ASIGNACION' | 'LIBERACION' | 'CAMBIO_ESTADO';

export interface PortLogAttributes {
  id_log: string;
  id_puerto: string;
  id_nap: string;
  indice_puerto: number;
  accion: PortLogAction;
  estado_anterior: string;
  estado_nuevo: string;
  numero_cliente?: string | null;
  nombre_cliente?: string | null;
  usuario_responsable?: string | null;
  detalle?: string | null;
  createdAt?: Date;
}

export interface PortLogCreationAttributes extends Optional<PortLogAttributes, 'id_log'> {}

export class PortLog extends Model<PortLogAttributes, PortLogCreationAttributes> implements PortLogAttributes {
  public declare id_log: string;
  public declare id_puerto: string;
  public declare id_nap: string;
  public declare indice_puerto: number;
  public declare accion: PortLogAction;
  public declare estado_anterior: string;
  public declare estado_nuevo: string;
  public declare numero_cliente?: string | null;
  public declare nombre_cliente?: string | null;
  public declare usuario_responsable?: string | null;
  public declare detalle?: string | null;
  public declare readonly createdAt: Date;
}

PortLog.init(
  {
    id_log: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    id_puerto: {
      type: DataTypes.UUID,
      allowNull: false
    },
    id_nap: {
      type: DataTypes.UUID,
      allowNull: false
    },
    indice_puerto: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    accion: {
      type: DataTypes.ENUM('ASIGNACION', 'LIBERACION', 'CAMBIO_ESTADO'),
      allowNull: false
    },
    estado_anterior: {
      type: DataTypes.STRING(40),
      allowNull: false
    },
    estado_nuevo: {
      type: DataTypes.STRING(40),
      allowNull: false
    },
    numero_cliente: {
      type: DataTypes.STRING(50),
      allowNull: true
    },
    nombre_cliente: {
      type: DataTypes.STRING(150),
      allowNull: true
    },
    usuario_responsable: {
      type: DataTypes.STRING(150),
      allowNull: true
    },
    detalle: {
      type: DataTypes.STRING(255),
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'port_logs',
    timestamps: true,
    updatedAt: false
  }
);
