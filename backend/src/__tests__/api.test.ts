import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';

// Configurar entorno de pruebas antes de importar app
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_gpon_secret_key_for_vitest_only_2026';

// Estado simulado en memoria para probar bloqueo pesimista ACID y 409 Conflict real
const mockPortState: {
  id_puerto: string;
  id_nap: string;
  indice_puerto: number;
  estado: string;
  save: () => Promise<void>;
} = {
  id_puerto: '11111111-1111-4111-8111-111111111111',
  id_nap: '22222222-2222-4222-8222-222222222222',
  indice_puerto: 5,
  estado: 'Libre',
  save: async () => {}
};

let mockClientLinked: any = null;
let lockQueue: Promise<void> = Promise.resolve();

vi.mock('../models', () => {
  const sequelizeMock = {
    authenticate: vi.fn().mockResolvedValue(undefined),
    where: vi.fn(),
    fn: vi.fn(),
    col: vi.fn(),
    transaction: vi.fn(async () => {
      // Simular serialización de bloqueo pesimista LOCK.UPDATE
      let releaseLock!: () => void;
      const prevLock = lockQueue;
      lockQueue = new Promise<void>((res) => {
        releaseLock = res;
      });
      await prevLock;

      return {
        LOCK: { UPDATE: 'UPDATE' },
        commit: vi.fn(async () => releaseLock()),
        rollback: vi.fn(async () => releaseLock())
      };
    })
  };

  return {
    sequelize: sequelizeMock,
    User: { sync: vi.fn().mockResolvedValue(undefined) },
    OdfPanel: { sync: vi.fn().mockResolvedValue(undefined) },
    PonPort: { findOne: vi.fn().mockResolvedValue(null), sync: vi.fn().mockResolvedValue(undefined) },
    FiberThread: { sync: vi.fn().mockResolvedValue(undefined) },
    NapBox: { findOne: vi.fn().mockResolvedValue(null), findByPk: vi.fn().mockResolvedValue(null) },
    NapPort: {
      findByPk: vi.fn(async (id: string) => (id === mockPortState.id_puerto ? mockPortState : null)),
      findOne: vi.fn(async () => mockPortState)
    },
    Client: {
      findOne: vi.fn(async (opts: any) => {
        if (opts?.where?.id_puerto_nap === mockPortState.id_puerto) return mockClientLinked;
        return null;
      }),
      create: vi.fn(async (data: any) => {
        mockClientLinked = { id_cliente: '33333333-3333-4333-8333-333333333333', ...data };
        return mockClientLinked;
      }),
      destroy: vi.fn(async () => {
        mockClientLinked = null;
        return 1;
      })
    },
    PortLog: {
      create: vi.fn(async (data: any) => data),
      findAll: vi.fn(async (opts: any) => {
        // Garantizar que ordena por createdAt (columna real de Sequelize) y no created_at
        expect(opts?.order?.[0]?.[0]).toBe('createdAt');
        return [{ id_log: 'log-1', indice_puerto: 5, accion: 'CAMBIO_ESTADO', createdAt: new Date().toISOString() }];
      }),
      sync: vi.fn().mockResolvedValue(undefined)
    },
    MileageLog: { sync: vi.fn().mockResolvedValue(undefined) },
    InfrastructurePoste: { sync: vi.fn().mockResolvedValue(undefined) },
    InfrastructureMufa: { sync: vi.fn().mockResolvedValue(undefined) },
    InfrastructureRoute: { sync: vi.fn().mockResolvedValue(undefined) },
    InfrastructureGasa: { sync: vi.fn().mockResolvedValue(undefined) }
  };
});

import { app } from '../index';

function signTestToken(rol: 'Admin' | 'Soporte' | 'Tecnico') {
  return jwt.sign(
    {
      id_usuario: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      credencial_acceso: `${rol.toLowerCase()}@gpon.com`,
      rol,
      nombre_completo: `Usuario ${rol}`
    },
    process.env.JWT_SECRET as string,
    { algorithm: 'HS256', expiresIn: '1h' }
  );
}

describe('GPON Backend API - Seguridad, RBAC y Concurrencia ACID', () => {
  beforeEach(() => {
    mockPortState.estado = 'Libre';
    mockClientLinked = null;
  });

  describe('1. Autenticación y Eliminación de Backdoors', () => {
    it('rechaza peticiones sin token con HTTP 401', async () => {
      const res = await request(app).get('/api/v1/naps');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('rechaza el antiguo backdoor demo-jwt-token con HTTP 401', async () => {
      const res = await request(app)
        .get('/api/v1/naps')
        .set('Authorization', 'Bearer demo-jwt-token');
      expect(res.status).toBe(401);
    });

    it('rechaza gpon-auth-token-verified con HTTP 401', async () => {
      const res = await request(app)
        .get('/api/v1/naps')
        .set('Authorization', 'Bearer gpon-auth-token-verified');
      expect(res.status).toBe(401);
    });
  });

  describe('2. RBAC Alineado al Anteproyecto', () => {
    it('permite al Tecnico marcar un puerto como Dañado (200 OK)', async () => {
      const techToken = signTestToken('Tecnico');
      const res = await request(app)
        .patch(`/api/v1/puertos/${mockPortState.id_puerto}/estado`)
        .set('Authorization', `Bearer ${techToken}`)
        .send({ estado: 'Dañado' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(mockPortState.estado).toBe('Dañado');
    });

    it('bloquea al Tecnico al intentar eliminar una caja NAP (403 Forbidden)', async () => {
      const techToken = signTestToken('Tecnico');
      const res = await request(app)
        .delete(`/api/v1/naps/${mockPortState.id_nap}`)
        .set('Authorization', `Bearer ${techToken}`);

      expect(res.status).toBe(403);
    });

    it('bloquea al Tecnico al intentar liberar un puerto ocupado (403 Forbidden)', async () => {
      const techToken = signTestToken('Tecnico');
      const res = await request(app)
        .delete(`/api/v1/puertos/${mockPortState.id_puerto}/liberar`)
        .set('Authorization', `Bearer ${techToken}`);

      expect(res.status).toBe(403);
    });

    it('bloquea al Tecnico al intentar eliminar postes de infraestructura (403 Forbidden)', async () => {
      const techToken = signTestToken('Tecnico');
      const res = await request(app)
        .delete('/api/v1/infra/postes/12345')
        .set('Authorization', `Bearer ${techToken}`);

      expect(res.status).toBe(403);
    });
  });

  describe('3. Integridad ACID y Concurrencia Real (HTTP 409 Conflict)', () => {
    it('ante dos asignaciones simultáneas al mismo puerto, una gana (201) y la otra recibe 409 Conflict', async () => {
      const techToken = signTestToken('Tecnico');
      const soporteToken = signTestToken('Soporte');

      const payload1 = {
        id_puerto: mockPortState.id_puerto,
        numero_cliente: 'CLI-9001',
        nombre_completo: 'María López',
        marca_ont: 'Huawei',
        direccion: 'Calle Hidalgo #12',
        ont_mac: 'AA:BB:CC:DD:EE:01',
        potencia_rx_estimada: -19.2
      };

      const payload2 = {
        id_puerto: mockPortState.id_puerto,
        numero_cliente: 'CLI-9002',
        nombre_completo: 'Pedro Sánchez',
        marca_ont: 'ZTE',
        direccion: 'Calle Juárez #45',
        ont_mac: 'AA:BB:CC:DD:EE:02',
        potencia_rx_estimada: -20.1
      };

      const [res1, res2] = await Promise.all([
        request(app)
          .post('/api/v1/puertos/asignar')
          .set('Authorization', `Bearer ${techToken}`)
          .send(payload1),
        request(app)
          .post('/api/v1/puertos/asignar')
          .set('Authorization', `Bearer ${soporteToken}`)
          .send(payload2)
      ]);

      const statuses = [res1.status, res2.status].sort();
      expect(statuses).toEqual([201, 409]);

      const conflictRes = res1.status === 409 ? res1 : res2;
      expect(conflictRes.body.code).toBe('ERR_PORT_CONCURRENCY_CONFLICT');
    });

    it('rechaza asignar un cliente a un puerto marcado como Dañado con 409 Conflict', async () => {
      mockPortState.estado = 'Dañado';
      const adminToken = signTestToken('Admin');

      const res = await request(app)
        .post('/api/v1/puertos/asignar')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          id_puerto: mockPortState.id_puerto,
          numero_cliente: 'CLI-9003',
          nombre_completo: 'Ana Torres',
          marca_ont: 'V-SOL',
          direccion: 'Av. Central #8',
          ont_mac: 'AA:BB:CC:DD:EE:03'
        });

      expect(res.status).toBe(409);
      expect(res.body.code).toBe('ERR_PORT_CONCURRENCY_CONFLICT');
    });

    it('impide marcar un puerto como Ocupado sin abonado asignado (400 Bad Request)', async () => {
      const soporteToken = signTestToken('Soporte');
      const res = await request(app)
        .patch(`/api/v1/puertos/${mockPortState.id_puerto}/estado`)
        .set('Authorization', `Bearer ${soporteToken}`)
        .send({ estado: 'Ocupado' });

      expect(res.status).toBe(400);
    });

    it('rechaza con 403 cuando un Tecnico intenta cambiar el estado de un puerto Ocupado', async () => {
      mockPortState.estado = 'Ocupado';
      const tecnicoToken = signTestToken('Tecnico');
      const res = await request(app)
        .patch(`/api/v1/puertos/${mockPortState.id_puerto}/estado`)
        .set('Authorization', `Bearer ${tecnicoToken}`)
        .send({ estado: 'Libre' });

      expect(res.status).toBe(403);
    });

    it('exige usar /liberar (409 Conflict) cuando Admin/Soporte intenta cambiar estado de puerto Ocupado', async () => {
      mockPortState.estado = 'Ocupado';
      const soporteToken = signTestToken('Soporte');
      const res = await request(app)
        .patch(`/api/v1/puertos/${mockPortState.id_puerto}/estado`)
        .set('Authorization', `Bearer ${soporteToken}`)
        .send({ estado: 'Libre' });

      expect(res.status).toBe(409);
    });
  });

  describe('4. Bitácora de Auditoría (port_logs)', () => {
    it('devuelve 200 y ordena por createdAt en GET /puertos/:id/logs y GET /naps/:id/logs', async () => {
      const token = signTestToken('Tecnico');
      const portRes = await request(app)
        .get(`/api/v1/puertos/${mockPortState.id_puerto}/logs`)
        .set('Authorization', `Bearer ${token}`);
      expect(portRes.status).toBe(200);
      expect(Array.isArray(portRes.body.data)).toBe(true);

      const napRes = await request(app)
        .get(`/api/v1/naps/${mockPortState.id_nap}/logs`)
        .set('Authorization', `Bearer ${token}`);
      expect(napRes.status).toBe(200);
      expect(Array.isArray(napRes.body.data)).toBe(true);
    });

    it('rechaza con 400 Bad Request si :id no es un UUID válido en /logs', async () => {
      const token = signTestToken('Soporte');
      const res = await request(app)
        .get('/api/v1/naps/no-es-uuid/logs')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(400);
    });
  });
});
