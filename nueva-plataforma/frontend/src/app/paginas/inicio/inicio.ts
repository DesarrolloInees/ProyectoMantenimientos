import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { Titulo, fmt } from '../../core/ui';
import { HoyMotorizado } from '../../motorizado/hoy';
import { Icono } from '../../motorizado/icono';

interface Acceso {
  ruta: string;
  icono: string;
  titulo: string;
  desc?: string;
}

interface Seccion {
  titulo: string;
  items: Acceso[];
}

/**
 * Port de app/views/inicio/inicioVista.php. Motorizado: pantalla Hoy. Oficina: la misma banda azul noche con el saludo
 * y el día, y paneles blancos con filas que llevan a cada pantalla (una sola acción principal, verde).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-inicio',
  imports: [RouterLink, HoyMotorizado, Icono],
  template: `
    @if (nivel === 3) {
      <app-hoy-motorizado />
    } @else {
      <section class="m-banda o-banda" aria-labelledby="o-saludo">
        <div class="o-banda-in">
          <h1 id="o-saludo" class="m-saludo">Hola, {{ nombre() }}</h1>
          <p class="m-fecha">{{ fecha }}</p>
          @if (nivel !== 4 && nivel !== 5 && d) {
            @if (tieneEstadisticas) {
              <p class="m-avance o-cifras">
                <span><b>{{ miles(d.estadisticas.ordenes_mes) }}</b> servicios este mes</span>
                <span><b>{{ miles(d.estadisticas.clientes) }}</b> clientes activos</span>
                <span><b>{{ miles(d.estadisticas.tecnicos) }}</b> técnicos activos</span>
              </p>
            } @else {
              <p class="m-avance o-cifras">Las cifras del mes no se pudieron cargar.</p>
            }
          }
        </div>
        <div class="o-banda-franjas" aria-hidden="true"><span></span><span></span><span></span></div>
      </section>

      @if (nivel === 4) {
        <div class="o-inicio o-inicio-angosto">
          <section class="m-panel">
            <div class="m-fila-titulo">
              <span class="m-icono-caja"><app-icono nombre="file-text" /></span>
              <div>
                <h2 class="m-h2-fuerte">Servicios en PDF</h2>
                <p class="m-sub">Consulte y descargue el reporte en PDF de cada servicio realizado.</p>
              </div>
            </div>
            <a routerLink="/serviciosPdf" class="m-boton m-boton-pri"><app-icono nombre="search" />Consultar servicios</a>
          </section>
        </div>
      } @else if (nivel === 5) {
        <div class="o-inicio">
          @for (columna of columnasSupervisor; track $index) {
          <div class="o-inicio-col">
          @for (s of columna; track s.titulo) {
            <section class="m-panel m-lista" [attr.aria-label]="s.titulo">
              <h2 class="m-h2-fuerte">{{ s.titulo }}</h2>
              <ul class="m-filas">
                @for (o of s.items; track o.ruta) {
                  <li>
                    <a class="m-fila" [routerLink]="'/' + o.ruta">
                      <span class="m-icono-caja"><app-icono [nombre]="o.icono" /></span>
                      <span class="m-fila-txt">
                        <span class="m-fila-nombre">{{ o.titulo }}</span>
                        <span class="m-fila-sub">{{ o.desc }}</span>
                      </span>
                      <app-icono nombre="chevron-right" class="m-fila-flecha" />
                    </a>
                  </li>
                }
              </ul>
            </section>
          }
          </div>
          }
        </div>
      } @else {
        <div class="o-inicio">
          <section class="m-panel m-lista" aria-labelledby="o-servicios">
            <h2 id="o-servicios" class="m-h2-fuerte">Servicios</h2>
            <div class="m-acciones o-accion-principal">
              <a routerLink="/ordenCrear" class="m-boton m-boton-pri"><app-icono nombre="plus" />Crear servicio</a>
            </div>
            <ul class="m-filas">
              @for (o of servicios; track o.ruta) {
                <li>
                  <a class="m-fila" [routerLink]="'/' + o.ruta">
                    <span class="m-icono-caja"><app-icono [nombre]="o.icono" /></span>
                    <span class="m-fila-txt">
                      <span class="m-fila-nombre">{{ o.titulo }}</span>
                      <span class="m-fila-sub">{{ o.desc }}</span>
                    </span>
                    <app-icono nombre="chevron-right" class="m-fila-flecha" />
                  </a>
                </li>
              }
            </ul>
          </section>

          <section class="m-panel m-lista" aria-labelledby="o-reportes">
            <h2 id="o-reportes" class="m-h2-fuerte">Reportes</h2>
            <ul class="m-filas">
              @for (o of reportes; track o.ruta) {
                <li>
                  <a class="m-fila" [routerLink]="'/' + o.ruta">
                    <span class="m-icono-caja"><app-icono [nombre]="o.icono" /></span>
                    <span class="m-fila-txt">
                      <span class="m-fila-nombre">{{ o.titulo }}</span>
                      <span class="m-fila-sub">{{ o.desc }}</span>
                    </span>
                    <app-icono nombre="chevron-right" class="m-fila-flecha" />
                  </a>
                </li>
              }
            </ul>
          </section>

          <section class="m-panel o-panel-ancho" aria-labelledby="o-config">
            <h2 id="o-config" class="m-h2-fuerte">Configuración</h2>
            <ul class="o-atajos">
              @for (m of modulos; track m.ruta) {
                <li>
                  <a class="o-atajo" [routerLink]="'/' + m.ruta"><app-icono [nombre]="m.icono" />{{ m.titulo }}</a>
                </li>
              }
            </ul>
          </section>
        </div>
      }
    }
  `
})
export class Inicio implements OnInit {
  private api = inject(Api);
  private auth = inject(Auth);
  d: any = null;

  readonly fecha = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date())
    .replace(',', '');

  readonly nombre = computed(() => {
    const n = (this.auth.sesion()?.usuario_name || '').trim().split(/\s+/)[0] || '';
    return n ? n[0]!.toUpperCase() + n.slice(1).toLowerCase() : 'de nuevo';
  });

  readonly servicios: Acceso[] = [
    { ruta: 'ordenVer', icono: 'list-checks', titulo: 'Gestionar servicios', desc: 'Servicios por día, estados y asignaciones' },
    { ruta: 'ordenDetalleBuscar', icono: 'search', titulo: 'Buscar servicio', desc: 'Por remisión, máquina, punto o técnico' },
    { ruta: 'programacionCrear', icono: 'calendar-days', titulo: 'Programación de rutas', desc: 'Programar los puntos de la semana por técnico' },
    { ruta: 'clienteVer', icono: 'users', titulo: 'Clientes', desc: 'Información y sedes' }
  ];

  readonly reportes: Acceso[] = [
    { ruta: 'reporteEjecutivo', icono: 'chart-pie', titulo: 'Reporte ejecutivo', desc: 'Indicadores y gráficas del periodo' },
    { ruta: 'reporteTecnico', icono: 'chart-line', titulo: 'Reporte técnico', desc: 'Productividad por técnico' },
    { ruta: 'reporteRepuesto', icono: 'puzzle', titulo: 'Reporte de repuestos', desc: 'Consumo de materiales' },
    { ruta: 'ordenReporte', icono: 'file-spreadsheet', titulo: 'Servicios en Excel', desc: 'Descarga por rango de fechas' }
  ];

  readonly modulos: Acceso[] = [
    { ruta: 'usuarioVer', icono: 'key-round', titulo: 'Usuarios' },
    { ruta: 'tecnicoVer', icono: 'user-cog', titulo: 'Técnicos' },
    { ruta: 'maquinaVer', icono: 'gauge', titulo: 'Máquinas' },
    { ruta: 'puntoVer', icono: 'map-pinned', titulo: 'Puntos' },
    { ruta: 'repuestoVer', icono: 'puzzle', titulo: 'Repuestos' },
    { ruta: 'tarifaVer', icono: 'banknote', titulo: 'Tarifas' }
  ];

  readonly seccionesSupervisor: Seccion[] = [
    {
      titulo: 'Gestión operativa y servicios',
      items: [
        { ruta: 'ordenVer', icono: 'list-checks', titulo: 'Revisar servicios', desc: 'Órdenes y estado de los servicios asignados' },
        { ruta: 'cronometroAdmin', icono: 'timer', titulo: 'Cronometrar servicios técnicos', desc: 'Tiempos de los servicios realizados' },
        { ruta: 'ordenDetalleBuscar', icono: 'search', titulo: 'Buscar servicio', desc: 'Búsqueda detallada de órdenes' },
        { ruta: 'controlRemisionVer', icono: 'ticket', titulo: 'Administrar remisiones', desc: 'Control y asignación de remisiones' }
      ]
    },
    {
      titulo: 'Reportes y descargas',
      items: [
        { ruta: 'reporteTecnico', icono: 'chart-line', titulo: 'Reporte de técnicos', desc: 'Rendimiento y productividad de la flota' },
        { ruta: 'reporteEjecutivo', icono: 'chart-pie', titulo: 'Reporte ejecutivo', desc: 'Resumen consolidado de la operación' },
        { ruta: 'exportarExcel', icono: 'file-spreadsheet', titulo: 'Excel de programación', desc: 'Programación de rutas de los motorizados' },
        { ruta: 'ordenReporte', icono: 'file-spreadsheet', titulo: 'Excel de servicios', desc: 'Detalle por tipo de mantenimiento' },
        { ruta: 'horaExtraAdmin', icono: 'clock-plus', titulo: 'Horas extra', desc: 'Revisar y aprobar horas extra' },
        { ruta: 'parqueaderoAdmin', icono: 'parking-meter', titulo: 'Parqueaderos', desc: 'Revisar facturas de parqueadero' }
      ]
    },
    {
      titulo: 'Repuestos e inventario',
      items: [
        { ruta: 'repuestoVer', icono: 'puzzle', titulo: 'Repuestos', desc: 'Catálogo y existencias de repuestos' },
        { ruta: 'inventarioTecnicoVer', icono: 'boxes', titulo: 'Inventario de técnicos', desc: 'Repuestos asignados a cada motorizado' }
      ]
    }
  ];

  /** Gestión y repuestos a la izquierda, reportes (la lista larga) a la derecha: sin huecos entre paneles. */
  readonly columnasSupervisor: Seccion[][] = [
    [this.seccionesSupervisor[0], this.seccionesSupervisor[2]],
    [this.seccionesSupervisor[1]]
  ];

  constructor() {
    inject(Titulo).set('Inicio');
  }

  get nivel() {
    return this.auth.nivel;
  }

  get tieneEstadisticas() {
    return this.d?.estadisticas && Object.keys(this.d.estadisticas).length > 0;
  }

  miles(n: any) {
    return fmt.miles(n);
  }

  async ngOnInit() {
    // El motorizado tiene su propia pantalla (HoyMotorizado), que carga sus datos.
    if (this.nivel === 3) return;
    this.d = await this.api.get('inicio', 'index');
  }
}
