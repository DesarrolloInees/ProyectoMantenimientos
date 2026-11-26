import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Titulo } from '../core/ui';
import { Icono } from './icono';
import { MenuLateral, MenuMotorizado } from './menu-lateral';

/**
 * Armazón del motorizado: barra azul noche, contenido y menú lateral. Reemplaza la barra general en el nivel 3.
 * Debe ser Eager: aloja el router-outlet de pantallas portadas de PHP que asignan campos después de un `await`;
 * con OnPush, Angular no revisaría esas pantallas al llegar los datos y quedarían en blanco.
 */
@Component({
  selector: 'app-armazon-motorizado',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterOutlet, RouterLink, Icono, MenuLateral],
  template: `
    <div class="m-app">
      <header class="m-barra">
        <div class="m-barra-in" [class.m-barra-angosta]="esInicio()">
          @if (esInicio()) {
            <a routerLink="/inicio" class="m-logo" aria-label="INEES, inicio">
              <img src="marca/inees-logo-sobre-azul.svg" alt="INEES" width="94" height="28" />
            </a>
          } @else {
            <a routerLink="/inicio" class="m-volver" aria-label="Volver a Hoy" title="Volver a Hoy"><app-icono nombre="arrow-left" /></a>
            <p class="m-barra-titulo">{{ titulo.valor() }}</p>
          }
          <button
            type="button"
            class="m-menu-boton"
            (click)="menu.abrir()"
            aria-haspopup="dialog"
            [attr.aria-expanded]="menu.abierto()"
          >
            <app-icono nombre="menu" /><span>Menú</span>
          </button>
        </div>
      </header>
      <main class="m-main" [class.m-main-inicio]="esInicio()">
        <router-outlet />
      </main>
      <app-menu-lateral />
    </div>
  `
})
export class ArmazonMotorizado {
  readonly titulo = inject(Titulo);
  readonly menu = inject(MenuMotorizado);
  private router = inject(Router);
  readonly esInicio = signal(this.rutaInicio(this.router.url));

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe((e) => this.esInicio.set(this.rutaInicio((e as NavigationEnd).urlAfterRedirects)));
  }

  private rutaInicio(url: string) {
    const ruta = url.split('?')[0].split('#')[0];
    return ruta === '/' || ruta === '/inicio';
  }
}
