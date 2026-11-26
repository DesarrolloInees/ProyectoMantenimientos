import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injectable,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Api } from '../core/api';
import { Auth } from '../core/auth';
import { TurnoService } from '../layout/turno-modal';
import { Icono } from './icono';
import { PanelDeslizable } from './movimiento';

/** Estado del menú lateral del motorizado (lo abre la barra superior o cualquier pantalla). */
@Injectable({ providedIn: 'root' })
export class MenuMotorizado {
  readonly abierto = signal(false);
  abrir() {
    this.abierto.set(true);
  }
}

interface OpcionMenu {
  texto: string;
  icono: string;
  ruta?: string;
  query?: Record<string, string>;
  accion?: 'entrada';
}

interface ResumenMes {
  total: number;
  filas: { texto: string; n: number }[];
}

const REGISTRAR: OpcionMenu[] = [
  { texto: 'Entrada del día', icono: 'clock', accion: 'entrada' },
  { texto: 'Servicio extra', icono: 'plus', ruta: 'tecnicoProgramacion', query: { extra: '1' } },
  { texto: 'Parqueadero', icono: 'parking-meter', ruta: 'parqueaderoCrear' },
  { texto: 'Hora extra', icono: 'clock-plus', ruta: 'horaExtraCrear' },
  { texto: 'Solicitar inventario', icono: 'package-plus', ruta: 'solicitarInventario' }
];

const CONSULTAR: OpcionMenu[] = [
  { texto: 'Mi programación', icono: 'calendar-days', ruta: 'tecnicoProgramacion' },
  { texto: 'Mi inventario', icono: 'boxes', ruta: 'inventarioTecnicoVer' },
  { texto: 'Historial de servicios', icono: 'search', ruta: 'ordenMovil' },
  { texto: 'Tiempos de servicio', icono: 'timer', ruta: 'cronometroHistorial' },
  { texto: 'Mis parqueaderos', icono: 'file-clock', ruta: 'parqueaderoHistorial' },
  { texto: 'Mis horas extra', icono: 'file-clock', ruta: 'horaExtraHistorial' }
];

@Component({
  selector: 'app-menu-lateral',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, Icono],
  template: `
    <div class="m-capa" [class.m-oculto]="!visible()" [attr.inert]="visible() ? null : ''">
      <div #fondo class="m-capa-fondo" (click)="cerrar()"></div>
      <nav #panel class="m-menu" role="dialog" aria-modal="true" aria-labelledby="m-menu-nombre" (keydown.escape)="cerrar()">
        <div class="m-menu-cab">
          <span class="m-avatar" aria-hidden="true">{{ iniciales() }}</span>
          <div class="m-menu-quien">
            <p id="m-menu-nombre" class="m-menu-nombre">{{ nombre() }}</p>
            <p class="m-menu-cargo">{{ cargo() }}</p>
          </div>
          <button #cerrarBtn type="button" class="m-menu-cerrar" (click)="cerrar()" aria-label="Cerrar menú">
            <app-icono nombre="x" />
          </button>
        </div>

        <div class="m-menu-cuerpo">
          @if (mes(); as m) {
            <div class="m-mes">
              <p class="m-mes-cifra">{{ m.total }}</p>
              <p class="m-mes-texto">servicios en {{ nombreMes }}</p>
              @if (m.filas.length) {
                <ul class="m-mes-lista">
                  @for (f of m.filas; track f.texto) {
                    <li><span>{{ f.texto }}</span><b>{{ f.n }}</b></li>
                  }
                </ul>
              }
            </div>
          }

          <p class="m-menu-grupo" id="m-grupo-registrar">Registrar</p>
          <ul aria-labelledby="m-grupo-registrar">
            @for (o of registrar(); track o.texto) {
              <li>
                @if (o.accion === 'entrada') {
                  <button type="button" class="m-menu-item" (click)="entrada()">
                    <app-icono [nombre]="o.icono" class="m-menu-icono" />
                    <span class="m-menu-item-txt">
                      <span>{{ o.texto }}</span>
                      <span class="m-menu-item-desc">{{ turno.turnoDelDia() ? 'Marcada ' + turno.turnoDelDia()!.hora_entrada + ' · corregir' : 'Marcar o corregir' }}</span>
                    </span>
                  </button>
                } @else {
                  <a class="m-menu-item" [routerLink]="'/' + o.ruta" [queryParams]="o.query" (click)="cerrar()">
                    <app-icono [nombre]="o.icono" class="m-menu-icono" />
                    <span class="m-menu-item-txt">{{ o.texto }}</span>
                  </a>
                }
              </li>
            }
          </ul>

          <p class="m-menu-grupo" id="m-grupo-consultar">Consultar</p>
          <ul aria-labelledby="m-grupo-consultar">
            @for (o of consultar(); track o.texto) {
              <li>
                <a
                  class="m-menu-item"
                  [routerLink]="'/' + o.ruta"
                  routerLinkActive="m-activo"
                  [routerLinkActiveOptions]="{ exact: true }"
                  ariaCurrentWhenActive="page"
                  (click)="cerrar()"
                >
                  <app-icono [nombre]="o.icono" class="m-menu-icono" />
                  <span class="m-menu-item-txt">{{ o.texto }}</span>
                </a>
              </li>
            }
          </ul>
        </div>

        <div class="m-menu-pie">
          <button type="button" class="m-menu-item m-menu-salir" (click)="salir()">
            <app-icono nombre="log-out" class="m-menu-icono" />
            <span class="m-menu-item-txt">Cerrar sesión</span>
          </button>
        </div>
      </nav>
    </div>
  `
})
export class MenuLateral implements AfterViewInit {
  readonly estado = inject(MenuMotorizado);
  readonly turno = inject(TurnoService);
  private auth = inject(Auth);
  private api = inject(Api);

  private panelRef = viewChild.required<ElementRef<HTMLElement>>('panel');
  private fondoRef = viewChild.required<ElementRef<HTMLElement>>('fondo');
  private cerrarBtn = viewChild.required<ElementRef<HTMLButtonElement>>('cerrarBtn');
  private panel: PanelDeslizable | null = null;

  readonly visible = signal(false);
  readonly mes = signal<ResumenMes | null>(null);
  readonly nombreMes = new Intl.DateTimeFormat('es-CO', { month: 'long' }).format(new Date());

  readonly nombre = computed(() => this.auth.sesion()?.usuario_name || 'Motorizado');
  readonly cargo = computed(() => this.auth.sesion()?.usuario_cargo || 'Técnico de campo');
  readonly iniciales = computed(() =>
    this.nombre()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]!.toUpperCase())
      .join('')
  );
  readonly registrar = computed(() => REGISTRAR.filter((o) => o.accion || this.auth.puede(o.ruta!)));
  readonly consultar = computed(() => CONSULTAR.filter((o) => this.auth.puede(o.ruta!)));

  constructor() {
    effect(() => {
      if (this.estado.abierto()) untracked(() => this.mostrar());
    });
  }

  ngAfterViewInit() {
    const panel = this.panelRef().nativeElement;
    this.panel = new PanelDeslizable(panel, this.fondoRef().nativeElement, 'x', () => this.ocultar());
    this.panel.conectarArrastre(panel);
  }

  private mostrar() {
    if (this.visible()) return;
    this.visible.set(true);
    document.documentElement.style.overflow = 'hidden';
    this.panel?.abrir();
    setTimeout(() => this.cerrarBtn().nativeElement.focus({ preventScroll: true }), 30);
    if (!this.mes()) this.cargarMes();
  }

  cerrar() {
    if (!this.visible()) return;
    this.panel?.cerrar();
  }

  private ocultar() {
    this.visible.set(false);
    this.estado.abierto.set(false);
    document.documentElement.style.overflow = '';
    (document.querySelector('.m-menu-boton') as HTMLElement | null)?.focus({ preventScroll: true });
  }

  entrada() {
    this.cerrar();
    this.turno.abrirModal();
  }

  salir() {
    this.cerrar();
    this.auth.logout();
  }

  private async cargarMes() {
    try {
      const d: any = await this.api.get('inicio', 'index');
      const r = d?.resumenTecnicoMes || {};
      const filas = [
        { texto: 'Básico', n: +r.basico || 0 },
        { texto: 'Profundo', n: +r.profundo || 0 },
        { texto: 'Correctivo', n: +r.correctivo || 0 },
        { texto: 'Nueva arquitectura', n: +r.nueva_arquitectura || 0 },
        { texto: 'Fallido', n: +r.fallido || 0 },
        { texto: 'Otros', n: +r.otros || 0 }
      ].filter((f) => f.n > 0);
      this.mes.set({ total: +r.total || 0, filas });
    } catch {
      /* el resumen del mes es secundario: si falla, el menú sigue sirviendo */
    }
  }
}
