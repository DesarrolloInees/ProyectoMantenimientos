import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injectable,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Auth } from '../core/auth';
import { Icono } from '../motorizado/icono';
import { PanelDeslizable } from '../motorizado/movimiento';
import { GrupoMenu } from './menu';

/** Estado del menú lateral de oficina (lo abre el botón «Menú» de la barra en pantallas medianas y pequeñas). */
@Injectable({ providedIn: 'root' })
export class MenuOficinaEstado {
  readonly abierto = signal(false);
  abrir() {
    this.abierto.set(true);
  }
}

/** Iniciales para el avatar: «Admin Local» → «AL». */
export function iniciales(nombre: string): string {
  return (
    nombre
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]!.toUpperCase())
      .join('') || 'U'
  );
}

/**
 * Menú lateral de oficina: el mismo panel azul noche del motorizado (entra desde la derecha con resorte, se cierra con
 * la X, el fondo, Escape o arrastrándolo). Los grupos son acordeones; se abre solo el de la pantalla actual.
 */
@Component({
  selector: 'app-menu-oficina',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, Icono],
  template: `
    <div class="m-capa" [class.m-oculto]="!visible()" [attr.inert]="visible() ? null : ''">
      <div #fondo class="m-capa-fondo" (click)="cerrar()"></div>
      <nav #panel class="m-menu" role="dialog" aria-modal="true" aria-labelledby="o-menu-nombre" (keydown.escape)="cerrar()">
        <div class="m-menu-cab">
          <span class="m-avatar" aria-hidden="true">{{ inicialesUsuario() }}</span>
          <div class="m-menu-quien">
            <p id="o-menu-nombre" class="m-menu-nombre">{{ nombre() }}</p>
            <p class="m-menu-cargo">{{ cargo() }}</p>
          </div>
          <button #cerrarBtn type="button" class="m-menu-cerrar" (click)="cerrar()" aria-label="Cerrar menú">
            <app-icono nombre="x" />
          </button>
        </div>

        <div class="m-menu-cuerpo o-menu-cuerpo">
          <ul>
            @for (g of menu(); track g.texto) {
              <li>
                @if (g.ruta) {
                  <a
                    class="m-menu-item"
                    [routerLink]="'/' + g.ruta"
                    routerLinkActive="m-activo"
                    ariaCurrentWhenActive="page"
                    (click)="cerrar()"
                  >
                    <app-icono [nombre]="g.icono" class="m-menu-icono" />
                    <span class="m-menu-item-txt">{{ g.texto }}</span>
                  </a>
                } @else {
                  <button
                    type="button"
                    class="m-menu-item o-acordeon"
                    [class.o-acordeon-activo]="g.texto === activo()"
                    [attr.aria-expanded]="abierto() === g.texto"
                    [attr.aria-controls]="'o-sub-' + $index"
                    (click)="alternar(g)"
                  >
                    <app-icono [nombre]="g.icono" class="m-menu-icono" />
                    <span class="m-menu-item-txt">{{ g.texto }}</span>
                    <app-icono nombre="chevron-down" class="o-acordeon-flecha" />
                  </button>
                  @if (abierto() === g.texto) {
                    <ul class="o-sub" [id]="'o-sub-' + $index">
                      @for (it of g.items; track $index) {
                        @if (it.seccion) {
                          <li class="o-sub-seccion">{{ it.texto }}</li>
                        } @else {
                          <li>
                            <a
                              class="o-sub-item"
                              [routerLink]="'/' + it.ruta"
                              routerLinkActive="m-activo"
                              ariaCurrentWhenActive="page"
                              (click)="cerrar()"
                              >{{ it.texto }}</a
                            >
                          </li>
                        }
                      }
                    </ul>
                  }
                }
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
export class MenuOficina implements AfterViewInit {
  readonly menu = input.required<GrupoMenu[]>();
  /** Grupo de la pantalla actual. */
  readonly activo = input<string | null>(null);

  readonly estado = inject(MenuOficinaEstado);
  private auth = inject(Auth);

  private panelRef = viewChild.required<ElementRef<HTMLElement>>('panel');
  private fondoRef = viewChild.required<ElementRef<HTMLElement>>('fondo');
  private cerrarBtn = viewChild.required<ElementRef<HTMLButtonElement>>('cerrarBtn');
  private panel: PanelDeslizable | null = null;

  readonly visible = signal(false);
  readonly abierto = signal<string | null>(null);

  readonly nombre = computed(() => this.auth.sesion()?.usuario_name || 'Usuario');
  readonly cargo = computed(() => this.auth.sesion()?.usuario_cargo || 'Colaborador');
  readonly inicialesUsuario = computed(() => iniciales(this.nombre()));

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

  alternar(g: GrupoMenu) {
    this.abierto.update((a) => (a === g.texto ? null : g.texto));
  }

  private mostrar() {
    if (this.visible()) return;
    this.abierto.set(this.activo());
    this.visible.set(true);
    document.documentElement.style.overflow = 'hidden';
    this.panel?.abrir();
    setTimeout(() => this.cerrarBtn().nativeElement.focus({ preventScroll: true }), 30);
  }

  cerrar() {
    if (!this.visible()) return;
    this.panel?.cerrar();
  }

  private ocultar() {
    this.visible.set(false);
    this.estado.abierto.set(false);
    document.documentElement.style.overflow = '';
    (document.querySelector('.o-menu-boton') as HTMLElement | null)?.focus({ preventScroll: true });
  }

  salir() {
    this.cerrar();
    this.auth.logout();
  }
}
