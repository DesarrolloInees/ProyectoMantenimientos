/** Edición de un servicio ya terminado. Atender el servicio en campo va paso a paso en servicio-guiado.ts. */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { Api } from '../../core/api';
import { SelectBuscar } from '../../shared/select-buscar';
import { EvidenciasTecnico, FirmaCanvas, NovedadesTecnico, RepTec, RepuestosTecnico, calcularTiempo, componerActividades } from './tecnico-compartido';

// =====================================================================================
// EDITAR (tecnicoReporteEditarVista.php + validacionesEditar.js)
// =====================================================================================
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-tecnico-reporte-editar',
  imports: [FormsModule, SelectBuscar, FirmaCanvas, EvidenciasTecnico, RepuestosTecnico, NovedadesTecnico],
  template: `
    @if (o) {
      <div class="container mx-auto p-2 sm:p-4 max-w-3xl mb-24 space-y-6">
        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <h2 class="text-lg font-bold text-gray-800 border-b pb-2 mb-2"><i class="fas fa-edit text-amber-500 mr-2"></i> Editando Servicio #{{ o.id_ordenes_servicio }}</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            <div><span class="font-semibold text-gray-600">Cliente:</span> {{ o.nombre_cliente || 'N/A' }}</div>
            <div><span class="font-semibold text-gray-600">Punto:</span> {{ o.nombre_punto || 'N/A' }}</div>
            <div class="sm:col-span-2 text-gray-500"><i class="fas fa-map-marker-alt"></i> {{ o.direccion_punto || 'N/A' }}</div>
          </div>
        </div>

        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <h3 class="font-bold text-gray-700 mb-3"><i class="fas fa-clock text-blue-500 mr-1"></i> Tiempos y Remisión</h3>
          <div class="grid grid-cols-2 gap-4 mb-4">
            <div><label class="block text-xs font-semibold text-gray-600 mb-1">Hora Entrada *</label><input type="time" [(ngModel)]="f.hora_entrada" (blur)="recalcular()" class="w-full border border-gray-300 rounded-md p-2 shadow-sm" /></div>
            <div><label class="block text-xs font-semibold text-gray-600 mb-1">Hora Salida *</label><input type="time" [(ngModel)]="f.hora_salida" (blur)="recalcular()" class="w-full border border-gray-300 rounded-md p-2 shadow-sm" /></div>
          </div>
          <div class="mb-4"><label class="block text-xs font-semibold text-gray-600 mb-1">Tiempo de Servicio</label><input type="text" readonly [value]="f.tiempo_servicio" class="w-full bg-gray-100 border border-gray-300 rounded-md p-2 shadow-sm text-gray-600 font-bold" /></div>
          <div>
            <label class="block text-xs font-semibold text-gray-600 mb-1">Nº Remisión *</label>
            <app-select-buscar [opciones]="remisiones" valor="numero_remision" texto="texto" placeholder="Seleccione..." [(ngModel)]="f.numero_remision" />
          </div>
        </div>

        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <h3 class="font-bold text-gray-700 mb-3"><i class="fas fa-server text-blue-500 mr-1"></i> Datos de la Máquina</h3>
          <div class="grid grid-cols-2 gap-4">
            <div><label class="block text-xs font-semibold text-gray-600 mb-1">Nº Máquina</label><input type="text" [(ngModel)]="f.numero_maquina" class="w-full border border-gray-300 rounded-md p-2 shadow-sm" /></div>
            <div><label class="block text-xs font-semibold text-gray-600 mb-1">Serial Máquina</label><input type="text" [(ngModel)]="f.serial_maquina" class="w-full border border-gray-300 rounded-md p-2 shadow-sm" /></div>
            <div><label class="block text-xs font-semibold text-gray-600 mb-1">Serial Router</label><input type="text" [(ngModel)]="f.serial_router" class="w-full border border-gray-300 rounded-md p-2 shadow-sm" /></div>
            <div><label class="block text-xs font-semibold text-gray-600 mb-1">Serial UPS</label><input type="text" [(ngModel)]="f.serial_ups" class="w-full border border-gray-300 rounded-md p-2 shadow-sm" /></div>
            <div class="col-span-2">
              <label class="block text-xs font-semibold text-gray-600 mb-1">Novedad estado inicial <span class="text-gray-400 font-normal">(opcional)</span></label>
              <textarea [(ngModel)]="f.novedad_estado_inicial" rows="2" maxlength="500" placeholder="Ej: máquina apagada, sin energía..." class="w-full border border-gray-300 rounded-md p-2 shadow-sm"></textarea>
            </div>
            <div class="col-span-2">
              <label class="block text-xs font-semibold text-gray-600 mb-1">Estado Inicial</label>
              <select [(ngModel)]="f.id_estado_inicial" class="w-full border border-gray-300 rounded-md p-2 shadow-sm">
                <option value="">Seleccione...</option>
                @for (e of d.estados; track e.id_estado) { <option [value]="'' + e.id_estado">{{ e.nombre_estado }}</option> }
              </select>
            </div>
          </div>
        </div>

        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <h3 class="font-bold text-gray-700 mb-3"><i class="fas fa-tools text-blue-500 mr-1"></i> Detalles del Trabajo</h3>
          <div class="mb-4">
            <label class="block text-xs font-semibold text-gray-600 mb-1">Tipo de Servicio *</label>
            <app-select-buscar [opciones]="d.tiposManto" valor="id_tipo_mantenimiento" texto="nombre_completo" placeholder="Seleccione..." [(ngModel)]="f.id_tipo_mantenimiento" />
          </div>
          <div class="mb-4">
            <label class="block text-xs font-semibold text-gray-600 mb-1">Modalidad Operativa *</label>
            <app-select-buscar [opciones]="d.modalidades" valor="id_modalidad" texto="nombre_modalidad" placeholder="Seleccione..." [(ngModel)]="f.id_modalidad" />
          </div>
          <div class="mb-4"><label class="block text-xs font-semibold text-gray-600 mb-1">Actividades Realizadas *</label><textarea [(ngModel)]="f.actividades_realizadas" rows="3" class="w-full border border-gray-300 rounded-md p-2 shadow-sm"></textarea></div>
          <div class="mb-4"><label class="block text-xs font-semibold text-gray-600 mb-1">Pendientes</label><textarea [(ngModel)]="f.pendientes" rows="2" class="w-full border border-gray-300 rounded-md p-2 shadow-sm"></textarea></div>
        </div>

        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div class="flex justify-between items-center mb-3">
            <h3 class="font-bold text-gray-700"><i class="fas fa-cogs text-blue-500 mr-1"></i> Repuestos Usados</h3>
            <span class="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-1 rounded-full">{{ rep?.totalItems || 0 }}</span>
          </div>
          <app-repuestos-tecnico #rep [catalogo]="d.inventario" [inventario]="null" [conStock]="false" (cambio)="cambioRepuestos($event)" />
          <button type="button" (click)="rep.abrir()" class="w-full mt-3 bg-gray-50 hover:bg-gray-100 text-blue-600 font-semibold py-2 px-4 border border-blue-200 rounded-md shadow-sm transition flex items-center justify-center gap-2"><i class="fas fa-plus-circle"></i> Modificar Repuestos</button>
        </div>

        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <h3 class="font-bold text-gray-700 mb-3"><i class="fas fa-flag-checkered text-blue-500 mr-1"></i> Cierre</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label class="block text-xs font-semibold text-gray-600 mb-1">Estado Final *</label>
              <select [(ngModel)]="f.id_estado_maquina" class="w-full border border-gray-300 rounded-md p-2 shadow-sm">
                <option value="">Seleccione...</option>
                @for (e of d.estados; track e.id_estado) { <option [value]="'' + e.id_estado">{{ e.nombre_estado }}</option> }
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-gray-600 mb-1">Calificación del Servicio</label>
              <select [(ngModel)]="f.id_calificacion" class="w-full border border-gray-300 rounded-md p-2 shadow-sm">
                <option value="">Seleccione...</option>
                @for (c of d.calificaciones; track c.id_calificacion) { <option [value]="'' + c.id_calificacion">{{ c.nombre_calificacion }}</option> }
              </select>
            </div>
          </div>
          <div class="mb-4"><label class="block text-xs font-semibold text-gray-600 mb-1">Soporte Remoto (Opcional)</label><input type="text" [(ngModel)]="f.soporte_remoto" placeholder="Nombre de quien dio soporte" class="w-full border border-gray-300 rounded-md p-2 shadow-sm" /></div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label class="block text-xs font-semibold text-gray-600 mb-1">Administrador del Punto</label><input type="text" [(ngModel)]="f.administrador_punto" class="w-full border border-gray-300 rounded-md p-2 shadow-sm" /></div>
            <div><label class="block text-xs font-semibold text-gray-600 mb-1">Celular Encargado</label><input type="tel" [(ngModel)]="f.celular_encargado" class="w-full border border-gray-300 rounded-md p-2 shadow-sm" /></div>
          </div>
          <div class="bg-red-50 border border-red-200 rounded-lg p-4 space-y-3 mt-4">
            <div class="flex items-center justify-between border-b border-red-200 pb-2">
              <h3 class="font-bold text-red-800 text-xs uppercase"><i class="fas fa-exclamation-triangle mr-1 text-lg"></i> Novedades del Servicio</h3>
              <span class="text-[10px] font-bold px-2 py-0.5 rounded-full" [class]="(nov?.actuales?.length || 0) > 0 ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-700'">{{ !novCargadas ? 'Cargando...' : (nov.actuales.length > 0 ? nov.actuales.length + ' novedad(es)' : 'Sin novedades') }}</span>
            </div>
            <button type="button" (click)="nov.abrir()" class="w-full border-2 border-dashed border-red-300 text-red-600 font-bold py-2 px-4 rounded-md hover:bg-red-100 transition flex items-center justify-center gap-2 bg-white"><i class="fas fa-edit"></i> Modificar Novedades</button>
          </div>
        </div>

        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <h3 class="font-bold text-gray-700 mb-3"><i class="fas fa-camera text-blue-500 mr-1"></i> Evidencias Fotográficas</h3>
          <p class="text-xs text-gray-500 mb-4">Las fotos se guardan automáticamente al seleccionarlas.</p>
          <app-evidencias-tecnico [idOrden]="o.id_ordenes_servicio" [remision]="f.numero_remision" [modoEditar]="true" />
        </div>

        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <h3 class="font-bold text-gray-700 mb-3"><i class="fas fa-signature text-blue-500 mr-1"></i> Firma del Cliente</h3>
          <p class="text-xs text-amber-600 font-semibold mb-2"><i class="fas fa-info-circle"></i> Ya existe una firma guardada. Dibuja aquí solo si deseas reemplazarla.</p>
          <div class="border-2 border-dashed border-gray-300 rounded-lg bg-gray-50 overflow-hidden"><app-firma-canvas #firma /></div>
          <div class="flex justify-end mt-2"><button type="button" (click)="firma.limpiar()" class="text-xs text-red-500 hover:text-red-700 font-semibold px-3 py-1"><i class="fas fa-eraser"></i> Limpiar Pizarra</button></div>
        </div>

        <button type="button" [disabled]="enviando" (click)="validarYActualizar()" class="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-3 px-4 rounded-lg shadow-lg text-lg flex items-center justify-center gap-2 transition duration-200">
          @if (enviando) { <i class="fas fa-spinner fa-spin"></i> ACTUALIZANDO... } @else { <i class="fas fa-sync-alt"></i> Actualizar Reporte }
        </button>
      </div>
      <app-novedades-tecnico #nov [idOrden]="o.id_ordenes_servicio" />
    }
  `
})
export class TecnicoReporteEditar implements OnInit {
  private api = inject(Api);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  @ViewChild('rep') rep!: RepuestosTecnico;
  @ViewChild('nov') nov!: NovedadesTecnico;
  @ViewChild('firma') firma!: FirmaCanvas;

  d: any = {};
  o: any = null;
  f: any = {};
  remisiones: any[] = [];
  repuestos: RepTec[] = [];
  jsonRepuestos = '';
  tieneNovedadPrevio = '0';
  detalleNovedad = '';
  novCargadas = false;
  enviando = false;

  async ngOnInit() {
    const id = this.route.snapshot.queryParamMap.get('orden') || '0';
    const r: any = await this.api.get('tecnicoReporteEditar', 'index', { orden: id });
    if (r.error) {
      alert(r.error);
      history.back();
      return;
    }
    this.d = r;
    this.o = r.orden;
    const g = r.reporteGuardado || {};
    const hm = (v: any) => (v ? String(v).substring(0, 5) : '');
    this.f = {
      hora_entrada: hm(g.hora_entrada),
      hora_salida: hm(g.hora_salida),
      tiempo_servicio: g.tiempo_servicio ?? '00:00',
      numero_remision: g.numero_remision ?? '',
      numero_maquina: g.numero_maquina ?? '',
      serial_maquina: g.serial_maquina ?? '',
      serial_router: g.serial_router ?? '',
      serial_ups: g.serial_ups ?? '',
      novedad_estado_inicial: r.novedadPrevia ?? '',
      id_estado_inicial: g.id_estado_inicial != null ? String(g.id_estado_inicial) : '',
      id_tipo_mantenimiento: g.id_tipo_mantenimiento ?? '',
      id_modalidad: this.o.id_modalidad ?? 1,
      actividades_realizadas: g.actividades_realizadas ?? '',
      pendientes: g.pendientes ?? '',
      id_estado_maquina: g.id_estado_maquina != null ? String(g.id_estado_maquina) : '',
      id_calificacion: g.id_calificacion != null ? String(g.id_calificacion) : '',
      soporte_remoto: g.soporte_remoto ?? '',
      administrador_punto: g.administrador_punto ?? '',
      celular_encargado: g.celular_encargado ?? ''
    };
    this.tieneNovedadPrevio = g.tiene_novedad ? '1' : '0';
    this.detalleNovedad = g.detalle_novedad ?? '';
    // Remisión guardada primero, luego las disponibles
    this.remisiones = [];
    if (g.numero_remision) this.remisiones.push({ numero_remision: g.numero_remision, texto: g.numero_remision + ' (Guardada)' });
    (r.remisiones || []).forEach((x: any) => {
      if (x.numero_remision !== g.numero_remision) this.remisiones.push({ numero_remision: x.numero_remision, texto: x.numero_remision });
    });
    // Pinta ya la orden para que existan novedades y repuestos antes de usarlos.
    this.cdr.detectChanges();
    setTimeout(async () => {
      if (r.repuestosGuardados?.length > 0) this.rep.establecer(r.repuestosGuardados.map((x: any) => ({ id: x.id, nombre: x.nombre, cantidad: x.cantidad, origen: x.origen })));
      const ids = await this.nov.consultar();
      this.nov.fusionar(ids);
      this.novCargadas = true;
    });
  }

  recalcular() {
    this.f.tiempo_servicio = calcularTiempo(this.f.hora_entrada, this.f.hora_salida);
  }

  cambioRepuestos(l: RepTec[]) {
    this.repuestos = l;
    this.jsonRepuestos = JSON.stringify(l);
  }

  async validarYActualizar() {
    const firma = this.firma.tieneFirma() ? this.firma.dataUrl() : '';
    let tiempo = this.f.tiempo_servicio;
    if (tiempo === '00:00' || !tiempo) tiempo = this.f.tiempo_servicio = calcularTiempo(this.f.hora_entrada, this.f.hora_salida);
    if (tiempo === '00:00') return alert('Selecciona la hora de entrada y salida.');
    if (!this.f.id_tipo_mantenimiento) return alert('Selecciona el Tipo de Servicio.');
    if (!this.f.numero_remision) return alert('Selecciona un número de remisión.');
    if (!this.f.id_estado_maquina) return alert('Selecciona el Estado Final.');
    this.f.actividades_realizadas = componerActividades(this.f.novedad_estado_inicial, this.f.actividades_realizadas);
    if (!this.f.actividades_realizadas.trim()) return alert('Describe las actividades.');
    const tipoTxt = String(this.d.tiposManto?.find((x: any) => String(x.id_tipo_mantenimiento) === String(this.f.id_tipo_mantenimiento))?.nombre_completo ?? '');
    if (tipoTxt.toUpperCase().trim().includes('CORRECTIVO') && this.repuestos.length === 0) {
      if (!confirm('¡ADVERTENCIA!\n\nEste servicio es Mantenimiento CORRECTIVO pero NO has agregado repuestos.\nEsto es inusual.\n\n¿Estás seguro de guardar sin repuestos?')) return;
    }
    if (!confirm('¿Estás seguro de guardar estos cambios?')) return;

    const fd = new FormData();
    Object.entries(this.f).forEach(([k, v]) => fd.append(k, String(v ?? '')));
    fd.append('id_ordenes_servicio', String(this.o.id_ordenes_servicio));
    fd.append('json_repuestos', this.jsonRepuestos);
    fd.append('tiene_novedad', this.nov.actuales.length > 0 ? '1' : this.nov.gestionada ? '0' : this.tieneNovedadPrevio);
    fd.append('novedades_seleccionadas', this.nov.actuales.join(','));
    fd.append('novedades_gestionada', this.nov.gestionada ? '1' : '0');
    fd.append('detalle_novedad', this.detalleNovedad);
    fd.append('firma_base64', firma);
    this.enviando = true;
    try {
      const data: any = await this.api.post('tecnicoReporteEditar', 'actualizar', fd);
      if (data.success) {
        await Swal.fire('¡Actualizado!', data.msj, 'success');
        this.router.navigateByUrl('/tecnicoProgramacion');
      } else {
        this.enviando = false;
        Swal.fire('Error', data.msj, 'error');
      }
    } catch (e: any) {
      this.enviando = false;
      if (e?.status === 401 || e?.status === 403) Swal.fire('Sesión Expirada', 'Tu sesión se cerró. Abre una nueva pestaña, inicia sesión y vuelve a intentar.', 'warning');
      else Swal.fire('Error de Red', 'Fallo de conexión. Verifica tu internet.', 'error');
    }
  }
}
