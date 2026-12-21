const { GoogleGenAI } = require('@google/genai');

class GeminiService {
  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY;
    this.model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    this.client = this.apiKey ? new GoogleGenAI({ apiKey: this.apiKey }) : null;
  }

  _ensureClient() {
    if (!this.client) {
      throw new Error('GEMINI_API_KEY no está configurada en ms-empresarial-main.');
    }
    return this.client;
  }

  async _generate(systemInstruction, userPrompt) {
    const ai = this._ensureClient();
    const response = await ai.models.generateContent({
      model: this.model,
      contents: userPrompt,
      config: {
        systemInstruction,
      },
    });
    return response.text?.trim() || 'No se generó respuesta.';
  }

  async responderCopiloto(pregunta, contextoBD) {
    const systemInstruction = `
Eres el Copiloto Inteligente del ERP de la Compañía Eléctrica "Los Tres".
Reglas estrictas:
- Responde únicamente con base en el contexto JSON proporcionado de la base de datos.
- Si un dato no existe en el contexto, indícalo claramente sin inventar cifras ni nombres.
- Responde en español, de forma ejecutiva, clara y estructurada.
    `.trim();

    const userPrompt = `
Contexto actual de la base de datos:
${JSON.stringify(contextoBD, null, 2)}

Pregunta del usuario:
${pregunta}
    `.trim();

    return this._generate(systemInstruction, userPrompt);
  }

  async redactarDocumentoExpediente(expediente, tipoDocumento = 'Acta de Infracción') {
    const systemInstruction = `
Eres un especialista técnico-legal de la Compañía Eléctrica "Los Tres" en Bolivia.
Redacta documentos formales, profesionales y listos para revisión jurídica con base exclusiva en los datos del expediente.
Estructura el documento con: Encabezado institucional, Datos del Suministro, Antecedentes y Hallazgos Técnicos, Cuantificación (si aplica), Fundamento y Conclusiones/Recomendaciones, y Espacio para Firmas.
No inventes fechas, montos ni lecturas que no figuren en los datos; si un dato falta, indícalo como "[Pendiente de registro]".
    `.trim();

    const datosExpediente = {
      tipoDocumento,
      codigo: expediente.codigoExpediente,
      estado: expediente.estado,
      prioridad: expediente.prioridad,
      tipo_irregularidad: expediente.tipo_irregularidad,
      fecha_apertura: expediente.fecha_apertura,
      fecha_inspeccion: expediente.fecha_inspeccion,
      cliente: expediente.nombre_cliente,
      numero_cuenta: expediente.numero_cuenta,
      direccion: expediente.direccion,
      sector: expediente.sector,
      tecnico_asignado: expediente.tecnico_asignado,
      energia_sustraida_kwh: expediente.energia_sustraida_kwh,
      monto_recuperar: expediente.monto_recuperar,
      observaciones: expediente.observaciones,
      analisis_tecnico: expediente.cuenta
        ? {
            nivel_riesgo: expediente.cuenta.nivel_riesgo,
            consumo_promedio_kwh: expediente.cuenta.consumo_promedio,
            consumo_actual_kwh: expediente.cuenta.consumo_actual,
            variacion_porcentual: expediente.cuenta.variacion_porcentual,
            desequilibrio_fase: expediente.cuenta.desequilibrio_fase,
            factor_desequilibrio: expediente.cuenta.factor_desequilibrio,
          }
        : null,
      bitacora: (expediente.bitacoras || []).map((b) => ({
        fecha: b.fechaRegistro,
        accion: b.accion,
        detalles: b.detalles,
        usuario: b.usuario,
      })),
    };

    const userPrompt = `Redacta un documento formal de tipo "${tipoDocumento}" usando los siguientes datos del expediente:\n\n${JSON.stringify(datosExpediente, null, 2)}`;
    return this._generate(systemInstruction, userPrompt);
  }

  async interpretarPromptReporte(promptUsuario, catalogoEntidades) {
    const ai = this._ensureClient();

    const systemInstruction = `
Eres un traductor de solicitudes de reportes empresariales para la Compañía Eléctrica "Los Tres".
Debes convertir la solicitud del usuario (en español) en un objeto JSON estricto que describa el reporte a generar.

Catálogo permitido de entidades y columnas (USA ÚNICAMENTE ESTOS NOMBRES EXACTOS):
${JSON.stringify(catalogoEntidades, null, 2)}

Devuelve EXCLUSIVAMENTE un JSON válido con esta estructura:
{
  "titulo": "Título descriptivo y formal del reporte",
  "entidad": "expedientes | cuentas_sospechosas | clientes | medidores",
  "columnas": ["col1", "col2"],
  "filtros": {
    "estado": null,
    "prioridad": null,
    "nivel_riesgo": null,
    "tipo_irregularidad": null,
    "tecnico_asignado": null,
    "sector": null,
    "desequilibrio_fase": null,
    "busqueda": null,
    "fecha_desde": null,
    "fecha_hasta": null,
    "monto_minimo": null
  },
  "orden": {
    "campo": "createdAt",
    "direccion": "desc"
  },
  "limite": 200,
  "formato": "pdf | xlsx | null"
}

Reglas:
- Si el usuario no especifica entidad, elige la más lógica según lo que pide (por defecto "expedientes").
- Si el usuario especifica columnas, incluye SOLO esas columnas usando sus claves exactas del catálogo. Si no especifica, elige entre 5 y 7 columnas relevantes.
- Usa valores de estado/prioridad/riesgo en MAYÚSCULAS para expedientes y cuentas_sospechosas (ej: ABIERTO, CERRADO, CONFIRMADO, URGENTE, ALTA, ALTO, CRITICO, PENDIENTE). Para medidores usa "Activo", "Suspendido" o "Mantenimiento".
- Las fechas deben ir en formato YYYY-MM-DD o null.
- Si el usuario no menciona formato, devuelve null en "formato".
    `.trim();

    const response = await ai.models.generateContent({
      model: this.model,
      contents: `Solicitud del usuario: "${promptUsuario}"`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
      },
    });

    const raw = (response.text || '{}').trim();
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleaned);
  }
}



module.exports = new GeminiService();