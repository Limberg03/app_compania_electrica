import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HurtosGraphqlService } from '../../../core/hurtos-graphql.service';

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <div>
        <h1>REPORTES Y <span>ESTADÍSTICAS</span></h1>
        <p>ANÁLISIS CUANTITATIVO DE GESTIÓN</p>
      </div>
      <button class="btn btn-primary" (click)="generarModal = true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        GENERAR REPORTE
      </button>
    </div>

    <!-- REPORTES DINÁMICOS (PROMPT / AUDIO / COLUMNAS / EXCEL & PDF) -->
    <div class="card" style="margin-bottom:20px;border-color:var(--accent-border)">
      <div class="card__header" style="justify-content:space-between">
        <span style="display:flex;align-items:center;gap:8px;color:var(--accent)">
          <i class="fa-solid fa-wand-magic-sparkles"></i>
          GENERADOR DE REPORTES DINÁMICOS (IA + VOZ + EXCEL / PDF)
        </span>
        <span style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono)">
          Prompt libre, dictado por audio o selección manual
        </span>
      </div>
      <div class="card__body">
        <div class="form-group" style="margin-bottom:12px">
          <label>Describe el reporte (Prompt o dictado por voz)</label>
          <div style="display:flex;gap:8px;align-items:stretch">
            <textarea class="form-control" rows="2" [(ngModel)]="dinamico.prompt"
              placeholder="Ej: Dame un PDF de expedientes urgentes mostrando solo código, cliente, técnico y monto a recuperar"></textarea>
            <button type="button" class="btn" [class.btn-danger]="escuchandoVoz" [class.btn-secondary]="!escuchandoVoz"
                    (click)="toggleDictadoVoz()" title="Dictar por micrófono" style="min-width:110px;justify-content:center">
              <i class="fa-solid" [class.fa-microphone]="!escuchandoVoz" [class.fa-stop]="escuchandoVoz"></i>
              {{ escuchandoVoz ? 'DETENER' : 'AUDIO' }}
            </button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
            <button type="button" class="btn btn-ghost btn-sm" style="border:1px solid var(--border);font-size:11px"
                    *ngFor="let ej of ejemplosPrompt" (click)="dinamico.prompt = ej">
              {{ ej }}
            </button>
          </div>
        </div>

        <!-- OPCIONES MANUALES (ENTIDAD, COLUMNAS, FILTROS) -->
        <div class="grid grid-responsive-3" style="gap:12px;margin-bottom:12px">
          <div class="form-group">
            <label>Entidad (opcional — vacío = decide IA)</label>
            <select class="form-control" [(ngModel)]="dinamico.entidad" (ngModelChange)="onEntidadDinamicaChange()">
              <option value="">Automático (según prompt)</option>
              <option value="expedientes">Expedientes</option>
              <option value="cuentas_sospechosas">Cuentas Sospechosas</option>
              <option value="clientes">Clientes</option>
              <option value="medidores">Medidores</option>
            </select>
          </div>
          <div class="form-group">
            <label>Filtro de texto / búsqueda (opcional)</label>
            <input class="form-control" [(ngModel)]="dinamico.busqueda" placeholder="Cliente, cuenta, sector...">
          </div>
          <div class="form-group">
            <label>Estado / Riesgo (opcional)</label>
            <input class="form-control" [(ngModel)]="dinamico.estado" placeholder="Ej: ABIERTO, CONFIRMADO, Activo">
          </div>
        </div>

        <div *ngIf="dinamico.entidad && columnasDisponibles.length" style="margin-bottom:14px;padding:10px 12px;background:var(--bg-elevated);border-radius:var(--radius-sm)">
          <div style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono);margin-bottom:8px;text-transform:uppercase">
            Seleccionar columnas específicas (si no marcas ninguna, se usan las del prompt o las predeterminadas)
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px">
            <label *ngFor="let col of columnasDisponibles"
                   style="display:flex;align-items:center;gap:5px;font-size:12px;cursor:pointer;text-transform:none;letter-spacing:normal">
              <input type="checkbox" [checked]="dinamico.columnas.includes(col.key)"
                     (change)="toggleColumnaDinamica(col.key)" style="accent-color:var(--accent)">
              {{ col.label }}
            </label>
          </div>
        </div>

        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
          <button type="button" class="btn btn-primary" [disabled]="generandoDinamico || (!dinamico.prompt.trim() && !dinamico.entidad)"
                  (click)="descargarReporteDinamico('xlsx')">
            <i class="fa-solid fa-file-excel"></i>
            {{ generandoDinamico ? 'GENERANDO...' : 'EXPORTAR EXCEL (.XLSX)' }}
          </button>
          <button type="button" class="btn btn-secondary" [disabled]="generandoDinamico || (!dinamico.prompt.trim() && !dinamico.entidad)"
                  (click)="descargarReporteDinamico('pdf')">
            <i class="fa-solid fa-file-pdf" style="color:var(--danger)"></i>
            {{ generandoDinamico ? 'GENERANDO...' : 'EXPORTAR PDF (.PDF)' }}
          </button>
        </div>

        <div *ngIf="dinamicoError" class="alert alert-danger" style="margin-top:12px">{{ dinamicoError }}</div>
        <div *ngIf="dinamicoInfo" class="alert alert-success" style="margin-top:12px">{{ dinamicoInfo }}</div>
      </div>
    </div>

    <!-- LISTADO REPORTES -->
    <div class="card">
      <div class="card__header">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/>
          <line x1="6" y1="20" x2="6" y2="14"/>
        </svg>
        REPORTES GENERADOS
      </div>

      <div *ngIf="loading" class="loading-overlay"><div class="spinner"></div></div>

      <div *ngIf="errorMsg" class="alert alert-danger" style="margin:12px 18px">{{ errorMsg }}</div>

      <div *ngIf="!loading">
        <div *ngIf="!reportes?.length" class="empty-state">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/>
            <line x1="6" y1="20" x2="6" y2="14"/>
          </svg>
          <p>No hay reportes generados aún. Haga clic en "Generar Reporte" para crear el primero.</p>
        </div>

        <div *ngFor="let r of reportes" class="reporte-item"
             (click)="selectedReporte = selectedReporte?.id === r.id ? null : r">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
            <div style="display:flex;align-items:center;gap:10px">
              <span [class]="'badge ' + r.tipo.toLowerCase()" style="font-size:10px">{{ r.tipo }}</span>
              <span style="font-family:var(--font-mono);font-size:11px;color:var(--text-secondary)">
                {{ r.periodo_inicio | date:'dd/MM/yyyy' }} — {{ r.periodo_fin | date:'dd/MM/yyyy' }}
              </span>
            </div>
            <div style="display:flex;align-items:center;gap:12px">
              <span style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono)">
                Generado {{ r.createdAt | date:'dd/MM/yyyy HH:mm' }}
              </span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                   [style.transform]="selectedReporte?.id===r.id?'rotate(180deg)':'rotate(0)'"
                   style="transition:transform 0.2s;color:var(--text-muted)">
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </div>
          </div>

          <!-- KPIs FILA -->
          <div class="kpi-grid-6">
            <div class="mini-kpi">
              <div class="mini-label">Cuentas Analizadas</div>
              <div class="mini-val">{{ r.total_cuentas_analizadas | number }}</div>
            </div>
            <div class="mini-kpi">
              <div class="mini-label">Sospechosas</div>
              <div class="mini-val" style="color:var(--warning)">{{ r.total_sospechosas | number }}</div>
            </div>
            <div class="mini-kpi">
              <div class="mini-label">Expedientes</div>
              <div class="mini-val">{{ r.total_expedientes | number }}</div>
            </div>
            <div class="mini-kpi">
              <div class="mini-label">Confirmados</div>
              <div class="mini-val" style="color:var(--danger)">{{ r.expedientes_confirmados | number }}</div>
            </div>
            <div class="mini-kpi">
              <div class="mini-label">Energía Rec. (kWh)</div>
              <div class="mini-val" style="color:var(--success)">{{ r.energia_recuperada_kwh | number:'1.0-0' }}</div>
            </div>
            <div class="mini-kpi">
              <div class="mini-label">Monto Recuperado</div>
              <div class="mini-val" style="color:var(--accent)">$ {{ r.monto_recuperado | number:'1.0-0' }}</div>
            </div>
          </div>

          <!-- DETALLE EXPANDIDO -->
          <div *ngIf="selectedReporte?.id === r.id && parsedData(r)" style="margin-top:14px;padding-top:14px;border-top:1px solid var(--border)">
            <div class="grid grid-3" style="gap:12px">
              <!-- Por riesgo -->
              <div>
                <div style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono);text-transform:uppercase;margin-bottom:8px">
                  Cuentas por Nivel de Riesgo
                </div>
                <div *ngFor="let item of parsedData(r)?.cuentas_por_riesgo" style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid var(--border-subtle)">
                  <span [class]="'badge ' + item.nivel_riesgo?.toLowerCase()" style="font-size:9px">{{ item.nivel_riesgo }}</span>
                  <span style="font-family:var(--font-mono);font-size:11px">{{ item.count }}</span>
                </div>
              </div>
              <!-- Por estado expediente -->
              <div>
                <div style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono);text-transform:uppercase;margin-bottom:8px">
                  Expedientes por Estado
                </div>
                <div *ngFor="let item of parsedData(r)?.expedientes_por_estado" style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid var(--border-subtle)">
                  <span style="font-size:11px;color:var(--text-secondary)">{{ item.estado?.split('_').join(' ') }}</span>
                  <span style="font-family:var(--font-mono);font-size:11px">{{ item.count }}</span>
                </div>
              </div>
              <!-- Por tipo irregularidad -->
              <div>
                <div style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono);text-transform:uppercase;margin-bottom:8px">
                  Expedientes por Tipo
                </div>
                <div *ngFor="let item of parsedData(r)?.expedientes_por_tipo" style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid var(--border-subtle)">
                  <span style="font-size:10px;color:var(--text-secondary);font-family:var(--font-mono)">{{ item.tipo_irregularidad?.split('_').join(' ') }}</span>
                  <span style="font-family:var(--font-mono);font-size:11px">{{ item.count }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- MODAL GENERAR -->
    <div class="modal-backdrop" *ngIf="generarModal" (click)="generarModal = false">
      <div class="modal" (click)="$event.stopPropagation()" style="max-width:440px">
        <div class="modal__header">
          GENERAR REPORTE ESTADÍSTICO
          <button class="btn btn-ghost btn-sm" (click)="generarModal = false">✕</button>
        </div>
        <div class="modal__body">
          <div style="display:flex;flex-direction:column;gap:12px">
            <div class="form-group">
              <label>Tipo de Reporte</label>
              <select class="form-control" [(ngModel)]="genInput.tipo">
                <option value="MENSUAL">Mensual</option>
                <option value="TRIMESTRAL">Trimestral</option>
                <option value="ANUAL">Anual</option>
                <option value="PERSONALIZADO">Personalizado</option>
              </select>
            </div>
            <div class="grid grid-2" style="gap:12px">
              <div class="form-group">
                <label>Período Inicio</label>
                <input class="form-control" type="date" [(ngModel)]="genInput.periodo_inicio">
              </div>
              <div class="form-group">
                <label>Período Fin</label>
                <input class="form-control" type="date" [(ngModel)]="genInput.periodo_fin">
              </div>
            </div>
            <div class="form-group">
              <label>Generado Por</label>
              <input class="form-control" [(ngModel)]="genInput.generado_por" placeholder="Nombre del analista...">
            </div>
            <p style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono);line-height:1.5">
              El período fin debe incluir la fecha en que cargó el Excel (ej. si subió el 08/06, use fin ≥ 08/06).
            </p>
          </div>
        </div>
        <div class="modal__footer">
          <button class="btn btn-secondary" (click)="generarModal = false">CANCELAR</button>
          <button class="btn btn-primary" [disabled]="generando || !genInput.periodo_inicio || !genInput.periodo_fin"
                  (click)="generarReporte()">
            <div *ngIf="generando" class="spinner" style="width:13px;height:13px;border-width:2px;border-top-color:var(--bg-base)"></div>
            GENERAR
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .reporte-item {
      padding: 16px 18px;
      border-bottom: 1px solid var(--border-subtle);
      cursor: pointer;
      transition: background 0.1s;
    }
    .reporte-item:hover { background: var(--bg-elevated); }
    .mini-kpi {
      background: var(--bg-elevated);
      border-radius: var(--radius-sm);
      padding: 8px 10px;
    }
    .mini-label {
      font-size: 9px; color: var(--text-muted);
      font-family: var(--font-mono); text-transform: uppercase;
      margin-bottom: 4px;
    }
    .mini-val {
      font-family: var(--font-display); font-size: 17px;
      font-weight: 700; color: var(--text-primary);
    }
  `],
})
export class ReportesComponent implements OnInit {
  reportes: any[] = [];
  loading = true;
  generarModal = false;
  generando = false;
  errorMsg = '';
  selectedReporte: any = null;

  genInput = {
    tipo: 'MENSUAL',
    periodo_inicio: '',
    periodo_fin: '',
    generado_por: '',
  };


  generandoDinamico = false;
  escuchandoVoz = false;
  dinamicoError = '';
  dinamicoInfo = '';
  private recognition: any = null;

  dinamico = {
    prompt: '',
    entidad: '',
    busqueda: '',
    estado: '',
    columnas: [] as string[],
  };

  ejemplosPrompt = [
    'Expedientes urgentes con código, cliente, técnico y monto a recuperar',
    'Cuentas sospechosas de riesgo ALTO ordenadas por variación',
    'Medidores en estado Suspendido con cliente y dirección',
  ];

  readonly catalogoColumnas: Record<string, { key: string; label: string }[]> = {
    expedientes: [
      { key: 'codigoExpediente', label: 'Código' },
      { key: 'numero_cuenta', label: 'N° Cuenta' },
      { key: 'nombre_cliente', label: 'Cliente' },
      { key: 'direccion', label: 'Dirección' },
      { key: 'sector', label: 'Sector' },
      { key: 'tipo_irregularidad', label: 'Irregularidad' },
      { key: 'estado', label: 'Estado' },
      { key: 'prioridad', label: 'Prioridad' },
      { key: 'tecnico_asignado', label: 'Técnico' },
      { key: 'energia_sustraida_kwh', label: 'Energía (kWh)' },
      { key: 'monto_recuperar', label: 'Monto ($)' },
      { key: 'fecha_apertura', label: 'Apertura' },
    ],
    cuentas_sospechosas: [
      { key: 'numero_cuenta', label: 'N° Cuenta' },
      { key: 'nombre_cliente', label: 'Cliente' },
      { key: 'sector', label: 'Sector' },
      { key: 'nivel_riesgo', label: 'Riesgo' },
      { key: 'consumo_promedio', label: 'Cons. Promedio' },
      { key: 'consumo_actual', label: 'Cons. Actual' },
      { key: 'variacion_porcentual', label: 'Variación %' },
      { key: 'desequilibrio_fase', label: 'Desequilibrio' },
      { key: 'estado', label: 'Estado' },
    ],
    clientes: [
      { key: 'id', label: 'ID' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'cedula', label: 'Cédula / Cuenta' },
      { key: 'direccion', label: 'Dirección' },
      { key: 'medidores_codigos', label: 'Medidores' },
    ],
    medidores: [
      { key: 'codigo', label: 'Código' },
      { key: 'tipo', label: 'Tipo' },
      { key: 'estado', label: 'Estado' },
      { key: 'cliente_nombre', label: 'Cliente' },
      { key: 'cliente_direccion', label: 'Dirección' },
    ],
  };

  get columnasDisponibles() {
    return this.catalogoColumnas[this.dinamico.entidad] || [];
  }

  onEntidadDinamicaChange() {
    this.dinamico.columnas = [];
  }

  toggleColumnaDinamica(key: string) {
    if (this.dinamico.columnas.includes(key)) {
      this.dinamico.columnas = this.dinamico.columnas.filter((c) => c !== key);
    } else {
      this.dinamico.columnas = [...this.dinamico.columnas, key];
    }
  }

  toggleDictadoVoz() {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      this.dinamicoError = 'Tu navegador no soporta dictado por voz (usa Chrome o Edge).';
      return;
    }

    if (this.escuchandoVoz && this.recognition) {
      this.recognition.stop();
      this.escuchandoVoz = false;
      return;
    }

    this.dinamicoError = '';
    this.recognition = new SpeechRec();
    this.recognition.lang = 'es-BO';
    this.recognition.interimResults = false;
    this.recognition.maxAlternatives = 1;

    this.recognition.onstart = () => { this.escuchandoVoz = true; };
    this.recognition.onresult = (event: any) => {
      const texto = event.results?.[0]?.[0]?.transcript || '';
      this.dinamico.prompt = this.dinamico.prompt ? `${this.dinamico.prompt} ${texto}` : texto;
    };
    this.recognition.onerror = () => {
      this.escuchandoVoz = false;
      this.dinamicoError = 'No se pudo capturar el audio. Verifica los permisos del micrófono.';
    };
    this.recognition.onend = () => { this.escuchandoVoz = false; };

    this.recognition.start();
  }

  descargarReporteDinamico(formato: 'xlsx' | 'pdf') {
    this.generandoDinamico = true;
    this.dinamicoError = '';
    this.dinamicoInfo = '';

    const filtros: any = {};
    if (this.dinamico.busqueda.trim()) filtros.busqueda = this.dinamico.busqueda.trim();
    if (this.dinamico.estado.trim()) filtros.estado = this.dinamico.estado.trim();

    const input: any = {
      formato,
      prompt: this.dinamico.prompt.trim() || undefined,
      entidad: this.dinamico.entidad || undefined,
      columnas: this.dinamico.columnas.length ? this.dinamico.columnas : undefined,
      filtrosJson: Object.keys(filtros).length ? JSON.stringify(filtros) : undefined,
    };

    this.gql.generarReporteDinamico(input).subscribe({
      next: (res: any) => {
        const rep = res.data?.generarReporteDinamico;
        if (rep?.contenidoBase64) {
          this.dispararDescargaBase64(rep.contenidoBase64, rep.mimeType, rep.nombreArchivo);
          this.dinamicoInfo =
            `Descargado "${rep.nombreArchivo}" (${rep.totalRegistros} registros) — Columnas: ${rep.columnasUsadas.join(', ')}.`;
        }
        this.generandoDinamico = false;
      },
      error: (err) => {
        this.dinamicoError = err?.graphQLErrors?.[0]?.message || err?.message || 'Error al generar el reporte dinámico.';
        this.generandoDinamico = false;
      },
    });
  }

  private dispararDescargaBase64(base64: string, mimeType: string, filename: string) {
    const bytes = atob(base64);
    const arr = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
    const blob = new Blob([arr], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  constructor(private gql: HurtosGraphqlService) {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    this.genInput.periodo_inicio = this.toDateInput(firstDay);
    this.genInput.periodo_fin = this.toDateInput(now);
  }

  private toDateInput(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  ngOnInit() {
    this.cargarReportes();
  }

  cargarReportes() {
    this.loading = true;
    this.errorMsg = '';
    this.gql.fetchReportesEstadisticos().subscribe({
      next: (data) => { this.reportes = data; this.loading = false; },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.message || 'No se pudieron cargar los reportes.';
      },
    });
  }

  generarReporte() {
    this.generando = true;
    this.errorMsg = '';
    this.gql.generarReporte(this.genInput).subscribe({
      next: () => {
        this.generando = false;
        this.generarModal = false;
        this.cargarReportes();
      },
      error: (err) => {
        this.generando = false;
        this.errorMsg = err?.message || 'Error al generar el reporte.';
      },
    });
  }

  parsedData(r: any): any {
    try { return r.datos_json ? JSON.parse(r.datos_json)?.detalle : null; }
    catch { return null; }
  }
}
