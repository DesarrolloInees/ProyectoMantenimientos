import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';

const DIA = new Intl.DateTimeFormat('es-CO', { weekday: 'long' });
const dos = (n: number) => String(n).padStart(2, '0');

function ahora() {
  const d = new Date();
  const dia = DIA.format(d);
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)} ${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()} · ${dos(d.getHours())}:${dos(d.getMinutes())}`;
}

/**
 * Armazón de las pantallas de ingreso y recuperación de contraseña:
 * campo azul noche con la marca y una hoja blanca con el contenido.
 * Estilos en src/acceso.css (clases ac-*); variables de .m-app.
 */
@Component({
  selector: 'app-acceso',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="m-app ac">
      <section class="ac-campo">
        <div class="ac-franjas" aria-hidden="true"><span></span><span></span><span></span></div>
        <img class="ac-logo" src="marca/inees-logo-sobre-azul.svg" alt="INEES Secure Ai Systems" width="1044" height="311" />
        <div class="ac-presenta">
          <h1 class="ac-nombre">INEES <span>Técnicos</span></h1>
          <p class="ac-bajada">Programación, servicios en campo y reportes del mantenimiento de equipos de efectivo.</p>
          <p class="ac-hoy">{{ hoy() }}</p>
        </div>
      </section>
      <main class="ac-hoja">
        <div class="ac-hoja-in"><ng-content /></div>
        <footer class="ac-pie">INEES S.A.S. · © {{ anio }}</footer>
      </main>
    </div>
  `
})
export class Acceso {
  readonly hoy = signal(ahora());
  readonly anio = new Date().getFullYear();

  constructor() {
    const reloj = setInterval(() => this.hoy.set(ahora()), 15_000);
    inject(DestroyRef).onDestroy(() => clearInterval(reloj));
  }
}
