import { ChangeDetectionStrategy, Component, HostListener, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Auth } from '../core/auth';
import { Titulo } from '../core/ui';
import { grupoDeRuta, menuPorRol, rutaBase } from './menu';
import { MenuOficina, MenuOficinaEstado, iniciales } from './menu-oficina';
import { TurnoModal } from './turno-modal';
import { ArmazonMotorizado } from '../motorizado/armazon';
import { Icono } from '../motorizado/icono';

const USUARIO = '__usuario';

/**
 * Armazón de toda la plataforma (port de app/views/plantillaVista.php).
 * Motorizado (nivel 3): su propio armazón. Oficina: barra azul noche con los grupos del menú; en pantallas de menos de
 * 1280 px los grupos pasan al menú lateral. Debe ser Eager: aloja pantallas portadas de PHP que asignan campos después
 * de un `await`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TurnoModal, ArmazonMotorizado, Icono, MenuOficina],
  template: `
    @if (auth.nivel === 3) {
      <app-armazon-motorizado />
      <app-turno-modal />
    } @else {
      <div class="o-app">
        <header class="o-barra">
          <div class="o-barra-in">
            <a routerLink="/inicio" class="o-logo" aria-label="INEES, inicio">
              <img src="marca/inees-logo-sobre-azul.svg" alt="INEES" width="94" height="28" />
            </a>

            <nav class="o-nav" [class.o-suprimir]="suprimirHover()" (mouseleave)="suprimirHover.set(false)" aria-label="Principal">
              <ul class="o-nav-lista">
                @for (g of menu(); track g.texto) {
                  <li class="o-grupo" [class.o-activo]="g.texto === grupoActivo()" [class.o-abierto]="desplegado() === g.texto">
                    @if (g.ruta) {
                      <a class="o-nav-item" [routerLink]="'/' + g.ruta" [attr.aria-current]="g.texto === grupoActivo() ? 'page' : null">
                        {{ g.texto }}
                      </a>
                    } @else {
                      <button
                        type="button"
                        class="o-nav-item"
                        aria-haspopup="true"
                        [attr.aria-expanded]="desplegado() === g.texto"
                        (click)="alternar(g.texto)"
                      >
                        {{ g.texto }}<app-icono nombre="chevron-down" class="o-nav-flecha" />
                      </button>
                      <div class="o-desplegable" [class.o-dos-columnas]="g.columnas === 2" [class.o-derecha]="g.alinearDerecha">
                        <ul>
                          @for (it of g.items; track $index) {
                            @if (it.seccion) {
                              <li class="o-seccion">{{ it.texto }}</li>
                            } @else {
                              <li>
                                <a class="o-opcion" [routerLink]="'/' + it.ruta" routerLinkActive="o-opcion-activa" ariaCurrentWhenActive="page">{{ it.texto }}</a>
                              </li>
                            }
                          }
                        </ul>
                      </div>
                    }
                  </li>
                }
              </ul>
            </nav>

            <div class="o-usuario" [class.o-abierto]="desplegado() === usuarioId">
              <button
                type="button"
                class="o-usuario-boton"
                aria-haspopup="true"
                [attr.aria-expanded]="desplegado() === usuarioId"
                [attr.aria-label]="'Cuenta de ' + nombre()"
                (click)="alternar(usuarioId)"
              >
                <span class="m-avatar o-avatar" aria-hidden="true">{{ ini() }}</span>
                <span class="o-usuario-txt">
                  <span class="o-usuario-nombre">{{ nombre() }}</span>
                  <span class="o-usuario-cargo">{{ cargo() }}</span>
                </span>
                <app-icono nombre="chevron-down" class="o-nav-flecha" />
              </button>
              <div class="o-desplegable o-derecha o-desplegable-usuario">
                <div class="o-cuenta">
                  <p class="o-cuenta-nombre">{{ nombre() }}</p>
                  <p class="o-cuenta-cargo">{{ cargo() }}</p>
                </div>
                <button type="button" class="o-opcion o-salir" (click)="salir()"><app-icono nombre="log-out" />Cerrar sesión</button>
              </div>
            </div>

            <button
              type="button"
              class="m-menu-boton o-menu-boton"
              (click)="menuLateral.abrir()"
              aria-haspopup="dialog"
              [attr.aria-expanded]="menuLateral.abierto()"
            >
              <app-icono nombre="menu" /><span>Menú</span>
            </button>
          </div>
        </header>

        @if (!esInicio()) {
          <!-- El título de la pantalla continúa la barra: un solo marco azul noche, como en el motorizado y el ingreso. -->
          <div class="o-titular">
            <div class="o-titular-in">
              <h1 class="o-titulo">{{ titulo.valor() }}</h1>
            </div>
            <div class="o-banda-franjas o-titular-franjas" aria-hidden="true"><span></span><span></span><span></span></div>
          </div>
        }
        <main class="o-main" [class.o-main-inicio]="esInicio()">
          <router-outlet />
        </main>

        <footer class="o-pie">INEES S.A.S. · Mantenimiento de equipos de manejo de efectivo · © {{ anio }}</footer>

        <app-menu-oficina [menu]="menu()" [activo]="grupoActivo()" />
      </div>
    }
  `
})
export class Layout {
  auth = inject(Auth);
  titulo = inject(Titulo);
  readonly menuLateral = inject(MenuOficinaEstado);
  private router = inject(Router);

  readonly usuarioId = USUARIO;
  readonly anio = new Date().getFullYear();
  readonly url = signal(this.router.url);
  readonly desplegado = signal<string | null>(null);
  /** Después de navegar desde un desplegable abierto con el mouse, no se reabre hasta que el mouse salga de la barra. */
  readonly suprimirHover = signal(false);

  readonly menu = computed(() => menuPorRol(Number(this.auth.sesion()?.nivel_acceso ?? 0)));
  readonly grupoActivo = computed(() => grupoDeRuta(this.menu(), this.url()));
  readonly esInicio = computed(() => (rutaBase(this.url()) || 'inicio') === 'inicio');
  readonly nombre = computed(() => this.auth.sesion()?.usuario_name || 'Usuario');
  readonly cargo = computed(() => this.auth.sesion()?.usuario_cargo || 'Colaborador');
  readonly ini = computed(() => iniciales(this.nombre()));

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e) => {
      this.url.set((e as NavigationEnd).urlAfterRedirects);
      const enfocado = document.activeElement as HTMLElement | null;
      const desdeLaBarra = !!enfocado?.closest('.o-barra');
      if (this.desplegado() !== null || desdeLaBarra) this.suprimirHover.set(true);
      this.desplegado.set(null);
      // El foco dentro del desplegable lo mantendría abierto (:focus-within) en la pantalla nueva.
      if (desdeLaBarra) enfocado!.blur();
      let r = this.router.routerState.snapshot.root;
      while (r.firstChild) r = r.firstChild;
      const t = r.data?.['titulo'];
      if (t) this.titulo.set(t);
    });
  }

  alternar(id: string) {
    this.suprimirHover.set(false);
    this.desplegado.update((d) => (d === id ? null : id));
  }

  @HostListener('document:click', ['$event'])
  clicFuera(e: MouseEvent) {
    if (this.desplegado() === null) return;
    const t = e.target as HTMLElement | null;
    if (!t?.closest('.o-grupo, .o-usuario')) this.desplegado.set(null);
  }

  @HostListener('document:keydown.escape')
  escape() {
    if (this.desplegado() === null) return;
    this.desplegado.set(null);
    this.suprimirHover.set(true);
  }

  salir() {
    this.desplegado.set(null);
    this.auth.logout();
  }
}

/** Página 404 (index.php: "Error 404 - Página no encontrada o acceso denegado."). */
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-no-encontrado',
  imports: [RouterLink, Icono],
  template: `
    <div class="m-panel o-vacio">
      <div class="m-vacio">
        <div class="m-vacio-icono m-vacio-error"><app-icono nombre="circle-alert" /></div>
        <h2 class="m-vacio-titulo">Esta página no existe o no tiene acceso</h2>
        <p class="m-sub m-vacio-texto">Revise la dirección o pida a un administrador el permiso para esta pantalla.</p>
        <a routerLink="/inicio" class="m-boton m-boton-sec o-boton-auto"><app-icono nombre="house" />Volver al inicio</a>
      </div>
    </div>
  `
})
export class NoEncontrado {
  constructor() {
    inject(Titulo).set('Página no encontrada');
  }
}
