import { ChangeDetectionStrategy, Component, ElementRef, OnInit, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { Icono } from '../../motorizado/icono';
import { Acceso } from './acceso';

/** Ingreso (antes app/views/login/loginVista.php + js/login/login.js). */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-login',
  imports: [RouterLink, Acceso, Icono],
  template: `
    <app-acceso>
      <h2 class="ac-titulo">Ingresar</h2>
      <p class="ac-ayuda">Usa el usuario y la contraseña que te asignó la oficina.</p>

      @if (exito()) {
        <p class="ac-ok" role="status"><app-icono nombre="circle-check" /><span>{{ exito() }}</span></p>
      }

      <form class="ac-form" (submit)="ingresar($event)" novalidate>
        <div class="ac-grupo">
          <label for="usuario">Usuario</label>
          <input #campoUsuario id="usuario" name="usuario" type="text" class="ac-input"
            autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next"
            [attr.aria-invalid]="faltaUsuario() || null" [attr.aria-describedby]="faltaUsuario() ? 'usuario-error' : null"
            (input)="faltaUsuario.set(false)" />
          @if (faltaUsuario()) {
            <p id="usuario-error" class="ac-error-campo">Escribe tu usuario.</p>
          }
        </div>

        <div class="ac-grupo">
          <label for="password">Contraseña</label>
          <div class="ac-con-boton">
            <input #campoPassword id="password" name="password" [type]="ver() ? 'text' : 'password'" class="ac-input"
              autocomplete="current-password" enterkeyhint="go"
              [attr.aria-invalid]="errorPassword() ? true : null" [attr.aria-describedby]="errorPassword() ? 'password-error' : null"
              (input)="errorPassword.set('')" (keydown)="mayusculas($event)" (keyup)="mayusculas($event)" (blur)="mayus.set(false)" />
            <button type="button" class="ac-ver" aria-controls="password" [attr.aria-pressed]="ver()" (click)="ver.set(!ver())">
              {{ ver() ? 'Ocultar' : 'Mostrar' }}
            </button>
          </div>
          @if (errorPassword()) {
            <p id="password-error" class="ac-error-campo">{{ errorPassword() }}</p>
          }
          @if (mayus()) {
            <p class="ac-aviso" role="status"><app-icono nombre="arrow-big-up" />Bloq Mayús está activado</p>
          }
        </div>

        @if (error()) {
          <div class="m-error" role="alert"><app-icono nombre="circle-alert" /><span>{{ error() }}</span></div>
        }

        <button type="submit" class="ac-btn" [disabled]="cargando()" [attr.aria-busy]="cargando() || null">
          @if (cargando()) {
            <span class="ac-btn-franjas" aria-hidden="true"><i></i><i></i><i></i></span>
            Verificando…
          } @else {
            Ingresar
          }
        </button>
      </form>

      <a routerLink="/solicitarCodigo" class="ac-enlace">¿Olvidaste tu contraseña?</a>
    </app-acceso>
  `
})
export class Login implements OnInit {
  private api = inject(Api);
  private auth = inject(Auth);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private campoUsuario = viewChild.required<ElementRef<HTMLInputElement>>('campoUsuario');
  private campoPassword = viewChild.required<ElementRef<HTMLInputElement>>('campoPassword');

  readonly ver = signal(false);
  readonly cargando = signal(false);
  readonly mayus = signal(false);
  readonly faltaUsuario = signal(false);
  readonly errorPassword = signal('');
  readonly error = signal('');
  readonly exito = signal('');

  ngOnInit() {
    document.title = 'Ingresar · INEES Técnicos';
    this.exito.set(this.route.snapshot.queryParamMap.get('success') ?? '');
  }

  mayusculas(e: KeyboardEvent) {
    if (e.getModifierState) this.mayus.set(e.getModifierState('CapsLock'));
  }

  async ingresar(e: Event) {
    e.preventDefault();
    if (this.cargando()) return;
    // Se leen del campo y no de un modelo: el autocompletado del navegador no siempre avisa con un evento.
    const usuario = this.campoUsuario().nativeElement.value;
    const password = this.campoPassword().nativeElement.value;
    const clave = password.trim();
    this.error.set('');
    this.exito.set('');
    this.faltaUsuario.set(usuario.trim() === '');
    this.errorPassword.set(
      clave === '' ? 'Escribe tu contraseña.' : clave.length < 4 ? 'La contraseña debe tener al menos 4 caracteres.' : ''
    );
    if (this.faltaUsuario()) return this.campoUsuario().nativeElement.focus();
    if (this.errorPassword()) return this.campoPassword().nativeElement.focus();

    this.cargando.set(true);
    try {
      const data = await this.api.post('login', 'procesarLogin', { MM_Login: 'form1', usuario, password });
      if (data.status === 'success') {
        await this.auth.cargar(true);
        await this.router.navigateByUrl('/' + data.redirect);
        return;
      }
      this.error.set(data.message || 'Usuario o contraseña incorrectos.');
    } catch {
      this.error.set('No hay conexión con el servidor. Revisa tu conexión a internet e inténtalo de nuevo.');
    }
    this.cargando.set(false);
    const campo = this.campoPassword().nativeElement;
    campo.focus();
    campo.select();
  }
}
