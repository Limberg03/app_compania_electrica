require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('⚡ Iniciando poblado de Hurtos, Expedientes y Bitácoras...');

  // 1. Obtener un usuario administrativo existente
  const admin = await prisma.usuarioAdministrativo.findFirst();
  if (!admin) {
    throw new Error('No hay usuarios administrativos. Ejecuta primero: node prisma/seed.js');
  }

  // 2. Obtener algunos medidores existentes (opcional, para vincular)
  const medidores = await prisma.medidor.findMany({ take: 10 });

  // 3. Crear un Reporte Excel de prueba
  const reporte = await prisma.reporteExcel.create({
    data: {
      nombreArchivo: 'auditoria_consumos_dic_2026.xlsx',
      usuarioId: admin.id,
      estado: 'PROCESADO',
      total_registros: 420,
      registros_sospechosos: 10,
      periodo: '2026-12',
    },
  });

  // 4. Datos variados para Cuentas Sospechosas y Expedientes
  const casos = [
    {
      codigoExpediente: 'EXP-2026-001',
      numero_cuenta: 'CTA-100201',
      nombre_cliente: 'Comercializadora Norte S.R.L.',
      direccion: 'Av. Cristo Redentor Km 5',
      sector: 'Norte',
      circuito: 'CIR-N01',
      nivel_riesgo: 'CRITICO',
      consumo_promedio: 1850.5,
      consumo_actual: 410.0,
      variacion_porcentual: -77.8,
      desequilibrio_fase: true,
      factor_desequilibrio: 0.42,
      motivoAnomalia: 'Caída abrupta de consumo con desequilibrio severo en fase B',
      estadoCuenta: 'EXPEDIENTE_CREADO',
      estadoExp: 'ABIERTO',
      prioridad: 'URGENTE',
      tipo_irregularidad: 'Bypass directo',
      tecnico_asignado: 'Carlos Mendoza',
      energia_sustraida_kwh: 4820.5,
      monto_recuperar: 6250.0,
      diasAtras: 18,
      observaciones: 'Se requiere inspección con orden judicial y patrulla.',
    },
    {
      codigoExpediente: 'EXP-2026-002',
      numero_cuenta: 'CTA-100202',
      nombre_cliente: 'Taller Mecánico El Rayo',
      direccion: 'Calle Warnes #450',
      sector: 'Centro',
      circuito: 'CIR-C04',
      nivel_riesgo: 'CRITICO',
      consumo_promedio: 1320.0,
      consumo_actual: 295.0,
      variacion_porcentual: -77.6,
      desequilibrio_fase: true,
      factor_desequilibrio: 0.38,
      motivoAnomalia: 'Posible intervención en bornera de medidor trifásico',
      estadoCuenta: 'EXPEDIENTE_CREADO',
      estadoExp: 'EN_PROCESO',
      prioridad: 'URGENTE',
      tipo_irregularidad: 'Medidor manipulado',
      tecnico_asignado: 'Luis Fernando Rojas',
      energia_sustraida_kwh: 3910.0,
      monto_recuperar: 5120.75,
      diasAtras: 14,
      observaciones: 'Técnico en sitio tomando lecturas de pinza amperimétrica.',
    },
    {
      codigoExpediente: 'EXP-2026-003',
      numero_cuenta: 'CTA-100203',
      nombre_cliente: 'Panadería La Espiga Dorada',
      direccion: 'Av. Santos Dumont #1280',
      sector: 'Sur',
      circuito: 'CIR-S02',
      nivel_riesgo: 'ALTO',
      consumo_promedio: 980.0,
      consumo_actual: 360.0,
      variacion_porcentual: -63.2,
      desequilibrio_fase: true,
      factor_desequilibrio: 0.29,
      motivoAnomalia: 'Descenso sostenido en horario nocturno de producción',
      estadoCuenta: 'EXPEDIENTE_CREADO',
      estadoExp: 'ABIERTO',
      prioridad: 'ALTA',
      tipo_irregularidad: 'Conexión clandestina',
      tecnico_asignado: 'Ana María Quispe',
      energia_sustraida_kwh: 2740.0,
      monto_recuperar: 3580.4,
      diasAtras: 11,
      observaciones: 'Pendiente verificación de acometida subterránea.',
    },
    {
      codigoExpediente: 'EXP-2026-004',
      numero_cuenta: 'CTA-100204',
      nombre_cliente: 'Frigorífico Los Andes',
      direccion: 'Parque Industrial Mz 14',
      sector: 'Este',
      circuito: 'CIR-E07',
      nivel_riesgo: 'CRITICO',
      consumo_promedio: 3400.0,
      consumo_actual: 1150.0,
      variacion_porcentual: -66.1,
      desequilibrio_fase: true,
      factor_desequilibrio: 0.45,
      motivoAnomalia: 'Desfase en transformador de corriente',
      estadoCuenta: 'EXPEDIENTE_CREADO',
      estadoExp: 'CONFIRMADO',
      prioridad: 'URGENTE',
      tipo_irregularidad: 'Puente en bornera',
      tecnico_asignado: 'Carlos Mendoza',
      energia_sustraida_kwh: 7450.0,
      monto_recuperar: 9840.0,
      diasAtras: 9,
      observaciones: 'Irregularidad confirmada con acta firmada y fotos.',
    },
    {
      codigoExpediente: 'EXP-2026-005',
      numero_cuenta: 'CTA-100205',
      nombre_cliente: 'Restaurante Sabores del Oriente',
      direccion: 'Av. Busch #890',
      sector: 'Oeste',
      circuito: 'CIR-O03',
      nivel_riesgo: 'ALTO',
      consumo_promedio: 760.0,
      consumo_actual: 310.0,
      variacion_porcentual: -59.2,
      desequilibrio_fase: false,
      factor_desequilibrio: 0.08,
      motivoAnomalia: 'Consumo atípico comparado con meses anteriores',
      estadoCuenta: 'EXPEDIENTE_CREADO',
      estadoExp: 'EN_PROCESO',
      prioridad: 'ALTA',
      tipo_irregularidad: 'Sello roto',
      tecnico_asignado: 'Ana María Quispe',
      energia_sustraida_kwh: 1850.0,
      monto_recuperar: 2410.5,
      diasAtras: 7,
      observaciones: 'Se programó cambio de medidor y auditoría.',
    },
    {
      codigoExpediente: 'EXP-2026-006',
      numero_cuenta: 'CTA-100206',
      nombre_cliente: 'Ferretería Industrial Sur',
      direccion: 'Av. Doble Vía La Guardia Km 7',
      sector: 'Sur',
      circuito: 'CIR-S05',
      nivel_riesgo: 'ALTO',
      consumo_promedio: 1120.0,
      consumo_actual: 490.0,
      variacion_porcentual: -56.2,
      desequilibrio_fase: true,
      factor_desequilibrio: 0.31,
      motivoAnomalia: 'Desequilibrio de fase recurrente en picos de demanda',
      estadoCuenta: 'EXPEDIENTE_CREADO',
      estadoExp: 'ABIERTO',
      prioridad: 'MEDIA',
      tipo_irregularidad: 'Derivación antes del medidor',
      tecnico_asignado: 'Luis Fernando Rojas',
      energia_sustraida_kwh: 2100.0,
      monto_recuperar: 2790.0,
      diasAtras: 5,
      observaciones: 'Asignado para ronda de inspección matutina.',
    },
    {
      codigoExpediente: 'EXP-2026-007',
      numero_cuenta: 'CTA-100207',
      nombre_cliente: 'Lavadero Express 24h',
      direccion: 'Av. Banzer #3100',
      sector: 'Norte',
      circuito: 'CIR-N03',
      nivel_riesgo: 'MEDIO',
      consumo_promedio: 540.0,
      consumo_actual: 260.0,
      variacion_porcentual: -51.8,
      desequilibrio_fase: false,
      factor_desequilibrio: 0.05,
      motivoAnomalia: 'Lectura estancada dos periodos consecutivos',
      estadoCuenta: 'EXPEDIENTE_CREADO',
      estadoExp: 'CERRADO',
      prioridad: 'MEDIA',
      tipo_irregularidad: 'Medidor frenado',
      tecnico_asignado: 'Carlos Mendoza',
      energia_sustraida_kwh: 1290.0,
      monto_recuperar: 1680.25,
      diasAtras: 22,
      observaciones: 'Medidor reemplazado y monto facturado en convenio.',
    },
    {
      codigoExpediente: 'EXP-2026-008',
      numero_cuenta: 'CTA-100208',
      nombre_cliente: 'Imprenta Gráfica Moderna',
      direccion: 'Calle Libertad #620',
      sector: 'Centro',
      circuito: 'CIR-C01',
      nivel_riesgo: 'ALTO',
      consumo_promedio: 890.0,
      consumo_actual: 340.0,
      variacion_porcentual: -61.8,
      desequilibrio_fase: true,
      factor_desequilibrio: 0.27,
      motivoAnomalia: 'Variación brusca sin reporte de cierre temporal',
      estadoCuenta: 'EXPEDIENTE_CREADO',
      estadoExp: 'EN_PROCESO',
      prioridad: 'ALTA',
      tipo_irregularidad: 'Bypass directo',
      tecnico_asignado: 'Jorge Paredes',
      energia_sustraida_kwh: 2320.0,
      monto_recuperar: 3150.0,
      diasAtras: 3,
      observaciones: 'En espera de informe técnico fotográfico.',
    },
  ];

  const ahora = new Date();

  for (let i = 0; i < casos.length; i++) {
    const c = casos[i];
    const medidor = medidores[i] || null;
    const fechaApertura = new Date(ahora.getTime() - c.diasAtras * 24 * 60 * 60 * 1000);
    const fechaCierre = c.estadoExp === 'CERRADO'
      ? new Date(ahora.getTime() - 2 * 24 * 60 * 60 * 1000)
      : null;

    const cuenta = await prisma.cuentaSospechosa.create({
      data: {
        reporteId: reporte.id,
        codigoMedidor: medidor ? medidor.codigo : `MED-SIM-${100 + i}`,
        motivoAnomalia: c.motivoAnomalia,
        estado: c.estadoCuenta,
        numero_cuenta: c.numero_cuenta,
        nombre_cliente: c.nombre_cliente,
        direccion: c.direccion,
        sector: c.sector,
        circuito: c.circuito,
        nivel_riesgo: c.nivel_riesgo,
        consumo_promedio: c.consumo_promedio,
        consumo_actual: c.consumo_actual,
        variacion_porcentual: c.variacion_porcentual,
        desequilibrio_fase: c.desequilibrio_fase,
        factor_desequilibrio: c.factor_desequilibrio,
      },
    });

    const expediente = await prisma.expediente.upsert({
      where: { codigoExpediente: c.codigoExpediente },
      update: {},
      create: {
        codigoExpediente: c.codigoExpediente,
        estado: c.estadoExp,
        medidorId: medidor ? medidor.id : null,
        usuarioId: admin.id,
        cuentaId: cuenta.id,
        numero_cuenta: c.numero_cuenta,
        nombre_cliente: c.nombre_cliente,
        direccion: c.direccion,
        sector: c.sector,
        tipo_irregularidad: c.tipo_irregularidad,
        prioridad: c.prioridad,
        fecha_apertura: fechaApertura,
        fecha_cierre: fechaCierre,
        tecnico_asignado: c.tecnico_asignado,
        observaciones: c.observaciones,
        energia_sustraida_kwh: c.energia_sustraida_kwh,
        monto_recuperar: c.monto_recuperar,
        coordenadas_lat: -17.7833 + i * 0.004,
        coordenadas_lng: -63.1821 - i * 0.003,
      },
    });

    await prisma.bitacoraExpediente.create({
      data: {
        expedienteId: expediente.id,
        accion: 'APERTURA_EXPEDIENTE',
        detalles: `Expediente creado y asignado a ${c.tecnico_asignado}. ${c.observaciones}`,
        usuario: admin.nombre,
      },
    });
  }

  console.log('✅ Reporte Excel, 8 Cuentas Sospechosas, 8 Expedientes y Bitácoras creados.');
}

main()
  .catch((e) => {
    console.error('❌ Error poblando datos de hurtos:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });