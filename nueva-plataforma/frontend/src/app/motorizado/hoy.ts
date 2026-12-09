import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  OnDestroy,
  OnInit,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Api } from '../core/api';
import { Auth } from '../core/auth';
import { TurnoService } from '../layout/turno-modal';
import { Deslizar } from './deslizar';
import { Icono } from './icono';
import { PanelDeslizable, vibrar } from './movimiento';

interface Servicio {
  id_ordenes_servicio: number;
  estado: number;
  nombre_cliente: string;
  nombre_punto: string;
  direccion_punto: string | null;
  municipio?: string | null;
  latitud?: string | number | null;
  longitud?: string | number | null;
  device_id: string | null;
  nombre_tipo_maquina: string | null;
  tipo_mantenimiento: string | null;
  hora_entrada: string | null;
  hora_salida: string | null;
  tiempo_servicio: string | null;
  /** Servicio guiado: en qué paso va (posición en su ruta), cuántos tiene y cuál sigue. */
  flujo_paso?: number;
  flujo_total?: number;
  flujo_titulo?: string;
  flujo_fallido?: number;
}

type Franja = 'hecho' | 'actual' | 'pendiente';

const MENSAJES_GPS: Record<number, string> = {
  1: 'Negaste el permiso de ubicación. Para iniciar el servicio es obligatorio: actívalo en el navegador y vuelve a deslizar.',
  2: 'No hay señal GPS. Sal a un lugar más despejado y vuelve a deslizar.',
  3: 'El GPS tardó demasiado. Vuelve a deslizar.'
};

/** Primera pantalla del motorizado: la jornada, el siguiente punto y los servicios de hoy. */
@Component({
  selector: 'app-hoy-motorizado',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Deslizar, Icono],
  template: `
    <section class="m-banda" aria-labelledby="m-saludo">
      <div class="m-banda-in">
        <h1 id="m-saludo" class="m-saludo">Hola, {{ nombre() }}</h1>
        <p class="m-fecha">{{ fecha }}</p>
        @if (!cargando() && !error()) {
          @if (total() > 0) {
            <div class="m-franjas" role="img" [attr.aria-label]="hechos() + ' de ' + total() + ' servicios terminados'">
              @for (f of franjas(); track $index) {
                <i class="m-franja" [class]="'m-franja-' + f"></i>
              }
            </div>
            <p class="m-avance"><b>{{ hechos() }} de {{ total() }}</b> servicios terminados</p>
          } @else {
            <p class="m-avance">Sin servicios programados para hoy</p>
          }
        }
      </div>
    </section>

    <div class="m-columna">
      @if (turno.turnoDelDia(); as t) {
        <section class="m-panel m-jornada-ok" aria-label="Entrada del día">
          <span class="m-ok-icono"><app-icono nombre="check" [trazo]="2.5" /></span>
          <div class="m-jornada-texto">
            <p class="m-jornada-hora">Entrada {{ t.hora_entrada }}</p>
            <p class="m-sub">{{ t.novedad ? 'Con novedad registrada' : t.latitud ? 'Con tu ubicación' : 'Sin ubicación' }}</p>
          </div>
          <button type="button" class="m-enlace-boton" (click)="turno.abrirModal()">Corregir</button>
        </section>
      } @else if (turnoCargado()) {
        <section class="m-panel" aria-labelledby="m-jornada-titulo">
          <div class="m-fila-titulo">
            <span class="m-icono-caja"><app-icono nombre="clock" /></span>
            <div>
              <h2 id="m-jornada-titulo" class="m-h2-fuerte">Marca tu entrada</h2>
              <p class="m-sub">Se guardan la hora y tu ubicación.</p>
            </div>
          </div>
          <app-deslizar
            tono="azul"
            texto="Desliza para marcar entrada"
            textoOcupado="Guardando tu entrada…"
            [ocupado]="marcando()"
            (confirmar)="marcarEntrada()"
          />
          @if (errorJornada()) {
            <p class="m-error" role="alert"><app-icono nombre="circle-alert" />{{ errorJornada() }}</p>
          }
          <button type="button" class="m-enlace-boton m-enlace-centro" (click)="turno.abrirModal()">
            Entré a otra hora o tengo una novedad
          </button>
        </section>
      }

      @if (cargando()) {
        <section class="m-panel" aria-busy="true" aria-label="Cargando tus servicios">
          <span class="m-hueso m-hueso-corto"></span>
          <span class="m-hueso m-hueso-titulo"></span>
          <span class="m-hueso"></span>
          <span class="m-hueso m-hueso-medio"></span>
          <span class="m-hueso m-hueso-boton"></span>
          <span class="m-hueso m-hueso-boton"></span>
        </section>
      } @else if (error()) {
        <section class="m-panel m-vacio" role="alert">
          <span class="m-vacio-icono m-vacio-error"><app-icono nombre="circle-alert" /></span>
          <p class="m-vacio-titulo">No pudimos traer tus servicios</p>
          <p class="m-sub m-vacio-texto">{{ error() }}</p>
          <button type="button" class="m-boton m-boton-sec" (click)="cargar()"><app-icono nombre="refresh-cw" />Reintentar</button>
        </section>
      } @else if (siguiente(); as s) {
        <section class="m-panel m-siguiente" aria-labelledby="m-sig-titulo">
          <div class="m-panel-cab">
            <h2 class="m-h2" id="m-sig-titulo">{{ s.hora_entrada ? 'Servicio en curso' : 'Siguiente punto' }}</h2>
            <span class="m-chip">{{ hechos() + 1 }} de {{ total() }}</span>
          </div>
          <div class="m-punto">
            <span class="m-parada m-parada-actual">{{ hechos() + 1 }}</span>
            <div class="m-punto-txt">
              <p class="m-punto-nombre">{{ s.nombre_punto }}</p>
              <p class="m-sub">{{ s.nombre_cliente }}{{ ciudad(s) ? ' · ' + ciudad(s) : '' }}</p>
            </div>
          </div>
          @if (s.hora_entrada) {
            <p class="m-curso"><span class="m-punto-vivo"></span>Llegaste a las {{ hhmm(s.hora_entrada) }}{{ avance(s) }}</p>
            @if (s.flujo_titulo) {
              <p class="m-sub m-curso-sigue">Sigue: {{ s.flujo_titulo }}</p>
            }
          }
          <dl class="m-datos">
            <div><dt>Dirección</dt><dd>{{ s.direccion_punto || 'Sin dirección registrada' }}</dd></div>
            <div><dt>Servicio</dt><dd>{{ s.tipo_mantenimiento || 'Sin tipo' }}</dd></div>
            <div><dt>Máquina</dt><dd>{{ maquina(s) }}</dd></div>
          </dl>
          <div class="m-acciones">
            <a class="m-boton m-boton-sec" [href]="mapa(s)" target="_blank" rel="noopener">
              <app-icono nombre="navigation" />Cómo llegar
            </a>
            @if (s.hora_entrada) {
              <button type="button" class="m-boton m-boton-pri" (click)="continuar(s)">
                Continuar servicio<app-icono nombre="arrow-right" />
              </button>
            } @else if (!turnoCargado()) {
              <span class="m-hueso m-hueso-boton"></span>
            } @else if (!turno.turnoDelDia()) {
              <p class="m-nota m-nota-bloqueo"><app-icono nombre="clock" />Primero marca tu entrada del día (arriba): sin ella no se puede iniciar el servicio.</p>
            } @else {
              <app-deslizar
                texto="Desliza para iniciar servicio"
                textoOcupado="Tomando tu ubicación…"
                [ocupado]="iniciando() === s.id_ordenes_servicio"
                (confirmar)="iniciar(s)"
              />
            }
          </div>
          @if (errorInicio() && !hojaVisible()) {
            <p class="m-error" role="alert"><app-icono nombre="circle-alert" />{{ errorInicio() }}</p>
          }
        </section>
      } @else if (total() > 0) {
        <section class="m-panel m-vacio">
          <span class="m-vacio-icono m-vacio-ok"><app-icono nombre="check" [trazo]="2.5" /></span>
          <p class="m-vacio-titulo">Terminaste tus {{ total() }} servicios de hoy</p>
          <p class="m-sub m-vacio-texto">Si te piden otro en el sitio, agrégalo como servicio extra.</p>
          <a class="m-boton m-boton-sec" routerLink="/tecnicoProgramacion" [queryParams]="{ extra: 1 }">
            <app-icono nombre="plus" />Agregar servicio extra
          </a>
        </section>
      } @else {
        <section class="m-panel m-vacio">
          <span class="m-vacio-icono"><app-icono nombre="route" /></span>
          <p class="m-vacio-titulo">Hoy no tienes servicios programados</p>
          <p class="m-sub m-vacio-texto">Si te piden un servicio en el sitio, agrégalo como servicio extra.</p>
          <div class="m-acciones">
            <a class="m-boton m-boton-pri" routerLink="/tecnicoProgramacion" [queryParams]="{ extra: 1 }">
              <app-icono nombre="plus" />Agregar servicio extra
            </a>
            <a class="m-boton m-boton-sec" routerLink="/tecnicoProgramacion"><app-icono nombre="calendar-days" />Ver otro día</a>
          </div>
        </section>
      }

      @if (!cargando() && !error() && total() > 0) {
        <section class="m-panel m-lista" aria-labelledby="m-lista-titulo">
          <div class="m-panel-cab">
            <h2 class="m-h2" id="m-lista-titulo">Servicios de hoy</h2>
            <button type="button" class="m-icono-boton" (click)="cargar(true)" [class.m-girando]="actualizando()" aria-label="Actualizar servicios">
              <app-icono nombre="refresh-cw" />
            </button>
          </div>
          @if (pendientes().length) {
            <ul class="m-filas">
              @for (s of pendientes(); track s.id_ordenes_servicio; let i = $index) {
                <li>
                  <button type="button" class="m-fila" (click)="abrirHoja(s, $event)">
                    <span class="m-parada" [class.m-parada-actual]="s === siguiente()">{{ hechos() + i + 1 }}</span>
                    <span class="m-fila-txt">
                      <span class="m-fila-nombre">{{ s.nombre_punto }}</span>
                      <span class="m-fila-sub">
                        @if (s.hora_entrada) {
                          <b class="m-fila-estado">En curso{{ avance(s) }}</b>
                        } @else if (s === siguiente()) {
                          <b class="m-fila-estado">Siguiente</b>
                        }
                        {{ unir(s.hora_entrada || s === siguiente() ? '' : null, s.tipo_mantenimiento, s.nombre_cliente) }}
                      </span>
                    </span>
                    <app-icono nombre="chevron-right" class="m-fila-flecha" />
                  </button>
                </li>
              }
            </ul>
          }
          @if (finalizados().length) {
            <h3 class="m-h3">Terminados</h3>
            <ul class="m-filas">
              @for (s of finalizados(); track s.id_ordenes_servicio) {
                <li>
                  <button type="button" class="m-fila m-fila-hecha" (click)="abrirHoja(s, $event)">
                    <span class="m-parada m-parada-hecha"><app-icono nombre="check" [trazo]="3" /></span>
                    <span class="m-fila-txt">
                      <span class="m-fila-nombre">{{ s.nombre_punto }}</span>
                      <span class="m-fila-sub">{{ unir(null, 'Terminado' + (s.hora_salida ? ' a las ' + hhmm(s.hora_salida) : ''), s.tipo_mantenimiento) }}</span>
                    </span>
                    <app-icono nombre="chevron-right" class="m-fila-flecha" />
                  </button>
                </li>
              }
            </ul>
          }
        </section>
      }
    </div>

    <div class="m-capa" [class.m-oculto]="!hojaVisible()" [attr.inert]="hojaVisible() ? null : ''">
      <div #hojaFondo class="m-capa-fondo" (click)="cerrarHoja()"></div>
      <section #hoja class="m-hoja" role="dialog" aria-modal="true" aria-labelledby="m-hoja-titulo" (keydown.escape)="cerrarHoja()">
        <div #hojaCab class="m-hoja-cab">
          <div class="m-hoja-asa"><span></span></div>
          @if (hojaServicio(); as s) {
            <div class="m-punto m-hoja-punto">
              @if (s.estado == 1) {
                <span class="m-parada m-parada-hecha"><app-icono nombre="check" [trazo]="3" /></span>
              } @else {
                <span class="m-parada" [class.m-parada-actual]="s === siguiente()">{{ numero(s) }}</span>
              }
              <div class="m-punto-txt">
                <p id="m-hoja-titulo" class="m-punto-nombre">{{ s.nombre_punto }}</p>
                <p class="m-sub">{{ s.nombre_cliente }}{{ ciudad(s) ? ' · ' + ciudad(s) : '' }}</p>
              </div>
              <button type="button" class="m-icono-boton" (click)="cerrarHoja()" aria-label="Cerrar detalle"><app-icono nombre="x" /></button>
            </div>
          }
        </div>
        @if (hojaServicio(); as s) {
          <div class="m-hoja-cuerpo">
            @if (s.estado == 1) {
              <p class="m-curso m-curso-hecho"><app-icono nombre="check" [trazo]="2.5" />Terminado{{ s.hora_salida ? ' a las ' + hhmm(s.hora_salida) : '' }}</p>
            } @else if (s.hora_entrada) {
              <p class="m-curso"><span class="m-punto-vivo"></span>Llegaste a las {{ hhmm(s.hora_entrada) }}{{ avance(s) }}</p>
            }
            <dl class="m-datos">
              <div><dt>Dirección</dt><dd>{{ s.direccion_punto || 'Sin dirección registrada' }}</dd></div>
              <div><dt>Servicio</dt><dd>{{ s.tipo_mantenimiento || 'Sin tipo' }}</dd></div>
              <div><dt>Máquina</dt><dd>{{ maquina(s) }}</dd></div>
              @if (s.estado == 1) {
                <div><dt>Llegada</dt><dd>{{ hhmm(s.hora_entrada) || '—' }}</dd></div>
                <div><dt>Salida</dt><dd>{{ hhmm(s.hora_salida) || '—' }}</dd></div>
                @if (s.tiempo_servicio) {
                  <div><dt>Duración</dt><dd>{{ s.tiempo_servicio }}</dd></div>
                }
              }
            </dl>
            <div class="m-acciones">
              @if (s.estado != 1) {
                <a class="m-boton m-boton-sec" [href]="mapa(s)" target="_blank" rel="noopener"><app-icono nombre="navigation" />Cómo llegar</a>
                @if (s.hora_entrada) {
                  <button type="button" class="m-boton m-boton-pri" (click)="continuar(s)">Continuar servicio<app-icono nombre="arrow-right" /></button>
                } @else if (!turno.turnoDelDia()) {
                  <p class="m-nota m-nota-bloqueo"><app-icono nombre="clock" />Primero marca tu entrada del día: sin ella no se puede iniciar el servicio.</p>
                  <button type="button" class="m-boton m-boton-pri" (click)="irAMarcarEntrada()">Marcar mi entrada<app-icono nombre="arrow-right" /></button>
                } @else {
                  <app-deslizar
                    texto="Desliza para iniciar servicio"
                    textoOcupado="Tomando tu ubicación…"
                    [ocupado]="iniciando() === s.id_ordenes_servicio"
                    (confirmar)="iniciar(s)"
                  />
                }
              }
            </div>
            @if (errorInicio()) {
              <p class="m-error" role="alert"><app-icono nombre="circle-alert" />{{ errorInicio() }}</p>
            }
          </div>
        }
      </section>
    </div>
  `
})
export class HoyMotorizado implements OnInit, AfterViewInit, OnDestroy {
  readonly turno = inject(TurnoService);
  private api = inject(Api);
  private auth = inject(Auth);
  private router = inject(Router);
  private injector = inject(Injector);

  private hojaRef = viewChild.required<ElementRef<HTMLElement>>('hoja');
  private hojaFondoRef = viewChild.required<ElementRef<HTMLElement>>('hojaFondo');
  private hojaCabRef = viewChild.required<ElementRef<HTMLElement>>('hojaCab');
  private panelHoja: PanelDeslizable | null = null;
  private origenHoja: HTMLElement | null = null;

  readonly fecha = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })
    .format(new Date())
    .replace(',', '');

  readonly cargando = signal(true);
  readonly actualizando = signal(false);
  readonly error = signal('');
  readonly turnoCargado = signal(false);
  readonly pendientes = signal<Servicio[]>([]);
  readonly finalizados = signal<Servicio[]>([]);
  readonly marcando = signal(false);
  readonly errorJornada = signal('');
  readonly iniciando = signal<number | null>(null);
  readonly errorInicio = signal('');
  readonly hojaServicio = signal<Servicio | null>(null);
  readonly hojaVisible = signal(false);

  readonly nombre = computed(() => {
    const n = (this.auth.sesion()?.usuario_name || '').trim().split(/\s+/)[0] || '';
    return n ? n[0]!.toUpperCase() + n.slice(1).toLowerCase() : 'motorizado';
  });
  readonly hechos = computed(() => this.finalizados().length);
  readonly total = computed(() => this.pendientes().length + this.finalizados().length);
  /** El servicio en curso manda; si no hay, el primero pendiente. */
  readonly siguiente = computed(() => this.pendientes().find((s) => !!s.hora_entrada) ?? this.pendientes()[0] ?? null);
  readonly franjas = computed<Franja[]>(() => [
    ...this.finalizados().map((): Franja => 'hecho'),
    ...this.pendientes().map((s): Franja => (s === this.siguiente() ? 'actual' : 'pendiente'))
  ]);

  private alVolver = () => {
    if (document.visibilityState === 'visible' && !this.cargando()) this.cargar(true);
  };

  ngOnInit() {
    this.cargar();
    this.turno.cargarHoy().finally(() => this.turnoCargado.set(true));
    document.addEventListener('visibilitychange', this.alVolver);
  }

  ngAfterViewInit() {
    this.panelHoja = new PanelDeslizable(this.hojaRef().nativeElement, this.hojaFondoRef().nativeElement, 'y', () => {
      this.hojaVisible.set(false);
      this.hojaServicio.set(null);
      this.errorInicio.set('');
      document.documentElement.style.overflow = '';
      this.origenHoja?.focus({ preventScroll: true });
    });
    this.panelHoja.conectarArrastre(this.hojaCabRef().nativeElement);
  }

  ngOnDestroy() {
    document.removeEventListener('visibilitychange', this.alVolver);
    document.documentElement.style.overflow = '';
  }

  async cargar(silencioso = false) {
    if (silencioso) this.actualizando.set(true);
    else this.cargando.set(true);
    this.error.set('');
    try {
      const hoy = TurnoService.hoy();
      const [p, f]: any[] = await Promise.all([
        this.api.postForm('tecnicoProgramacion', 'ajaxObtenerProgramacion', { fecha: hoy, estado: 'pendientes' }),
        this.api.postForm('tecnicoProgramacion', 'ajaxObtenerProgramacion', { fecha: hoy, estado: 'finalizados' })
      ]);
      if (p?.error && !silencioso) this.error.set(p.error);
      // El que ya está en curso va primero: es el que sigue y así su número es el mismo en la tarjeta y en la lista.
      const pend: Servicio[] = p?.data || [];
      this.pendientes.set([...pend.filter((s) => !!s.hora_entrada), ...pend.filter((s) => !s.hora_entrada)]);
      this.finalizados.set(f?.data || []);
    } catch {
      if (!silencioso) this.error.set('Revisa tu conexión a internet y vuelve a intentarlo.');
    } finally {
      this.cargando.set(false);
      this.actualizando.set(false);
    }
  }

  // ---------------------------------------------------------------- jornada
  async marcarEntrada() {
    this.errorJornada.set('');
    this.marcando.set(true);
    const pos = await this.ubicacion(10000).catch(() => null);
    try {
      const datos: Record<string, any> = { fecha: TurnoService.hoy(), hora_entrada: TurnoService.ahoraHora(), novedad: '' };
      if (pos) {
        datos['latitud'] = pos.coords.latitude.toFixed(8);
        datos['longitud'] = pos.coords.longitude.toFixed(8);
      }
      const r: any = await this.api.postForm('turno', 'guardar', datos);
      if (!r?.ok) {
        this.errorJornada.set(r?.msj || 'No se pudo guardar la entrada. Vuelve a deslizar.');
        return;
      }
      vibrar(30);
      this.turno.turnoDelDia.set(r.turno);
    } catch {
      this.errorJornada.set('Sin conexión con el servidor. Revisa tus datos móviles y vuelve a deslizar.');
    } finally {
      this.marcando.set(false);
    }
  }

  // ---------------------------------------------------------------- servicio
  iniciar(s: Servicio) {
    this.errorInicio.set('');
    this.iniciando.set(s.id_ordenes_servicio);
    this.ubicacion(15000, true).then(
      async (pos) => {
        try {
          const r: any = await this.api.postForm('tecnicoProgramacion', 'ajaxIniciarServicio', {
            id_orden: s.id_ordenes_servicio,
            latitud_inicio: pos.coords.latitude,
            longitud_inicio: pos.coords.longitude
          });
          if (r?.success) {
            vibrar(30);
            document.documentElement.style.overflow = '';
            this.router.navigate(['/tecnicoReporte'], { queryParams: { orden: s.id_ordenes_servicio } });
          } else this.fallaInicio(r?.msj || 'No se pudo iniciar el servicio.');
        } catch {
          this.fallaInicio('Sin conexión con el servidor. Revisa tus datos móviles y vuelve a deslizar.');
        }
      },
      (e: GeolocationPositionError | Error) => {
        const codigo = (e as GeolocationPositionError).code;
        this.fallaInicio(MENSAJES_GPS[codigo] || 'Tu celular no permite tomar la ubicación GPS, y es obligatoria para iniciar.');
      }
    );
  }

  private fallaInicio(m: string) {
    this.errorInicio.set(m);
    this.iniciando.set(null);
  }

  /** Desde la hoja de un punto: cierra la hoja y lleva al panel de «Marca tu entrada». */
  irAMarcarEntrada() {
    this.cerrarHoja();
    setTimeout(() => document.getElementById('m-jornada-titulo')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 250);
  }

  continuar(s: Servicio) {
    document.documentElement.style.overflow = '';
    this.router.navigate(['/tecnicoReporte'], { queryParams: { orden: s.id_ordenes_servicio } });
  }

  private ubicacion(espera: number, precisa = false): Promise<GeolocationPosition> {
    return new Promise((ok, mal) => {
      if (!navigator.geolocation) return mal(new Error('sin GPS'));
      navigator.geolocation.getCurrentPosition(ok, mal, { enableHighAccuracy: true, timeout: espera, maximumAge: precisa ? 0 : 30000 });
    });
  }

  // ---------------------------------------------------------------- hoja de detalle
  abrirHoja(s: Servicio, e: Event) {
    this.origenHoja = e.currentTarget as HTMLElement;
    this.errorInicio.set('');
    this.hojaServicio.set(s);
    this.hojaVisible.set(true);
    document.documentElement.style.overflow = 'hidden';
    afterNextRender(
      () => {
        this.panelHoja?.abrir();
        this.hojaRef().nativeElement.querySelector<HTMLElement>('.m-hoja-cab .m-icono-boton')?.focus({ preventScroll: true });
      },
      { injector: this.injector }
    );
  }

  cerrarHoja() {
    if (this.hojaVisible()) this.panelHoja?.cerrar();
  }

  // ---------------------------------------------------------------- formato
  numero(s: Servicio) {
    return this.hechos() + this.pendientes().indexOf(s) + 1;
  }

  /**
   * Une los datos presentes con « · ». Si `previo` no es null, ya hay un estado escrito antes en la línea
   * y el texto arranca con el separador.
   */
  unir(previo: string | null, ...partes: (string | null | undefined)[]) {
    const texto = partes.filter((p) => !!p && String(p).trim()).join(' · ');
    return previo !== null && texto ? ' · ' + texto : texto;
  }

  /** « · paso 7 de 19» del servicio guiado, si ya lo empezó. */
  avance(s: Servicio) {
    return s.flujo_paso ? ` · paso ${s.flujo_paso} de ${s.flujo_total}` : '';
  }

  hhmm(h: string | null) {
    return h ? String(h).slice(0, 5) : '';
  }

  maquina(s: Servicio) {
    return [s.device_id, s.nombre_tipo_maquina].filter(Boolean).join(' · ') || 'Sin máquina';
  }

  /** «NORTE (BARRANQUILLA)» → «BARRANQUILLA»: la ciudad, sin la zona. */
  ciudad(s: Servicio) {
    const m = String(s.municipio || '').trim();
    const dentro = /\(([^)]+)\)/.exec(m);
    return dentro ? dentro[1]!.trim() : m;
  }

  /** Google Maps: a las coordenadas del punto si las tiene; si no, a la dirección y la ciudad. */
  mapa(s: Servicio) {
    const lat = Number(s.latitud);
    const lng = Number(s.longitud);
    const destino =
      lat && lng && !isNaN(lat) && !isNaN(lng)
        ? `${lat},${lng}`
        : [s.direccion_punto, this.ciudad(s), 'Colombia'].filter(Boolean).join(', ');
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destino)}&travelmode=driving`;
  }
}
