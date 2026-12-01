import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import Chart from 'chart.js/auto';
import * as XLSX from 'xlsx';
import { Api } from '../../core/api';
import { OTROS, SERIES, temaGraficas } from '../../shared/marca';
import { SelectBuscar } from '../../shared/select-buscar';

interface Categoria {
  clave: string;
  titulo: string;
  color: string;
}

function dmy(f: any) {
  const s = String(f || '').substring(0, 10).split('-');
  return s.length === 3 ? `${s[2]}/${s[1]}/${s[0]}` : '';
}
/** round($x, 1) de PHP, mostrado sin ".0" sobrante. */
const pct1 = (v: number) => String(Math.round(v * 10) / 10);
const nf = (v: any) => (Number(v) || 0).toLocaleString('en-US');

/**
 * Port de reporteTiposDiaVista.php (V-11.03): tipos de servicio por día (una gráfica y una tabla por tipo, con una
 * fila por técnico y una columna por día) y validación de conexión remota (campo «soporte remoto» del servicio).
 *
 * Gráficas con la paleta de la marca (DESIGN.md › Gráficas): cada tipo es una sola serie (servicios del día) en el
 * color de ese tipo, con el desglose por técnico en el globo; la tabla de abajo trae la matriz completa.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-reporte-tipos-dia',
  imports: [FormsModule, SelectBuscar],
  template: `
    <div class="w-full px-4 md:px-6">
      <div class="bg-white p-6 rounded-xl shadow-md border border-gray-100 mb-8">
        <div class="mb-4 border-b pb-2 flex justify-between items-center flex-wrap gap-2">
          <div>
            <h1 class="text-2xl font-bold text-gray-800"><i class="fas fa-calendar-days text-blue-600 mr-2"></i> Tipos de Servicio por Día</h1>
            <p class="text-gray-500 text-sm">Servicios de cada tipo por técnico y por día · Validación de conexión remota (soporte remoto).</p>
          </div>
          @if (d?.hayDatos) {
            <div class="flex items-center gap-2 flex-wrap">
              <button type="button" (click)="pdf()" class="bg-white text-gray-700 border border-gray-300 px-4 py-2 rounded font-bold hover:bg-gray-100 flex items-center gap-2 transition"><i class="fas fa-file-pdf"></i> PDF del Rango</button>
              <button type="button" (click)="excel()" class="bg-green-600 text-white px-4 py-2 rounded font-bold hover:bg-green-700 shadow flex items-center gap-2 transition"><i class="fas fa-file-excel"></i> Exportar Excel</button>
            </div>
          }
        </div>
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label class="block text-sm font-bold text-gray-700 mb-1">Técnico</label>
            <app-select-buscar [opciones]="tecnicos" valor="id_tecnico" texto="nombre_tecnico" placeholder="-- Todos los Técnicos --" [(ngModel)]="f.id_tecnico" />
          </div>
          <div><label class="block text-sm font-bold text-gray-700 mb-1">Desde</label><input type="date" [(ngModel)]="f.fecha_inicio" class="w-full px-3 py-2 border border-gray-300 rounded-lg" /></div>
          <div><label class="block text-sm font-bold text-gray-700 mb-1">Hasta</label><input type="date" [(ngModel)]="f.fecha_fin" class="w-full px-3 py-2 border border-gray-300 rounded-lg" /></div>
          <div><button type="button" (click)="generar()" [disabled]="cargando" class="w-full py-2 px-4 bg-blue-600 text-white font-bold rounded-lg shadow hover:bg-blue-700 transition-all"><i class="fas mr-2" [class]="cargando ? 'fa-spinner fa-spin' : 'fa-search'"></i> Generar</button></div>
        </div>
      </div>

      @if (d?.mensaje) {
        <div class="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-lg mb-6 text-sm font-medium"><i class="fas fa-circle-info mr-2"></i>{{ d.mensaje }}</div>
      }

      @if (d?.hayDatos) {
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div class="o-cifra"><span class="o-cifra-icono o-tono-azul"><i class="fas fa-tools" aria-hidden="true"></i></span><div class="min-w-0"><p class="o-cifra-etiqueta">Total servicios</p><p class="o-cifra-valor">{{ nf(rs.totalServicios) }}</p></div></div>
          <div class="o-cifra"><span class="o-cifra-icono o-tono-verde"><i class="fas fa-headset" aria-hidden="true"></i></span><div class="min-w-0"><p class="o-cifra-etiqueta">Con soporte remoto</p><p class="o-cifra-valor">{{ nf(rs.totalConSoporte) }}</p></div></div>
          <div class="o-cifra"><span class="o-cifra-icono o-tono-azul"><i class="fas fa-percent" aria-hidden="true"></i></span><div class="min-w-0"><p class="o-cifra-etiqueta">% diligenciado</p><p class="o-cifra-valor">{{ pctSoporteGlobal }}%</p></div></div>
          <div class="o-cifra"><span class="o-cifra-icono o-tono-azul"><i class="fas fa-calendar-days" aria-hidden="true"></i></span><div class="min-w-0"><p class="o-cifra-etiqueta">Rango / técnico</p><p class="o-cifra-nota !text-gray-800 font-semibold">{{ dmy(d.filtros.fecha_inicio) }} al {{ dmy(d.filtros.fecha_fin) }}</p><p class="o-cifra-nota">{{ d.nombreTecnicoFiltro || 'Todos los técnicos' }}</p></div></div>
        </div>

        <!-- REPORTE 1: una sección (gráfica + tabla) por cada tipo de servicio -->
        @for (c of categorias; track c.clave) {
          <section class="bg-white rounded-xl shadow-md border border-gray-100 mb-8 overflow-hidden" [style.border-top]="'6px solid ' + c.color">
            <div class="px-6 pt-5 flex justify-between items-center flex-wrap gap-2">
              <h2 class="text-base md:text-lg font-bold text-gray-800 uppercase tracking-wide"><i class="fas fa-chart-column mr-2" [style.color]="c.color"></i> Gráfica de tipo de servicio: {{ c.titulo }}</h2>
              <span class="text-xs font-bold px-3 py-1 rounded-full bg-gray-100 text-gray-700 inline-flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full" [style.background]="c.color"></span>
                Total: {{ nf(totalCat(c.clave)) }}
                @if (rs.totalServicios) {
                  · {{ pct(totalCat(c.clave), rs.totalServicios) }}% del total general
                }
              </span>
            </div>
            <p class="px-6 pt-2 text-[11px] text-gray-500">Celda: % sobre el total de servicios del día de cada técnico. Columna TOTAL y fila TOTAL DÍA: participación sobre el total de este tipo de servicio (ambas suman 100%).</p>
            @if (!tecnicosDe(c.clave).length) {
              <p class="px-6 py-8 text-gray-400 text-sm italic"><i class="fas fa-inbox mr-2"></i>Sin servicios de este tipo en el rango.</p>
            } @else {
              <div class="px-6 pt-4 relative h-64 w-full"><canvas [id]="'grafTipo_' + c.clave" [attr.aria-label]="'Servicios por día: ' + c.titulo" role="img"></canvas></div>
              <div class="p-6 overflow-x-auto">
                <table class="w-full text-xs text-center border border-gray-200 [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap">
                  <thead>
                    <tr class="bg-gray-800 text-white">
                      <th class="px-3 py-2 text-left sticky left-0 z-[5] bg-gray-800">Técnico</th>
                      @for (dia of d.dias; track dia.fecha) {
                        <th class="px-2 py-2 font-semibold">Día {{ dia.dia }}</th>
                      }
                      <th class="px-2 py-2">TOTAL</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-gray-100">
                    @for (tec of tecnicosDe(c.clave); track tec) {
                      <tr class="hover:bg-gray-50">
                        <td class="sticky left-0 z-[5] bg-white px-3 py-2 text-left font-bold text-gray-700">{{ tec }}</td>
                        @for (dia of d.dias; track dia.fecha) {
                          @let v = celda(c.clave, tec, dia.fecha);
                          <td class="px-2 py-2" [class]="v > 0 ? 'font-bold text-gray-800' : 'text-gray-300'">
                            {{ v }}
                            @if (v > 0) {
                              <span class="text-[9px] font-normal text-gray-400">({{ pct(v, totalDiaTecnico(tec, dia.fecha)) }}%)</span>
                            }
                          </td>
                        }
                        <td class="px-2 py-2 font-extrabold text-gray-800">
                          {{ totalTecTipo(c.clave, tec) }}
                          <span class="text-[9px] font-normal text-gray-400">({{ pct(totalTecTipo(c.clave, tec), totalCat(c.clave)) }}%)</span>
                        </td>
                      </tr>
                    }
                  </tbody>
                  <tfoot>
                    <tr class="bg-gray-50 font-bold text-gray-700 border-t-2 border-gray-200">
                      <td class="px-3 py-2 text-left sticky left-0 z-[5] bg-gray-50">TOTAL DÍA</td>
                      @for (dia of d.dias; track dia.fecha) {
                        @let vt = totalDia(c.clave, dia.fecha);
                        <td class="px-2 py-2">
                          {{ vt }}
                          @if (vt > 0) {
                            <span class="text-[9px] font-normal text-gray-400">({{ pct(vt, totalCat(c.clave)) }}%)</span>
                          }
                        </td>
                      }
                      <td class="px-2 py-2">{{ nf(totalCat(c.clave)) }} <span class="text-[9px] font-normal text-gray-400">(100%)</span></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            }
          </section>
        }

        <!-- REPORTE 2: validación conexión remota (soporte remoto) -->
        <section class="bg-white rounded-xl shadow-md border border-gray-100 mb-8 overflow-hidden" style="border-top: 6px solid #072942">
          <div class="px-6 pt-5 flex justify-between items-center flex-wrap gap-2">
            <h2 class="text-base md:text-lg font-bold text-gray-800 uppercase tracking-wide"><i class="fas fa-headset mr-2 text-gray-800"></i> Validación conexión remota (soporte remoto)</h2>
            <span class="text-xs font-bold px-3 py-1 rounded-full bg-gray-800 text-white">{{ nf(rs.totalConSoporte) }} de {{ nf(rs.totalServicios) }} ({{ pctSoporteGlobal }}%)</span>
          </div>
          <p class="px-6 pt-2 text-xs text-gray-500">Número de servicios en los que cada técnico diligenció el campo <b>«Soporte Remoto»</b> (persona con la que se validó la conexión remota), sobre el total de servicios del rango.</p>
          <div class="px-6 pt-4 relative w-full" [style.height.px]="alturaSoporte"><canvas id="grafSoporte" role="img" aria-label="Servicios con soporte remoto por técnico"></canvas></div>
          <div class="p-6 overflow-x-auto">
            <table class="w-full text-sm text-center border border-gray-200">
              <thead class="bg-gray-800 text-white text-xs uppercase">
                <tr>
                  <th class="px-3 py-2.5 text-left">Técnico</th>
                  <th class="px-3 py-2.5">Total servicios</th>
                  <th class="px-3 py-2.5">Con soporte remoto</th>
                  <th class="px-3 py-2.5">Sin soporte</th>
                  <th class="px-3 py-2.5">% diligenciado</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                @for (tec of rs.tecnicosOrdenados; track tec) {
                  @let sp = soporte(tec);
                  @let p = sp.total > 0 ? (sp.con / sp.total) * 100 : 0;
                  <tr class="hover:bg-gray-50">
                    <td class="px-3 py-2 text-left font-bold text-gray-700">{{ tec }}</td>
                    <td class="px-3 py-2">{{ sp.total }}</td>
                    <td class="px-3 py-2 font-bold text-emerald-700">{{ sp.con }}</td>
                    <td class="px-3 py-2 text-gray-500">{{ sp.total - sp.con }}</td>
                    <td class="px-3 py-2">
                      <div class="flex items-center gap-2 justify-center">
                        <div class="w-24 h-2 bg-gray-100 rounded-full overflow-hidden"><div class="h-full rounded-full" [class]="p >= 70 ? 'bg-emerald-500' : p >= 40 ? 'bg-amber-400' : 'bg-rose-500'" [style.width.%]="p"></div></div>
                        <span class="font-bold">{{ pct(sp.con, sp.total) }}%</span>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
              <tfoot>
                <tr class="bg-gray-50 font-extrabold text-gray-800 border-t-2 border-gray-200">
                  <td class="px-3 py-2.5 text-left">TOTAL</td>
                  <td class="px-3 py-2.5">{{ nf(rs.totalServicios) }}</td>
                  <td class="px-3 py-2.5 text-emerald-700">{{ nf(rs.totalConSoporte) }}</td>
                  <td class="px-3 py-2.5">{{ nf(rs.totalServicios - rs.totalConSoporte) }}</td>
                  <td class="px-3 py-2.5">{{ pctSoporteGlobal }}%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      } @else if (d?.consultado) {
        <div class="bg-white p-10 rounded-xl shadow-sm border border-gray-100 text-center text-gray-400"><i class="fas fa-chart-column text-4xl mb-3"></i><p class="font-medium">No hay datos para mostrar con esos filtros.</p></div>
      }
    </div>
  `
})
export class ReporteTiposDia implements OnInit, OnDestroy {
  private api = inject(Api);
  private host = inject(ElementRef);
  private charts: Chart[] = [];
  d: any = null;
  rs: any = {};
  f: any = { id_tecnico: '', fecha_inicio: '', fecha_fin: '' };
  tecnicos: any[] = [];
  categorias: Categoria[] = [];
  cargando = false;
  pctSoporteGlobal = '0';
  alturaSoporte = 288;
  dmy = dmy;
  nf = nf;

  async ngOnInit() {
    temaGraficas(Chart);
    this.aplicar(await this.api.get('reporteTiposDia'));
  }

  ngOnDestroy() {
    this.destruir();
  }

  async generar() {
    if (!this.f.fecha_inicio || !this.f.fecha_fin) return alert('Selecciona el rango de fechas.');
    this.cargando = true;
    try {
      this.aplicar(await this.api.postForm('reporteTiposDia', 'index', this.f));
    } finally {
      this.cargando = false;
    }
  }

  private aplicar(r: any) {
    this.destruir();
    this.d = r;
    this.rs = r.resumen || {};
    this.f = { ...r.filtros, id_tecnico: r.filtros?.id_tecnico || '' };
    this.tecnicos = r.listaTecnicos || [];
    this.categorias = r.categorias || [];
    this.pctSoporteGlobal = this.pct(this.rs.totalConSoporte, this.rs.totalServicios);
    this.alturaSoporte = Math.max(220, 60 + (this.rs.tecnicosOrdenados?.length || 0) * 30);
    if (r.hayDatos) setTimeout(() => this.dibujar());
  }

  private destruir() {
    this.charts.forEach((c) => c.destroy());
    this.charts = [];
  }

  // ---------------------------------------------------------------- lectura de la matriz
  pct(v: any, total: any): string {
    const t = Number(total) || 0;
    return t > 0 ? pct1(((Number(v) || 0) / t) * 100) : '0';
  }
  tecnicosDe(cat: string): string[] {
    return this.rs.tecnicos?.[cat] || [];
  }
  celda(cat: string, tec: string, fecha: string): number {
    return Number(this.rs.matriz?.[cat]?.[tec]?.[fecha]) || 0;
  }
  totalDiaTecnico(tec: string, fecha: string): number {
    return Number(this.rs.totalDiaTecnico?.[tec]?.[fecha]) || 0;
  }
  totalTecTipo(cat: string, tec: string): number {
    return Number(this.rs.totalPorTecnico?.[cat]?.[tec]) || 0;
  }
  totalDia(cat: string, fecha: string): number {
    return Number(this.rs.totalesDia?.[cat]?.[fecha]) || 0;
  }
  totalCat(cat: string): number {
    return Number(this.rs.totalPorCategoria?.[cat]) || 0;
  }
  soporte(tec: string): { total: number; con: number } {
    const s = this.rs.soporte?.[tec] || {};
    return { total: Number(s.total) || 0, con: Number(s.con) || 0 };
  }

  // ---------------------------------------------------------------- gráficas
  private dibujar() {
    const raiz: HTMLElement = this.host.nativeElement;
    const dias: any[] = this.d?.dias || [];
    const etiquetas = dias.map((x) => 'Día ' + x.dia);

    for (const c of this.categorias) {
      const canvas = raiz.querySelector<HTMLCanvasElement>('#grafTipo_' + c.clave);
      if (!canvas) continue;
      const tecs = this.tecnicosDe(c.clave);
      this.charts.push(
        new Chart(canvas, {
          type: 'bar',
          data: {
            labels: etiquetas,
            datasets: [{ label: 'Servicios', data: dias.map((x) => this.totalDia(c.clave, x.fecha)), backgroundColor: c.color, borderRadius: 3, maxBarThickness: 26 }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  title: (items: any[]) => `${etiquetas[items[0].dataIndex]} (${dmy(dias[items[0].dataIndex].fecha)})`,
                  label: (ctx: any) => `${c.titulo}: ${ctx.raw}`,
                  afterBody: (items: any[]) => {
                    const fecha = dias[items[0].dataIndex].fecha;
                    return tecs.map((t) => [t, this.celda(c.clave, t, fecha)] as const).filter(([, v]) => v > 0).map(([t, v]) => `• ${t}: ${v}`);
                  }
                }
              }
            },
            scales: { x: { grid: { display: false }, ticks: { font: { size: 10 } } }, y: { beginAtZero: true, ticks: { precision: 0 } } }
          }
        })
      );
    }

    // Soporte remoto: barras horizontales, una fila por técnico (como «Productividad por técnico» del ejecutivo).
    const canvasSup = raiz.querySelector<HTMLCanvasElement>('#grafSoporte');
    if (canvasSup) {
      const tecs: string[] = this.rs.tecnicosOrdenados || [];
      this.charts.push(
        new Chart(canvasSup, {
          type: 'bar',
          data: {
            labels: tecs,
            datasets: [
              { label: 'Con soporte remoto', data: tecs.map((t) => this.soporte(t).con), backgroundColor: SERIES[0], borderRadius: 4, maxBarThickness: 12 },
              { label: 'Total servicios', data: tecs.map((t) => this.soporte(t).total), backgroundColor: OTROS, borderRadius: 4, maxBarThickness: 12 }
            ]
          },
          options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } } },
            scales: { x: { beginAtZero: true, ticks: { precision: 0 } }, y: { grid: { display: false }, ticks: { autoSkip: false, font: { size: 11 } } } }
          }
        })
      );
    }
  }

  // ---------------------------------------------------------------- PDF y Excel
  pdf() {
    const f = this.d?.filtros || this.f;
    if (!f.fecha_inicio || !f.fecha_fin) return alert('Selecciona el rango de fechas.');
    if (f.fecha_fin < f.fecha_inicio) return alert('La fecha Hasta no puede ser anterior a la fecha Desde.');
    this.api.abrir('reporteTiposDia', 'generarPDF', { fecha_inicio: f.fecha_inicio, fecha_fin: f.fecha_fin, id_tecnico: f.id_tecnico || '' });
  }

  excel() {
    try {
      const rs = this.rs;
      const tecnicos: string[] = rs.tecnicosOrdenados || [];
      if (!tecnicos.length) return alert('No hay datos para exportar.');
      const wb = XLSX.utils.book_new();
      const fechas: string[] = (this.d.dias || []).map((x: any) => x.fecha);
      const etiquetasDias = fechas.map((f) => 'Día ' + Number(f.slice(8, 10)));
      const p = (v: number, t: number) => Math.round((v / t) * 1000) / 10 + '%';

      // HOJA 1: TIPOS X DÍA (un bloque por cada tipo de servicio)
      const filas: any[][] = [];
      for (const c of this.categorias) {
        const tecs = this.tecnicosDe(c.clave);
        if (!tecs.length) continue;
        const totalCat = this.totalCat(c.clave);
        filas.push(['TIPO DE SERVICIO: ' + c.titulo.toUpperCase()]);
        filas.push(['TÉCNICO', ...etiquetasDias, 'TOTAL']);
        for (const tec of tecs) {
          filas.push([tec, ...fechas.map((f) => this.celda(c.clave, tec, f)), this.totalTecTipo(c.clave, tec)]);
          // % sobre el total de servicios DEL DÍA de ese técnico
          const filaPct: any[] = ['% ' + tec];
          for (const f of fechas) {
            const v = this.celda(c.clave, tec, f), t = this.totalDiaTecnico(tec, f);
            filaPct.push(t > 0 && v > 0 ? p(v, t) : '');
          }
          filaPct.push(totalCat > 0 ? p(this.totalTecTipo(c.clave, tec), totalCat) : '');
          filas.push(filaPct);
        }
        filas.push(['TOTAL DÍA', ...fechas.map((f) => this.totalDia(c.clave, f)), totalCat]);
        // % de cada día sobre el total de este tipo
        filas.push(['% DEL DÍA', ...fechas.map((f) => { const vt = this.totalDia(c.clave, f); return totalCat > 0 && vt > 0 ? p(vt, totalCat) : ''; }), totalCat > 0 ? '100%' : '']);
        filas.push([], []);
      }
      const ws1 = XLSX.utils.aoa_to_sheet(filas);
      ws1['!cols'] = [{ wch: 30 }, ...etiquetasDias.map(() => ({ wch: 6 })), { wch: 8 }];
      XLSX.utils.book_append_sheet(wb, ws1, 'TIPOS X DÍA');

      // HOJA 2: SOPORTE REMOTO
      const filas2: any[][] = [['TÉCNICO', 'TOTAL SERVICIOS', 'CON SOPORTE REMOTO', 'SIN SOPORTE', '% DILIGENCIADO']];
      for (const tec of tecnicos) {
        const s = this.soporte(tec);
        const pc = s.total > 0 ? Math.round((s.con / s.total) * 1000) / 10 : 0;
        filas2.push([tec, s.total, s.con, Math.max(0, s.total - s.con), pc + '%']);
      }
      const tot = Number(rs.totalServicios) || 0, con = Number(rs.totalConSoporte) || 0;
      filas2.push(['TOTAL', tot, con, Math.max(0, tot - con), (tot > 0 ? Math.round((con / tot) * 1000) / 10 : 0) + '%']);
      const ws2 = XLSX.utils.aoa_to_sheet(filas2);
      ws2['!cols'] = [{ wch: 30 }, { wch: 16 }, { wch: 20 }, { wch: 14 }, { wch: 16 }];
      XLSX.utils.book_append_sheet(wb, ws2, 'SOPORTE REMOTO');

      const fIni = String(this.d.filtros?.fecha_inicio || '').replace(/-/g, '');
      const fFin = String(this.d.filtros?.fecha_fin || '').replace(/-/g, '');
      XLSX.writeFile(wb, `Reporte_Tipos_Por_Dia_${fIni}_${fFin}.xlsx`);
    } catch (e: any) {
      console.error('Error al generar Excel:', e);
      alert('Ocurrió un error al generar el Excel: ' + e.message);
    }
  }
}
