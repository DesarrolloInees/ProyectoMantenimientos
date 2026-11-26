import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { Icono } from '../../motorizado/icono';
import { Acceso } from './acceso';

const valor = (e: Event) => (e.target as HTMLInputElement).value;

/** Lista de requisitos de contraseña (misma lógica de cambiarPasswordValidacion.js). */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-requisitos-pwd',
  imports: [Icono],
  template: `
    <ul class="ac-requisitos" aria-label="Requisitos de la contraseña">
      @for (r of lista(); track r.k) {
        <li [class.ac-cumple]="r.ok">
          <app-icono [nombre]="r.ok ? 'circle-check' : 'circle'" />{{ r.t }}
          <span class="sr-only">{{ r.ok ? '(cumplido)' : '(pendiente)' }}</span>
        </li>
      }
    </ul>
  `
})
export class RequisitosPwd {
  readonly pwd = input('');
  readonly lista = computed(() => {
    const p = this.pwd() || '';
    return [
      { k: 'l', t: 'Al menos 8 caracteres', ok: p.length >= 8 },
      { k: 'mi', t: 'Una letra minúscula', ok: /[a-z]/.test(p) },
      { k: 'ma', t: 'Una letra mayúscula', ok: /[A-Z]/.test(p) },
      { k: 'n', t: 'Un número', ok: /\d/.test(p) },
      { k: 's', t: 'Un símbolo: @ $ ! % * ? & o punto', ok: /[@$!%*?&.]/.test(p) }
    ];
  });
}

export function pwdValida(p: string, c: string): boolean {
  return p.length >= 8 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p) && /[@$!%*?&.]/.test(p) && c.length > 0 && p === c;
}

/** Campos «nueva contraseña» + requisitos + «confirmar», compartidos por el cambio obligatorio y el restablecimiento. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-nueva-pwd',
  imports: [RequisitosPwd, Icono],
  template: `
    <div class="ac-grupo">
      <label for="nueva_password">Nueva contraseña</label>
      <div class="ac-con-boton">
        <input id="nueva_password" name="nueva_password" class="ac-input" [type]="v1() ? 'text' : 'password'" autocomplete="new-password"
          required aria-describedby="requisitos-pwd" [value]="p1()" (input)="p1.set(valor($event))" />
        <button type="button" class="ac-ver" aria-controls="nueva_password" [attr.aria-pressed]="v1()" (click)="v1.set(!v1())">
          {{ v1() ? 'Ocultar' : 'Mostrar' }}
        </button>
      </div>
      <app-requisitos-pwd id="requisitos-pwd" [pwd]="p1()" />
    </div>
    <div class="ac-grupo">
      <label for="confirmar_password">Confirmar contraseña</label>
      <div class="ac-con-boton">
        <input id="confirmar_password" name="confirmar_password" class="ac-input" [type]="v2() ? 'text' : 'password'" autocomplete="new-password"
          required [attr.aria-invalid]="p2() && p1() !== p2() ? true : null" [value]="p2()" (input)="p2.set(valor($event))" />
        <button type="button" class="ac-ver" aria-controls="confirmar_password" [attr.aria-pressed]="v2()" (click)="v2.set(!v2())">
          {{ v2() ? 'Ocultar' : 'Mostrar' }}
        </button>
      </div>
      @if (p2()) {
        <p class="ac-coincide" [class.ac-no]="p1() !== p2()" aria-live="polite">
          <app-icono [nombre]="p1() === p2() ? 'check' : 'x'" />
          {{ p1() === p2() ? 'Las contraseñas coinciden.' : 'Las contraseñas no coinciden.' }}
        </p>
      }
    </div>
  `
})
export class NuevaPwd {
  readonly p1 = signal('');
  readonly p2 = signal('');
  readonly v1 = signal(false);
  readonly v2 = signal(false);
  readonly valida = computed(() => pwdValida(this.p1(), this.p2()));
  protected readonly valor = valor;
}

/** Cambio de contraseña obligatorio (antes cambiarPasswordVista.php). */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-cambiar-password',
  imports: [Acceso, NuevaPwd, Icono],
  template: `
    <app-acceso>
      <h2 class="ac-titulo">Cambia tu contraseña</h2>
      <p class="ac-ayuda">Por seguridad, crea una contraseña nueva antes de continuar.</p>
      <form class="ac-form" (submit)="enviar($event, nueva)" novalidate>
        <app-nueva-pwd #nueva class="contents" />
        @if (error()) {
          <div class="m-error" role="alert"><app-icono nombre="circle-alert" /><span>{{ textoError() }}</span></div>
        }
        <button type="submit" class="ac-btn" [disabled]="!nueva.valida() || enviando()" [attr.aria-busy]="enviando() || null">
          @if (enviando()) {
            <span class="ac-btn-franjas" aria-hidden="true"><i></i><i></i><i></i></span>
            Guardando…
          } @else {
            Guardar contraseña
          }
        </button>
      </form>
    </app-acceso>
  `
})
export class CambiarPassword implements OnInit {
  private api = inject(Api);
  private auth = inject(Auth);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  readonly error = signal<string | null>(null);
  readonly enviando = signal(false);
  readonly textoError = computed(() => {
    const errores: Record<string, string> = {
      no_coinciden: 'Las contraseñas no coinciden. Escríbelas de nuevo.',
      no_segura: 'La contraseña no cumple los requisitos de seguridad.',
      error_db: 'No se pudo guardar la contraseña. Inténtalo de nuevo.',
      sin_conexion: 'No hay conexión con el servidor. Revisa tu conexión a internet e inténtalo de nuevo.'
    };
    return errores[this.error()!] ?? 'Ocurrió un error inesperado. Inténtalo de nuevo.';
  });

  async ngOnInit() {
    document.title = 'Cambia tu contraseña · INEES Técnicos';
    const r = await this.api.get('cambiarPassword', 'index');
    if (!r.permitido) {
      this.router.navigateByUrl('/login');
      return;
    }
    this.error.set(this.route.snapshot.queryParamMap.get('error'));
  }

  async enviar(e: Event, nueva: NuevaPwd) {
    e.preventDefault();
    if (!nueva.valida() || this.enviando()) return;
    this.enviando.set(true);
    try {
      const r = await this.api.post('procesarCambioPassword', 'index', { nueva_password: nueva.p1(), confirmar_password: nueva.p2() });
      if (r.status === 'success') {
        await this.auth.cargar(true);
        this.router.navigateByUrl('/inicio');
      } else if (r.redirect === 'login') {
        this.router.navigateByUrl('/login');
      } else {
        this.error.set(r.error);
      }
    } catch {
      this.error.set('sin_conexion');
    } finally {
      this.enviando.set(false);
    }
  }
}

/** Pedir el código de recuperación (antes solicitarCodigoVista.php). */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-solicitar-codigo',
  imports: [RouterLink, Acceso, Icono],
  template: `
    <app-acceso>
      <a routerLink="/login" class="ac-volver"><app-icono nombre="arrow-left" />Volver a ingresar</a>
      <h2 class="ac-titulo">Recuperar contraseña</h2>
      <p class="ac-ayuda">Escribe el correo que tienes registrado y te enviaremos un código de 6 dígitos.</p>
      <form class="ac-form" (submit)="enviar($event)" novalidate>
        <div class="ac-grupo">
          <label for="email">Correo</label>
          <input id="email" name="email" type="email" class="ac-input" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false"
            [attr.aria-invalid]="falta() || null" [attr.aria-describedby]="falta() ? 'email-error' : null"
            [value]="email()" (input)="email.set(valor($event)); falta.set(false)" />
          @if (falta()) {
            <p id="email-error" class="ac-error-campo">Escribe tu correo.</p>
          }
        </div>
        @if (error()) {
          <div class="m-error" role="alert"><app-icono nombre="circle-alert" /><span>{{ error() }}</span></div>
        }
        <button type="submit" class="ac-btn" [disabled]="enviando()" [attr.aria-busy]="enviando() || null">
          @if (enviando()) {
            <span class="ac-btn-franjas" aria-hidden="true"><i></i><i></i><i></i></span>
            Enviando…
          } @else {
            Enviar código
          }
        </button>
      </form>
    </app-acceso>
  `
})
export class SolicitarCodigo implements OnInit {
  private api = inject(Api);
  private router = inject(Router);
  readonly email = signal('');
  readonly falta = signal(false);
  readonly error = signal('');
  readonly enviando = signal(false);
  protected readonly valor = valor;

  ngOnInit() {
    document.title = 'Recuperar contraseña · INEES Técnicos';
  }

  async enviar(e: Event) {
    e.preventDefault();
    if (this.enviando()) return;
    const correo = (e.target as HTMLFormElement).querySelector<HTMLInputElement>('#email')?.value.trim() ?? '';
    this.email.set(correo);
    this.error.set('');
    if (!correo) {
      this.falta.set(true);
      return;
    }
    this.enviando.set(true);
    try {
      await this.api.post('solicitarCodigo', 'enviarCodigo', { email: correo });
      this.router.navigate(['/mensajeEnviado']);
    } catch {
      this.error.set('No hay conexión con el servidor. Revisa tu conexión a internet e inténtalo de nuevo.');
    } finally {
      this.enviando.set(false);
    }
  }
}

/** Aviso de código enviado (antes mensajeEnviadoVista.php). */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-mensaje-enviado',
  imports: [RouterLink, Acceso, Icono],
  template: `
    <app-acceso>
      <span class="ac-sello"><app-icono nombre="mail-check" /></span>
      <h2 class="ac-titulo">Revisa tu correo</h2>
      <p class="ac-ayuda">Si tu correo está registrado, te llegará un código de 6 dígitos. Si no lo ves, busca en la carpeta de spam.</p>
      <a routerLink="/resetPassword" class="ac-btn" style="margin-top: 28px">Ya tengo el código</a>
      <a routerLink="/login" class="ac-enlace">Volver a ingresar</a>
    </app-acceso>
  `
})
export class MensajeEnviado implements OnInit {
  ngOnInit() {
    document.title = 'Revisa tu correo · INEES Técnicos';
  }
}

/** Restablecer la contraseña con el código (antes resetPasswordVista.php + resetPasswordControlador). */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-reset-password',
  imports: [RouterLink, Acceso, NuevaPwd, Icono],
  template: `
    <app-acceso>
      <a routerLink="/login" class="ac-volver"><app-icono nombre="arrow-left" />Volver a ingresar</a>
      <h2 class="ac-titulo">Crear nueva contraseña</h2>
      <p class="ac-ayuda">Escribe el código que te llegó al correo y elige una contraseña nueva.</p>
      <form class="ac-form" (submit)="enviar($event, nueva)" novalidate>
        <div class="ac-grupo">
          <label for="email">Correo</label>
          <input id="email" name="email" type="email" class="ac-input" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false"
            required [value]="email()" (input)="email.set(valor($event))" />
        </div>
        <div class="ac-grupo">
          <label for="codigo">Código de 6 dígitos</label>
          <input id="codigo" name="codigo" type="text" class="ac-input ac-codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="6"
            required [value]="codigo()" (input)="codigo.set(valor($event))" />
        </div>
        <app-nueva-pwd #nueva class="contents" />
        @if (error()) {
          <div class="m-error" role="alert"><app-icono nombre="circle-alert" /><span>{{ error() }}</span></div>
        }
        <button type="submit" class="ac-btn" [disabled]="!nueva.valida() || enviando()" [attr.aria-busy]="enviando() || null">
          @if (enviando()) {
            <span class="ac-btn-franjas" aria-hidden="true"><i></i><i></i><i></i></span>
            Guardando…
          } @else {
            Restablecer contraseña
          }
        </button>
      </form>
    </app-acceso>
  `
})
export class ResetPassword implements OnInit {
  private api = inject(Api);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  readonly email = signal('');
  readonly codigo = signal('');
  readonly error = signal('');
  readonly enviando = signal(false);
  protected readonly valor = valor;

  ngOnInit() {
    document.title = 'Crear nueva contraseña · INEES Técnicos';
    const q = this.route.snapshot.queryParamMap;
    this.email.set(q.get('email') ?? '');
    this.error.set(q.get('error') ?? '');
  }

  async enviar(e: Event, nueva: NuevaPwd) {
    e.preventDefault();
    if (!nueva.valida() || this.enviando()) return;
    this.enviando.set(true);
    this.error.set('');
    try {
      const r = await this.api.post('resetPassword', 'procesarResetPassword', {
        email: this.email(),
        codigo: this.codigo(),
        nueva_password: nueva.p1(),
        confirmar_password: nueva.p2()
      });
      if (r.status === 'success') {
        this.router.navigate(['/login'], { queryParams: { success: r.success } });
      } else {
        this.error.set(r.error);
      }
    } catch {
      this.error.set('No hay conexión con el servidor. Revisa tu conexión a internet e inténtalo de nuevo.');
    } finally {
      this.enviando.set(false);
    }
  }
}
