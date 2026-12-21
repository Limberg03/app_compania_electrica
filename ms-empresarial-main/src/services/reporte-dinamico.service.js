const XLSX = require('xlsx');
const PDFDocument = require('pdfkit');
const geminiService = require('./gemini.service');

const CATALOGO = {
  expedientes: {
    label: 'Expedientes de Fraude',
    columnas: {
      codigoExpediente: 'Código',
      numero_cuenta: 'N° Cuenta',
      nombre_cliente: 'Cliente',
      direccion: 'Dirección',
      sector: 'Sector',
      tipo_irregularidad: 'Irregularidad',
      estado: 'Estado',
      prioridad: 'Prioridad',
      tecnico_asignado: 'Técnico',
      energia_sustraida_kwh: 'Energía (kWh)',
      monto_recuperar: 'Monto ($)',
      fecha_apertura: 'Apertura',
      fecha_inspeccion: 'Inspección',
      fecha_cierre: 'Cierre',
      observaciones: 'Observaciones',
    },
    defaultColumnas: [
      'codigoExpediente',
      'numero_cuenta',
      'nombre_cliente',
      'tipo_irregularidad',
      'estado',
      'prioridad',
      'tecnico_asignado',
      'monto_recuperar',
    ],
    ordenables: ['createdAt', 'fecha_apertura', 'monto_recuperar', 'energia_sustraida_kwh', 'estado', 'prioridad'],
  },
  cuentas_sospechosas: {
    label: 'Cuentas Sospechosas',
    columnas: {
      numero_cuenta: 'N° Cuenta',
      codigoMedidor: 'Medidor',
      nombre_cliente: 'Cliente',
      direccion: 'Dirección',
      sector: 'Sector',
      circuito: 'Circuito',
      nivel_riesgo: 'Riesgo',
      consumo_promedio: 'Cons. Prom (kWh)',
      consumo_actual: 'Cons. Actual (kWh)',
      variacion_porcentual: 'Variación (%)',
      desequilibrio_fase: 'Desequilibrio',
      factor_desequilibrio: 'Factor Deseq.',
      estado: 'Estado',
      createdAt: 'Fecha Detección',
    },
    defaultColumnas: [
      'numero_cuenta',
      'nombre_cliente',
      'sector',
      'nivel_riesgo',
      'consumo_promedio',
      'consumo_actual',
      'variacion_porcentual',
      'estado',
    ],
    ordenables: ['createdAt', 'consumo_actual', 'variacion_porcentual', 'factor_desequilibrio', 'nivel_riesgo'],
  },
  clientes: {
    label: 'Directorio de Clientes',
    columnas: {
      id: 'ID',
      nombre: 'Nombre',
      cedula: 'Cédula / Cuenta',
      direccion: 'Dirección',
      medidores_codigos: 'Medidores',
      total_medidores: 'Cant. Medidores',
    },
    defaultColumnas: ['id', 'nombre', 'cedula', 'direccion', 'medidores_codigos'],
    ordenables: ['id', 'nombre', 'cedula'],
  },
  medidores: {
    label: 'Directorio de Medidores',
    columnas: {
      id: 'ID',
      codigo: 'Código Medidor',
      tipo: 'Tipo',
      estado: 'Estado',
      cliente_nombre: 'Cliente',
      cliente_cedula: 'Cédula Cliente',
      cliente_direccion: 'Dirección',
    },
    defaultColumnas: ['codigo', 'tipo', 'estado', 'cliente_nombre', 'cliente_direccion'],
    ordenables: ['id', 'codigo', 'estado', 'tipo'],
  },
};

function formatearValor(valor) {
  if (valor === null || valor === undefined) return '—';
  if (valor instanceof Date) return valor.toISOString().slice(0, 10);
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
  if (typeof valor === 'number') {
    return Number.isInteger(valor) ? String(valor) : valor.toFixed(2);
  }
  return String(valor);
}

async function consultarEntidad(prisma, entidad, filtros, orden, limite) {
  const take = Math.min(Math.max(parseInt(limite, 10) || 200, 1), 1000);
  const cfg = CATALOGO[entidad];
  const campoOrden = cfg.ordenables.includes(orden?.campo) ? orden.campo : cfg.ordenables[0];
  const dirOrden = orden?.direccion === 'asc' ? 'asc' : 'desc';
  const orderBy = { [campoOrden]: dirOrden };

  const f = filtros || {};

  if (entidad === 'expedientes') {
    const where = {};
    if (f.estado) where.estado = String(f.estado).toUpperCase();
    if (f.prioridad) where.prioridad = String(f.prioridad).toUpperCase();
    if (f.tipo_irregularidad) where.tipo_irregularidad = String(f.tipo_irregularidad).toUpperCase();
    if (f.tecnico_asignado) where.tecnico_asignado = { contains: String(f.tecnico_asignado), mode: 'insensitive' };
    if (f.sector) where.sector = { contains: String(f.sector), mode: 'insensitive' };
    if (f.monto_minimo != null && !Number.isNaN(Number(f.monto_minimo))) {
      where.monto_recuperar = { gte: Number(f.monto_minimo) };
    }
    if (f.fecha_desde || f.fecha_hasta) {
      where.fecha_apertura = {};
      if (f.fecha_desde) where.fecha_apertura.gte = new Date(f.fecha_desde);
      if (f.fecha_hasta) {
        const hasta = new Date(f.fecha_hasta);
        hasta.setHours(23, 59, 59, 999);
        where.fecha_apertura.lte = hasta;
      }
    }
    if (f.busqueda) {
      where.OR = [
        { codigoExpediente: { contains: f.busqueda, mode: 'insensitive' } },
        { numero_cuenta: { contains: f.busqueda, mode: 'insensitive' } },
        { nombre_cliente: { contains: f.busqueda, mode: 'insensitive' } },
      ];
    }
    return prisma.expediente.findMany({ where, orderBy, take });
  }

  if (entidad === 'cuentas_sospechosas') {
    const where = {};
    if (f.estado) where.estado = String(f.estado).toUpperCase();
    if (f.nivel_riesgo) where.nivel_riesgo = String(f.nivel_riesgo).toUpperCase();
    if (f.sector) where.sector = { contains: String(f.sector), mode: 'insensitive' };
    if (typeof f.desequilibrio_fase === 'boolean') where.desequilibrio_fase = f.desequilibrio_fase;
    if (f.fecha_desde || f.fecha_hasta) {
      where.createdAt = {};
      if (f.fecha_desde) where.createdAt.gte = new Date(f.fecha_desde);
      if (f.fecha_hasta) {
        const hasta = new Date(f.fecha_hasta);
        hasta.setHours(23, 59, 59, 999);
        where.createdAt.lte = hasta;
      }
    }
    if (f.busqueda) {
      where.OR = [
        { numero_cuenta: { contains: f.busqueda, mode: 'insensitive' } },
        { nombre_cliente: { contains: f.busqueda, mode: 'insensitive' } },
        { direccion: { contains: f.busqueda, mode: 'insensitive' } },
      ];
    }
    return prisma.cuentaSospechosa.findMany({ where, orderBy, take });
  }

  if (entidad === 'clientes') {
    const where = {};
    if (f.busqueda) {
      where.OR = [
        { nombre: { contains: f.busqueda, mode: 'insensitive' } },
        { cedula: { contains: f.busqueda, mode: 'insensitive' } },
        { direccion: { contains: f.busqueda, mode: 'insensitive' } },
      ];
    }
    const rows = await prisma.cliente.findMany({ where, include: { medidores: true }, orderBy, take });
    return rows.map((c) => ({
      ...c,
      medidores_codigos: c.medidores.map((m) => `${m.codigo} (${m.estado || 'N/A'})`).join(', '),
      total_medidores: c.medidores.length,
    }));
  }

  if (entidad === 'medidores') {
    const where = {};
    if (f.estado) where.estado = { equals: String(f.estado), mode: 'insensitive' };
    if (f.busqueda) {
      where.OR = [
        { codigo: { contains: f.busqueda, mode: 'insensitive' } },
        { tipo: { contains: f.busqueda, mode: 'insensitive' } },
        { cliente: { nombre: { contains: f.busqueda, mode: 'insensitive' } } },
      ];
    }
    const rows = await prisma.medidor.findMany({ where, include: { cliente: true }, orderBy, take });
    return rows.map((m) => ({
      ...m,
      cliente_nombre: m.cliente?.nombre || 'Sin asignar',
      cliente_cedula: m.cliente?.cedula || '—',
      cliente_direccion: m.cliente?.direccion || '—',
    }));
  }

  return [];
}

function construirExcel(titulo, columnas, etiquetas, filas) {
  const data = filas.map((row) => {
    const obj = {};
    for (const col of columnas) {
      obj[etiquetas[col]] = formatearValor(row[col]);
    }
    return obj;
  });

  const ws = XLSX.utils.json_to_sheet(data.length ? data : [Object.fromEntries(columnas.map((c) => [etiquetas[c], 'Sin registros']))]);
  ws['!cols'] = columnas.map((c) => ({ wch: Math.max(etiquetas[c].length + 4, 16) }));

  const wb = XLSX.utils.book_new();
  const sheetName = titulo.replace(/[\\/?*[\]:]/g, '').slice(0, 30) || 'Reporte';
  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  return buffer.toString('base64');
}

function construirPDF(titulo, columnas, etiquetas, filas, resumenCriterios) {
  return new Promise((resolve, reject) => {
    const landscape = columnas.length > 5;
    const doc = new PDFDocument({
      size: 'A4',
      layout: landscape ? 'landscape' : 'portrait',
      margin: 36,
    });

    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks).toString('base64')));
    doc.on('error', reject);

    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const startX = doc.page.margins.left;

    // Encabezado
    doc.fillColor('#0b1121').fontSize(15).font('Helvetica-Bold').text('COMPAÑÍA ELÉCTRICA LOS TRES', startX, 32);
    doc.fillColor('#d97706').fontSize(12).font('Helvetica-Bold').text(titulo, startX, 52);
    doc.fillColor('#4b5563').fontSize(8.5).font('Helvetica')
      .text(`Generado: ${new Date().toLocaleString('es-BO')}  |  Registros: ${filas.length}  |  Criterios: ${resumenCriterios}`, startX, 70, { width: pageWidth });

    let y = 92;
    const colWidth = pageWidth / columnas.length;
    const rowHeight = 20;

    const dibujarCabeceraTabla = () => {
      doc.rect(startX, y, pageWidth, rowHeight).fill('#1e293b');
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8);
      columnas.forEach((col, i) => {
        doc.text(etiquetas[col], startX + i * colWidth + 4, y + 6, {
          width: colWidth - 8,
          ellipsis: true,
          lineBreak: false,
        });
      });
      y += rowHeight;
    };

    dibujarCabeceraTabla();

    if (filas.length === 0) {
      doc.fillColor('#6b7280').font('Helvetica-Oblique').fontSize(10)
        .text('No se encontraron registros para los criterios seleccionados.', startX, y + 14);
    } else {
      filas.forEach((row, idx) => {
        if (y + rowHeight > doc.page.height - 40) {
          doc.addPage();
          y = 36;
          dibujarCabeceraTabla();
        }
        if (idx % 2 === 1) {
          doc.rect(startX, y, pageWidth, rowHeight).fill('#f8fafc');
        }
        doc.fillColor('#111827').font('Helvetica').fontSize(7.5);
        columnas.forEach((col, i) => {
          doc.text(formatearValor(row[col]), startX + i * colWidth + 4, y + 6, {
            width: colWidth - 8,
            ellipsis: true,
            lineBreak: false,
          });
        });
        y += rowHeight;
      });
    }

    doc.end();
  });
}

async function generarReporteDinamico(prisma, input) {
  let specIA = {};

  if (input.prompt && input.prompt.trim()) {
    const catalogoParaIA = Object.fromEntries(
      Object.entries(CATALOGO).map(([k, v]) => [k, Object.keys(v.columnas)])
    );
    specIA = await geminiService.interpretarPromptReporte(input.prompt.trim(), catalogoParaIA);
  }

  const entidad = CATALOGO[input.entidad] ? input.entidad : (CATALOGO[specIA.entidad] ? specIA.entidad : 'expedientes');
  const cfg = CATALOGO[entidad];

  // Columnas: prioridad manual -> IA -> default
  const columnasSolicitadas =
    input.columnas && input.columnas.length > 0
      ? input.columnas
      : (Array.isArray(specIA.columnas) && specIA.columnas.length > 0 ? specIA.columnas : cfg.defaultColumnas);

  const columnasValidas = columnasSolicitadas.filter((c) => cfg.columnas[c]);
  const columnas = columnasValidas.length > 0 ? columnasValidas : cfg.defaultColumnas;

  // Filtros: combinar IA + filtros manuales
  let filtrosManuales = {};
  if (input.filtrosJson) {
    try {
      filtrosManuales = JSON.parse(input.filtrosJson);
    } catch {
      filtrosManuales = {};
    }
  }
  const filtros = { ...(specIA.filtros || {}), ...filtrosManuales };
  Object.keys(filtros).forEach((k) => {
    if (filtros[k] === '' || filtros[k] === null || filtros[k] === undefined) delete filtros[k];
  });

  const orden = {
    campo: input.ordenCampo || specIA.orden?.campo || cfg.ordenables[0],
    direccion: input.ordenDireccion || specIA.orden?.direccion || 'desc',
  };

  const formatoRaw = (input.formato || specIA.formato || 'pdf').toLowerCase();
  const formato = formatoRaw === 'excel' || formatoRaw === 'xlsx' ? 'xlsx' : 'pdf';
  const titulo = input.titulo || specIA.titulo || `Reporte Dinámico — ${cfg.label}`;

  const filas = await consultarEntidad(prisma, entidad, filtros, orden, input.limite || specIA.limite);

  const criteriosActivos = Object.entries(filtros).map(([k, v]) => `${k}=${v}`);
  const resumenCriterios = criteriosActivos.length ? criteriosActivos.join(', ') : 'Sin filtros (todos los registros)';

  const contenidoBase64 =
    formato === 'xlsx'
      ? construirExcel(titulo, columnas, cfg.columnas, filas)
      : await construirPDF(titulo, columnas, cfg.columnas, filas, resumenCriterios);

  const timestamp = new Date().toISOString().slice(0, 10);
  const nombreArchivo = `reporte_${entidad}_${timestamp}.${formato}`;
  const mimeType =
    formato === 'xlsx'
      ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      : 'application/pdf';

  return {
    titulo,
    nombreArchivo,
    mimeType,
    contenidoBase64,
    entidad,
    columnasUsadas: columnas.map((c) => cfg.columnas[c]),
    totalRegistros: filas.length,
    resumenCriterios,
  };
}

module.exports = { generarReporteDinamico, CATALOGO };