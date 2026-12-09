import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api } from '../../core/api';
import { Deslizar } from '../../motorizado/deslizar';
import { Icono } from '../../motorizado/icono';
import { vibrar } from '../../motorizado/movimiento';
import { SelectBuscar } from '../../shared/select-buscar';
import { EvidenciasTecnico, FirmaCanvas, NovedadesTecnico, RepTec, RepuestosTecnico } from './tecnico-compartido';

interface Flujo {
  paso_actual: number;
  fallido: number;
  hora_llegada: string | null;
  ingreso_5_min: number | null;
  hora_ingreso: string | null;
  fallido_validado_con: string | null;
  fallido_motivo: string | null;
  hora_inicio_intervencion: string | null;
  fallas_reportadas: string | null;
  limpieza_realizada: number;
  registro_documental: number;
  sin_componentes_motivo: string | null;
  hora_contacto_soporte: string | null;
  soporte_contesto: number | null;
  hora_salida: string | null;
  datos: Record<string, any>;
}

type Tramo = 'hecho' | 'actual' | 'pendiente';

const TERMINADO = 21;
/** Pasos que registran una hora: una vez pasados no se vuelve a ellos (lo mismo valida el servidor). */
const CON_HORA = [1, 2, 4];

const ICONO_PASO: Record<number, string> = {
  1: 'door-open', 2: 'door-open', 3: 'ban', 4: 'wrench', 5: 'cpu', 6: 'receipt', 7: 'message-square', 8: 'circle-check',
  9: 'file-text', 10: 'sparkles', 11: 'clipboard-check', 12: 'list-checks', 13: 'boxes', 14: 'camera', 15: 'clipboard-list',
  16: 'route', 17: 'headset', 18: 'star', 19: 'signature', 20: 'log-out'
};

const MENSAJES_GPS: Record<number, string> = {
  1: 'Negaste el permiso de ubicación. Para terminar el servicio es obligatorio: actívalo en el navegador y vuelve a deslizar.',
  2: 'No hay señal GPS. Sal a un lugar más despejado y vuelve a deslizar.',
  3: 'El GPS tardó demasiado. Vuelve a deslizar.'
};

/** «2026-12-01 10:02:33» → milisegundos (hora local del celular). */
function ms(fecha: string | null | undefined): number {
  return fecha ? new Date(String(fecha).replace(' ', 'T')).getTime() : NaN;
}

function hhmm(fecha: string | null | undefined): string {
  const t = ms(fecha);
  if (isNaN(t)) return '';
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Servicio guiado del motorizado: los 20 pasos del instructivo «Orden en que se deberían diligenciar los servicios»,
 * uno por pantalla y en orden, desde que llega al punto hasta que sale. El servidor (FlujoServicio.java) valida cada
 * paso, toma las horas y no deja terminar si falta algo. Eager: aloja componentes heredados (fotos, repuestos,
 * novedades, firma) que asignan campos después de un `await`.
 */
@Component({
  selector: 'app-servicio-guiado',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, RouterLink, Deslizar, Icono, SelectBuscar, EvidenciasTecnico, RepuestosTecnico, NovedadesTecnico, FirmaCanvas],
  template: `
    <div class="m-guia">
      @if (cargando()) {
        <section class="m-panel" aria-busy="true" aria-label="Cargando el servicio">
          <span class="m-hueso m-hueso-titulo"></span>
          <span class="m-hueso m-hueso-medio"></span>
          <span class="m-hueso"></span>
          <span class="m-hueso m-hueso-boton"></span>
        </section>
      } @else if (error()) {
        <section class="m-panel m-vacio" role="alert">
          <span class="m-vacio-icono m-vacio-error"><app-icono nombre="circle-alert" /></span>
          <p class="m-vacio-titulo">No se puede abrir el servicio</p>
          <p class="m-sub m-vacio-texto">{{ error() }}</p>
          <div class="m-acciones">
            <a class="m-boton m-boton-pri" routerLink="/inicio"><app-icono nombre="arrow-left" />Volver a Hoy</a>
            @if (!redirigir()) {
              <button type="button" class="m-boton m-boton-sec" (click)="cargar()"><app-icono nombre="refresh-cw" />Reintentar</button>
            }
          </div>
        </section>
      } @else if (terminado()) {
        <section class="m-panel m-vacio" aria-live="polite">
          <span class="m-vacio-icono m-vacio-ok"><app-icono nombre="check" [trazo]="2.5" /></span>
          <p class="m-vacio-titulo">{{ terminado() }}</p>
          <p class="m-sub m-vacio-texto">{{ o?.nombre_punto }} · salida a las {{ hhmm(flujo()?.hora_salida) }}</p>
          <a class="m-boton m-boton-pri" routerLink="/inicio">Ir al siguiente punto<app-icono nombre="arrow-right" /></a>
        </section>
      } @else if (flujo(); as f) {
        <section class="m-panel m-guia-cab" aria-label="Avance del servicio">
          <div class="m-punto m-guia-punto">
            <span class="m-parada m-parada-actual"><app-icono nombre="map-pin" /></span>
            <div class="m-punto-txt">
              <p class="m-punto-nombre">{{ o.nombre_punto }}</p>
              <p class="m-sub">{{ o.nombre_cliente }} · {{ maquina() }}</p>
            </div>
          </div>
          <p class="m-guia-cuenta">
            <b>Paso {{ indice() }} de {{ total() }}</b>
            @if (fallido()) {
              <span class="m-guia-fallido">Servicio fallido</span>
            }
          </p>
          <div class="m-tramos" role="progressbar" [attr.aria-valuenow]="indice()" aria-valuemin="1" [attr.aria-valuemax]="total()" [attr.aria-label]="'Paso ' + indice() + ' de ' + total()">
            @for (t of tramos(); track $index) {
              <i class="m-tramo" [class]="'m-tramo-' + t"></i>
            }
          </div>
        </section>

        <section class="m-panel m-guia-paso" aria-labelledby="m-paso-titulo" (input)="guardarLocal()" (change)="guardarLocal()">
          <div class="m-fila-titulo">
            <span class="m-icono-caja"><app-icono [nombre]="icono()" /></span>
            <div>
              <h2 id="m-paso-titulo" class="m-h2-fuerte">{{ titulos[paso()] }}</h2>
              <p class="m-sub">{{ ayuda() }}</p>
            </div>
          </div>

          @switch (paso()) {
            @case (1) {
              <p class="m-curso"><span class="m-punto-vivo"></span>Llegaste a las {{ hhmm(f.hora_llegada) }} · {{ esperaTexto() }}</p>
              <div class="m-opciones" role="radiogroup" aria-label="¿Te dieron ingreso en los primeros 5 minutos?">
                <button type="button" role="radio" class="m-opcion" [attr.aria-checked]="form.ingreso_5_min === '1'" (click)="elegir('ingreso_5_min', '1')">
                  <span class="m-opcion-marca"></span>Sí, me dieron ingreso
                </button>
                <button type="button" role="radio" class="m-opcion" [attr.aria-checked]="form.ingreso_5_min === '0'" (click)="elegir('ingreso_5_min', '0')">
                  <span class="m-opcion-marca"></span>No me dieron ingreso
                </button>
              </div>
            }
            @case (2) {
              @if (f.ingreso_5_min === 0) {
                <p class="m-nota">Registraste que no te dieron ingreso en los primeros 5 minutos. Si finalmente entras, desliza; si no te dejan entrar, márcalo como fallido.</p>
              }
              @if (!confirmarFallido()) {
                <div class="m-acciones">
                  <app-deslizar texto="Desliza: ya entré al punto" textoOcupado="Guardando la hora…" [ocupado]="enviando()" (confirmar)="avanzar()" />
                  <button type="button" class="m-enlace-boton m-enlace-centro" (click)="confirmarFallido.set(true)">No me dieron ingreso: servicio fallido</button>
                </div>
              }
            }
            @case (3) {
              <label class="m-campo">
                <span class="m-etiqueta">Persona con la que validaste el fallido</span>
                <input class="m-entrada" [(ngModel)]="form.fallido_validado_con" maxlength="80" autocomplete="off" placeholder="Nombre y cargo" />
              </label>
              <label class="m-campo">
                <span class="m-etiqueta">¿Qué pasó?</span>
                <textarea class="m-entrada" [(ngModel)]="form.fallido_motivo" rows="4" maxlength="2000" placeholder="Ej: la encargada indica que no tiene correo de autorización para el ingreso…"></textarea>
              </label>
              <div class="m-rapidas">
                @for (t of rapidasFallido; track t) {
                  <button type="button" class="m-rapida" (click)="agregarTexto('fallido_motivo', t)">{{ t }}</button>
                }
              </div>
              <div class="m-guia-novedades">
                <p class="m-sub">Novedades: <b>{{ novedades() ? novedades() + ' reportada(s)' : 'ninguna' }}</b></p>
                <button type="button" class="m-boton m-boton-sec" (click)="abrirNovedades()"><app-icono nombre="plus" />Reportar novedad</button>
              </div>
            }
            @case (4) {
              <p class="m-curso m-curso-hecho"><app-icono nombre="check" [trazo]="2.5" />Ingresaste a las {{ hhmm(f.hora_ingreso) }}</p>
              @if (!confirmarFallido()) {
                <div class="m-acciones">
                  <app-deslizar texto="Desliza para iniciar la intervención" textoOcupado="Guardando la hora…" [ocupado]="enviando()" (confirmar)="avanzar()" />
                  <button type="button" class="m-enlace-boton m-enlace-centro" (click)="confirmarFallido.set(true)">No me dejan intervenir la máquina: servicio fallido</button>
                </div>
              }
            }
            @case (5) {
              @if (verif()?.estado === 'pendiente') {
                <p class="m-nota">Busca en la máquina <b>{{ verif()!.campo }}</b> y elige sus <b>últimos 3 {{ verif()!.digitos ? 'dígitos' : 'caracteres' }}</b>.</p>
                <div class="m-opciones m-opciones-codigo" role="radiogroup" [attr.aria-label]="'Últimos 3 de ' + verif()!.campo">
                  @for (o of verif()!.opciones; track o) {
                    <button type="button" role="radio" class="m-opcion m-opcion-codigo" [attr.aria-checked]="form.opcion === o" (click)="elegir('opcion', o)">
                      <span class="m-opcion-marca"></span><span class="m-codigo">{{ o }}</span>
                    </button>
                  }
                </div>
                <p class="m-sub">Intento {{ verif()!.intentos + 1 }} de {{ verif()!.max }}. Si fallas, se te pregunta otro dato.</p>
                <button type="button" class="m-enlace-boton m-enlace-centro" [disabled]="enviando()" (click)="avanzar('ninguna')">Ninguna coincide con la máquina</button>
              } @else if (verif()?.estado === 'ok') {
                <p class="m-curso m-curso-hecho"><app-icono nombre="check" [trazo]="2.5" />Máquina verificada con {{ verif()!.campo }}.</p>
              } @else {
              @if (verif()?.estado === 'fallida' || verif()?.estado === 'ninguna') {
                <p class="m-nota">Escribe los datos tal como aparecen en la máquina. El servicio queda marcado para que la oficina los revise.</p>
              } @else {
                <p class="m-nota">Es la primera visita con datos de esta máquina ({{ maquina() }}): escribe sus seriales.</p>
              }
              <div class="m-campos-dos">
                <label class="m-campo"><span class="m-etiqueta">Número de máquina</span><input class="m-entrada" [(ngModel)]="form.numero_maquina" maxlength="30" autocomplete="off" placeholder="Ej: 159" /></label>
                <label class="m-campo"><span class="m-etiqueta">Serial de la máquina</span><input class="m-entrada" [(ngModel)]="form.serial_maquina" maxlength="30" autocomplete="off" /></label>
              </div>
              @for (s of seriales; track s.campo) {
                <div class="m-campo">
                  <label class="m-etiqueta" [for]="'m-' + s.campo">{{ s.etiqueta }}</label>
                  <div class="m-entrada-con">
                    <input class="m-entrada" [id]="'m-' + s.campo" [(ngModel)]="form[s.campo]" maxlength="30" autocomplete="off" />
                    <button type="button" class="m-rapida" (click)="elegir(s.campo, 'N/A')">No tiene</button>
                  </div>
                </div>
              }
              }
            }
            @case (6) {
              @if (d.remisiones?.length) {
                <div class="m-campo">
                  <span class="m-etiqueta">Remisión</span>
                  <app-select-buscar [opciones]="d.remisiones" valor="numero_remision" texto="numero_remision" placeholder="- Seleccione la remisión -" [(ngModel)]="form.numero_remision" (cambio)="guardarLocal()" />
                </div>
              } @else {
                <p class="m-error" role="alert"><app-icono nombre="circle-alert" />No tienes remisiones disponibles. Pide a la oficina que te asigne remisiones para poder continuar.</p>
              }
            }
            @case (7) {
              <label class="m-campo">
                <span class="m-etiqueta">Fallas que verificaste o que te reporta el cliente</span>
                <textarea class="m-entrada" [(ngModel)]="form.fallas_reportadas" rows="4" maxlength="2000" placeholder="Pregúntale al cliente qué falla ha notado y revisa la máquina…"></textarea>
              </label>
              <div class="m-rapidas">
                @for (t of rapidasFallas; track t) {
                  <button type="button" class="m-rapida" (click)="agregarTexto('fallas_reportadas', t)">{{ t }}</button>
                }
              </div>
            }
            @case (8) {
              <div class="m-opciones" role="radiogroup" [attr.aria-label]="titulos[8]">
                @for (e of d.estados; track e.id_estado) {
                  <button type="button" role="radio" class="m-opcion" [attr.aria-checked]="form.id_estado_inicial == e.id_estado" (click)="elegir('id_estado_inicial', e.id_estado)">
                    <span class="m-opcion-marca"></span>{{ e.nombre_estado }}
                  </button>
                }
              </div>
              <div class="m-campo">
                <span class="m-etiqueta">{{ fallido() ? 'Foto del punto' : 'Foto del «antes»' }}</span>
                <app-evidencias-tecnico [idOrden]="idOrden" [remision]="f.datos['numero_remision'] || ''" [fallido]="fallido()" [tipos]="['antes']" [mostrarTotal]="false" (cambio)="fotosVivas.set($event)" />
              </div>
            }
            @case (9) {
              <label class="m-confirmar" [class.m-confirmar-si]="form.sin_novedad">
                <input type="checkbox" [(ngModel)]="form.sin_novedad" />
                <span><b>La máquina no tiene novedad al llegar</b></span>
              </label>
              @if (!form.sin_novedad) {
                <label class="m-campo">
                  <span class="m-etiqueta">Novedad del estado inicial</span>
                  <textarea class="m-entrada" [(ngModel)]="form.novedad_estado_inicial" rows="3" maxlength="500" placeholder="Ej: máquina apagada, sin energía, no enciende…"></textarea>
                </label>
                <div class="m-rapidas">
                  @for (t of rapidasEstado; track t) {
                    <button type="button" class="m-rapida" (click)="agregarTexto('novedad_estado_inicial', t)">{{ t }}</button>
                  }
                </div>
              }
            }
            @case (10) {
              <label class="m-confirmar" [class.m-confirmar-si]="form.limpieza_realizada">
                <input type="checkbox" [(ngModel)]="form.limpieza_realizada" />
                <span><b>Empecé por la limpieza de la máquina</b><span class="m-sub">Primero la limpieza; después, la novedad que presenta la máquina.</span></span>
              </label>
              <label class="m-campo">
                <span class="m-etiqueta">¿Qué le hiciste a la máquina?</span>
                <textarea class="m-entrada" [(ngModel)]="form.actividades_realizadas" rows="5" maxlength="4000" placeholder="Limpieza general, revisión de… , ajuste de…"></textarea>
              </label>
              <div class="m-guia-novedades">
                <p class="m-sub">Novedades de la máquina: <b>{{ novedades() ? novedades() + ' reportada(s)' : 'ninguna' }}</b></p>
                <button type="button" class="m-boton m-boton-sec" (click)="abrirNovedades()"><app-icono nombre="plus" />Reportar novedad</button>
              </div>
            }
            @case (11) {
              <label class="m-confirmar" [class.m-confirmar-si]="form.registro_documental">
                <input type="checkbox" [(ngModel)]="form.registro_documental" />
                <span><b>Realicé el registro documental del servicio</b></span>
              </label>
            }
            @case (12) {
              @if (o.tipo_mantenimiento) {
                <p class="m-nota">Programado como: <b>{{ o.tipo_mantenimiento }}</b>. Elige el que realmente hiciste.</p>
              }
              <div class="m-opciones" role="radiogroup" [attr.aria-label]="titulos[12]">
                @for (t of d.tiposManto; track t.id_tipo_mantenimiento) {
                  <button type="button" role="radio" class="m-opcion" [attr.aria-checked]="form.id_tipo_mantenimiento == t.id_tipo_mantenimiento" (click)="elegir('id_tipo_mantenimiento', t.id_tipo_mantenimiento)">
                    <span class="m-opcion-marca"></span>{{ t.nombre_completo }}
                  </button>
                }
              </div>
            }
            @case (13) {
              <div class="m-campo">
                <p class="m-sub">Componentes agregados: <b>{{ repuestos().length }}</b></p>
                <button type="button" class="m-boton m-boton-sec" (click)="rep.abrir()"><app-icono nombre="plus" />Añadir componente</button>
              </div>
              <app-repuestos-tecnico #rep [catalogo]="d.todosLosRepuestos" [inventario]="d.inventario" [conStock]="true" (cambio)="cambioRepuestos($event)" />
              @if (esCorrectivo() && !repuestos().length) {
                <label class="m-campo">
                  <span class="m-etiqueta">Es un correctivo sin componentes: ¿por qué no cambiaste ninguno?</span>
                  <textarea class="m-entrada" [(ngModel)]="form.sin_componentes_motivo" rows="3" maxlength="255" placeholder="Ej: se corrigió la falla con ajuste de configuración…"></textarea>
                </label>
              }
            }
            @case (14) {
              <p class="m-nota">
                @if (fallido()) {
                  Sube al menos una foto del punto y la de la remisión.
                } @else {
                  Llevas <b>{{ fotosServicio() }} de {{ reglas.min_fotos }}</b> fotos mínimas: al menos una del antes, una de la remisión y una del después.
                }
              </p>
              <app-evidencias-tecnico [idOrden]="idOrden" [remision]="f.datos['numero_remision'] || ''" [fallido]="fallido()" [tipos]="fallido() ? ['antes', 'remision'] : ['antes', 'remision', 'despues']" [mostrarTotal]="false" (cambio)="fotosVivas.set($event)" />
            }
            @case (15) {
              <label class="m-campo">
                <span class="m-etiqueta">Pendientes que hacen falta en la máquina</span>
                <textarea class="m-entrada" [(ngModel)]="form.pendientes" rows="3" maxlength="2000" placeholder="Repuestos por cambiar, visitas por hacer…"></textarea>
              </label>
              <div class="m-rapidas">
                @for (t of rapidasPendientes(); track t) {
                  <button type="button" class="m-rapida" (click)="elegir('pendientes', t)">{{ t }}</button>
                }
              </div>
              @if (!fallido()) {
                <div class="m-campo">
                  <span class="m-etiqueta">¿Cómo queda la máquina?</span>
                  <div class="m-opciones" role="radiogroup" aria-label="Estado final de la máquina">
                    @for (e of d.estados; track e.id_estado) {
                      <button type="button" role="radio" class="m-opcion" [attr.aria-checked]="form.id_estado_maquina == e.id_estado" (click)="elegir('id_estado_maquina', e.id_estado)">
                        <span class="m-opcion-marca"></span>{{ e.nombre_estado }}
                      </button>
                    }
                  </div>
                </div>
              }
            }
            @case (16) {
              <div class="m-opciones" role="radiogroup" [attr.aria-label]="titulos[16]">
                @for (x of d.modalidades; track x.id_modalidad) {
                  <button type="button" role="radio" class="m-opcion" [attr.aria-checked]="form.id_modalidad == x.id_modalidad" (click)="elegir('id_modalidad', x.id_modalidad)">
                    <span class="m-opcion-marca"></span>{{ x.nombre_modalidad }}
                  </button>
                }
              </div>
            }
            @case (17) {
              <div class="m-opciones" role="radiogroup" [attr.aria-label]="titulos[17]">
                <button type="button" role="radio" class="m-opcion" [attr.aria-checked]="modoSoporte() === 'si'" (click)="modoSoporte.set('si')">
                  <span class="m-opcion-marca"></span>Me atendió soporte remoto
                </button>
                <button type="button" role="radio" class="m-opcion" [attr.aria-checked]="modoSoporte() === 'no'" (click)="modoSoporte.set('no')">
                  <span class="m-opcion-marca"></span>Soporte no contesta
                </button>
              </div>
              @if (modoSoporte() === 'si') {
                <label class="m-campo">
                  <span class="m-etiqueta">Nombre de la persona de soporte remoto de Prosegur</span>
                  <input class="m-entrada" [(ngModel)]="form.soporte_remoto" maxlength="40" autocomplete="off" />
                </label>
              } @else if (modoSoporte() === 'no') {
                @if (!f.hora_contacto_soporte) {
                  <p class="m-nota">Registra la hora en que te comunicas con soporte. Si en {{ reglas.espera_soporte_min }} minutos no contestan, dejas la foto del chat o la llamada.</p>
                  <button type="button" class="m-boton m-boton-sec" [disabled]="enviando()" (click)="avanzar('contacto')"><app-icono nombre="clock" />Me comuniqué con soporte ahora</button>
                } @else {
                  <p class="m-curso" [class.m-curso-hecho]="faltaSoporte() <= 0">
                    @if (faltaSoporte() > 0) {
                      <span class="m-punto-vivo"></span>Te comunicaste a las {{ hhmm(f.hora_contacto_soporte) }} · faltan {{ reloj(faltaSoporte()) }}
                    } @else {
                      <app-icono nombre="check" [trazo]="2.5" />Te comunicaste a las {{ hhmm(f.hora_contacto_soporte) }} · ya pasaron {{ reglas.espera_soporte_min }} min
                    }
                  </p>
                  <app-evidencias-tecnico [idOrden]="idOrden" [remision]="f.datos['numero_remision'] || ''" [tipos]="['soporte']" [mostrarTotal]="false" (cambio)="fotosVivas.set($event)" />
                }
              }
            }
            @case (18) {
              <div class="m-opciones" role="radiogroup" [attr.aria-label]="titulos[18]">
                @for (c of d.calificaciones; track c.id_calificacion) {
                  <button type="button" role="radio" class="m-opcion" [attr.aria-checked]="form.id_calificacion == c.id_calificacion" (click)="elegir('id_calificacion', c.id_calificacion)">
                    <span class="m-opcion-marca"></span>{{ c.nombre_calificacion }}
                  </button>
                }
              </div>
            }
            @case (19) {
              <div class="m-campos-dos">
                <label class="m-campo"><span class="m-etiqueta">Nombre de quien firma</span><input class="m-entrada" [(ngModel)]="form.administrador_punto" maxlength="40" autocomplete="off" /></label>
                <label class="m-campo"><span class="m-etiqueta">Celular <span class="m-opcional">(opcional)</span></span><input class="m-entrada" type="tel" inputmode="numeric" [(ngModel)]="form.celular_encargado" maxlength="12" autocomplete="off" /></label>
              </div>
              @if (fotos()['firma'] > 0) {
                <p class="m-curso m-curso-hecho"><app-icono nombre="check" [trazo]="2.5" />Ya hay una firma guardada. Firma abajo solo si quieres reemplazarla.</p>
              }
              <div class="m-firma"><app-firma-canvas #firma /></div>
              <button type="button" class="m-enlace-boton m-enlace-centro" (click)="firma.limpiar()">Borrar firma</button>
            }
            @case (20) {
              <dl class="m-datos m-guia-resumen">
                <div><dt>Llegada</dt><dd>{{ hhmm(f.hora_llegada) }}</dd></div>
                <div><dt>Ingreso</dt><dd>{{ f.hora_ingreso ? hhmm(f.hora_ingreso) : 'Sin ingreso' }} · {{ f.ingreso_5_min === 1 ? 'en 5 min' : 'después de 5 min' }}</dd></div>
                @if (!fallido()) {
                  <div><dt>Intervención</dt><dd>desde las {{ hhmm(f.hora_inicio_intervencion) }}</dd></div>
                  <div><dt>Servicio</dt><dd>{{ nombreDe(d.tiposManto, 'id_tipo_mantenimiento', 'nombre_completo', f.datos['id_tipo_mantenimiento']) }}</dd></div>
                  <div><dt>Queda</dt><dd>{{ nombreDe(d.estados, 'id_estado', 'nombre_estado', f.datos['id_estado_maquina']) }}</dd></div>
                } @else {
                  <div><dt>Servicio</dt><dd>Fallido · validado con {{ f.fallido_validado_con }}</dd></div>
                }
                <div><dt>Remisión</dt><dd>{{ f.datos['numero_remision'] }}</dd></div>
                <div><dt>Fotos</dt><dd>{{ fotos()['antes'] + fotos()['remision'] + fotos()['despues'] }}</dd></div>
                <div><dt>Soporte</dt><dd>{{ f.datos['soporte_remoto'] }}</dd></div>
                <div><dt>Calificación</dt><dd>{{ nombreDe(d.calificaciones, 'id_calificacion', 'nombre_calificacion', f.datos['id_calificacion']) }}</dd></div>
                <div><dt>Firmó</dt><dd>{{ f.datos['administrador_punto'] }}</dd></div>
              </dl>
              <div class="m-acciones">
                <app-deslizar texto="Desliza para terminar el servicio" textoOcupado="Tomando tu ubicación…" [ocupado]="enviando()" (confirmar)="terminar()" />
              </div>
            }
          }

          @if (confirmarFallido()) {
            <div class="m-guia-confirmar" role="alertdialog" aria-labelledby="m-fallido-titulo">
              <p id="m-fallido-titulo" class="m-h2-fuerte">¿El servicio queda fallido?</p>
              <p class="m-sub">Después te pedimos con quién lo validaste, las fotos del punto y la firma.</p>
              <div class="m-guia-acciones">
                <button type="button" class="m-boton m-boton-sec" [disabled]="enviando()" (click)="confirmarFallido.set(false)">Cancelar</button>
                <button type="button" class="m-boton m-boton-peligro" [disabled]="enviando()" (click)="avanzar('fallido')">Sí, es fallido</button>
              </div>
            </div>
          }

          @if (errorPaso()) {
            <p class="m-error" role="alert"><app-icono nombre="circle-alert" />{{ errorPaso() }}</p>
          }

          @if (!confirmarFallido() && (botonContinuar() || puedeVolver())) {
            <div class="m-guia-acciones" [class.m-guia-acciones-sola]="!puedeVolver() || !botonContinuar()">
              @if (puedeVolver()) {
                <button type="button" class="m-boton m-boton-sec" [disabled]="enviando()" (click)="volver()">
                  <app-icono nombre="arrow-left" />{{ paso() === 3 ? 'No es fallido' : 'Atrás' }}
                </button>
              }
              @if (botonContinuar()) {
                <button type="button" class="m-boton m-boton-pri" [disabled]="enviando() || !listoParaSeguir()" (click)="continuar()">
                  @if (enviando()) {
                    <app-icono nombre="loader-circle" class="m-girar" />Guardando…
                  } @else {
                    Continuar<app-icono nombre="arrow-right" />
                  }
                </button>
              }
            </div>
          }
        </section>
      }
    </div>
    @if (idOrden) {
      <app-novedades-tecnico #nov [idOrden]="idOrden" (guardado)="novedades.set($event.length)" />
    }
  `
})
export class ServicioGuiado implements OnInit, OnDestroy {
  private api = inject(Api);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  @ViewChild('rep') rep?: RepuestosTecnico;
  @ViewChild('nov') nov!: NovedadesTecnico;
  @ViewChild('firma') firma?: FirmaCanvas;

  idOrden = 0;
  d: any = {};
  o: any = null;
  titulos: Record<number, string> = {};
  reglas = { min_fotos: 3, espera_soporte_min: 15 };
  form: any = {};

  readonly cargando = signal(true);
  readonly error = signal('');
  readonly redirigir = signal<string | null>(null);
  readonly flujo = signal<Flujo | null>(null);
  readonly ruta = signal<number[]>([]);
  readonly fotos = signal<Record<string, number>>({});
  readonly fotosVivas = signal<Record<string, number>>({});
  readonly enviando = signal(false);
  readonly errorPaso = signal('');
  readonly confirmarFallido = signal(false);
  readonly terminado = signal('');
  readonly modoSoporte = signal<'' | 'si' | 'no'>('');
  readonly novedades = signal(0);
  readonly repuestos = signal<RepTec[]>([]);
  /** Pregunta de verificación del paso 5 (sin la respuesta: esa queda en el servidor). */
  readonly verif = signal<{ estado: string; campo: string; opciones: string[]; digitos: boolean; intentos: number; max: number } | null>(null);
  readonly reloj1s = signal(Date.now());
  private desfase = 0;
  private timer: any;

  readonly hhmm = hhmm;
  readonly seriales = [
    { campo: 'serial_router', etiqueta: 'Serial del router' },
    { campo: 'serial_ups', etiqueta: 'Serial de la UPS' }
  ];
  readonly rapidasFallido = ['No tiene correo de autorización', 'Punto cerrado', 'El encargado no se encuentra', 'El cliente no permite intervenir la máquina'];
  readonly rapidasFallas = ['El cliente no reporta fallas', 'Falla en el conteo de efectivo', 'No reporta en la plataforma', 'Atasco de billetes'];
  readonly rapidasEstado = ['Máquina apagada', 'Sin energía en el punto', 'No enciende'];

  readonly paso = computed(() => this.flujo()?.paso_actual ?? 1);
  readonly fallido = computed(() => Number(this.flujo()?.fallido) === 1);
  readonly indice = computed(() => this.ruta().indexOf(this.paso()) + 1);
  readonly total = computed(() => this.ruta().length);
  readonly icono = computed(() => ICONO_PASO[this.paso()] ?? 'circle');
  readonly tramos = computed<Tramo[]>(() => this.ruta().map((_, i) => (i < this.indice() - 1 ? 'hecho' : i === this.indice() - 1 ? 'actual' : 'pendiente')));
  /** Ahora según el reloj del servidor (para las esperas de 5 y 15 minutos). */
  readonly ahora = computed(() => this.reloj1s() + this.desfase);
  readonly puedeVolver = computed(() => {
    const p = this.paso();
    if (p === 3) return true;
    const r = this.ruta();
    const i = r.indexOf(p);
    return i > 0 && !CON_HORA.includes(r[i - 1]!);
  });
  /** Los pasos 2, 4 y 20 se confirman deslizando; el 17 tiene sus propias acciones mientras no elige. */
  readonly botonContinuar = computed(() => {
    const p = this.paso();
    if (p === 2 || p === 4 || p === 20) return false;
    if (p === 17) return this.modoSoporte() === 'si' || (this.modoSoporte() === 'no' && !!this.flujo()?.hora_contacto_soporte);
    return true;
  });
  readonly faltaSoporte = computed(() => {
    const t = ms(this.flujo()?.hora_contacto_soporte);
    return isNaN(t) ? 0 : Math.max(0, t + this.reglas.espera_soporte_min * 60000 - this.ahora());
  });
  readonly fotosServicio = computed(() => {
    const n = this.fotosVivas();
    return (n['antes'] || 0) + (n['remision'] || 0) + (n['despues'] || 0);
  });

  async ngOnInit() {
    this.idOrden = Number(this.route.snapshot.queryParamMap.get('orden') || this.route.snapshot.paramMap.get('orden') || 0);
    this.timer = setInterval(() => this.reloj1s.set(Date.now()), 1000);
    await this.cargar();
  }

  ngOnDestroy() {
    clearInterval(this.timer);
  }

  async cargar() {
    this.cargando.set(true);
    this.error.set('');
    this.redirigir.set(null);
    try {
      const r: any = await this.api.get('tecnicoReporte', 'flujo', { orden: this.idOrden });
      if (!r?.success) {
        this.error.set(r?.msj || 'No se pudo abrir el servicio.');
        this.redirigir.set(r?.redirect || null);
        return;
      }
      this.d = r;
      this.o = r.orden;
      this.titulos = r.titulos || {};
      this.reglas = r.reglas || this.reglas;
      this.cargando.set(false);
      this.aplicar(r);
    } catch {
      this.error.set('Sin conexión con el servidor. Revisa tus datos móviles y vuelve a intentarlo.');
    } finally {
      this.cargando.set(false);
    }
  }

  /** Pinta el estado que devuelve el servidor y prepara el formulario del paso en pantalla. */
  private aplicar(r: any) {
    const ahoraServidor = ms(r.ahora);
    this.desfase = isNaN(ahoraServidor) ? 0 : ahoraServidor - Date.now();
    this.reloj1s.set(Date.now());
    this.flujo.set(r.flujo);
    this.ruta.set(r.ruta || []);
    this.fotos.set(r.fotos || {});
    this.fotosVivas.set(r.fotos || {});
    this.verif.set(r.verificacion || null);
    this.errorPaso.set('');
    this.confirmarFallido.set(false);
    if (Number(r.flujo?.paso_actual) === TERMINADO) {
      this.terminado.set(this.fallido() ? 'Servicio fallido registrado' : 'Servicio terminado');
      return;
    }
    this.prepararPaso();
  }

  private prepararPaso() {
    const f = this.flujo()!;
    const d = f.datos || {};
    const p = f.paso_actual;
    const s = (v: any) => (v === null || v === undefined ? '' : String(v));
    this.form = {
      ingreso_5_min: f.ingreso_5_min === null ? '' : String(f.ingreso_5_min),
      fallido_validado_con: s(f.fallido_validado_con),
      fallido_motivo: s(f.fallido_motivo),
      numero_maquina: s(d['numero_maquina']),
      serial_maquina: s(d['serial_maquina']),
      serial_router: s(d['serial_router']),
      serial_ups: s(d['serial_ups']),
      numero_remision: s(d['numero_remision']),
      fallas_reportadas: s(f.fallas_reportadas),
      id_estado_inicial: s(d['id_estado_inicial']),
      sin_novedad: Number(d['sin_novedad_inicial']) === 1,
      novedad_estado_inicial: s(d['novedad_estado_inicial']),
      limpieza_realizada: Number(f.limpieza_realizada) === 1,
      actividades_realizadas: s(d['actividades_realizadas']),
      registro_documental: Number(f.registro_documental) === 1,
      id_tipo_mantenimiento: s(d['id_tipo_mantenimiento']),
      sin_componentes_motivo: s(f.sin_componentes_motivo),
      pendientes: s(d['pendientes']),
      id_estado_maquina: s(d['id_estado_maquina']),
      id_modalidad: s(d['id_modalidad'] ?? this.o?.id_modalidad),
      soporte_remoto: d['soporte_remoto'] && Number(f.soporte_contesto) === 1 ? s(d['soporte_remoto']) : '',
      id_calificacion: s(d['id_calificacion']),
      administrador_punto: s(d['administrador_punto'] || f.fallido_validado_con),
      celular_encargado: s(d['celular_encargado'])
    };
    // Lo escrito en este paso y no enviado (se cerró la app, se fue la señal) vuelve.
    try {
      const b = localStorage.getItem(this.claveLocal(p));
      if (b) Object.assign(this.form, JSON.parse(b));
    } catch {}
    this.modoSoporte.set(Number(f.soporte_contesto) === 1 ? 'si' : f.hora_contacto_soporte ? 'no' : '');
    this.repuestos.set(Array.isArray(d['repuestos']) ? d['repuestos'] : []);
    this.cdr.detectChanges();
    if (p === 13) this.rep?.establecer(Array.isArray(this.form['repuestos']) ? this.form['repuestos'] : this.repuestos());
    if (p === 3 || p === 10) this.contarNovedades();
  }

  abrirNovedades() {
    this.nov?.abrir();
  }

  private async contarNovedades() {
    const ids = await this.nov.consultar();
    this.nov.fusionar(ids);
    this.novedades.set(this.nov.actuales.length);
  }

  private claveLocal(paso: number) {
    return `servicio_guiado_${this.idOrden}_${paso}`;
  }

  guardarLocal() {
    if (!this.flujo()) return;
    try {
      const copia = { ...this.form, repuestos: this.repuestos() };
      localStorage.setItem(this.claveLocal(this.paso()), JSON.stringify(copia));
    } catch {}
  }

  private borrarLocal(paso: number) {
    try {
      localStorage.removeItem(this.claveLocal(paso));
    } catch {}
  }

  elegir(campo: string, valor: any) {
    this.form[campo] = String(valor);
    this.errorPaso.set('');
    this.guardarLocal();
  }

  agregarTexto(campo: string, t: string) {
    const actual = String(this.form[campo] || '').trim();
    this.form[campo] = actual ? `${actual}. ${t}` : t;
    this.guardarLocal();
  }

  cambioRepuestos(l: RepTec[]) {
    this.repuestos.set([...l]);
    this.guardarLocal();
  }

  /** Habilita «Continuar» solo con lo mínimo en pantalla; la validación completa la hace el servidor. */
  listoParaSeguir(): boolean {
    const f = this.form;
    switch (this.paso()) {
      case 1:
        return f['ingreso_5_min'] === '1' || f['ingreso_5_min'] === '0';
      case 5:
        return this.verif()?.estado !== 'pendiente' || !!f['opcion'];
      case 8:
        return !!f['id_estado_inicial'] && (this.fotosVivas()['antes'] || 0) >= 1;
      case 11:
        return !!f['registro_documental'];
      case 12:
        return !!f['id_tipo_mantenimiento'];
      case 14: {
        const n = this.fotosVivas();
        const base = (n['antes'] || 0) >= 1 && (n['remision'] || 0) >= 1;
        return this.fallido() ? base : base && (n['despues'] || 0) >= 1 && this.fotosServicio() >= this.reglas.min_fotos;
      }
      case 16:
        return !!f['id_modalidad'];
      case 17:
        return this.modoSoporte() === 'si' ? String(f['soporte_remoto'] || '').trim().length >= 3 : this.faltaSoporte() <= 0 && (this.fotosVivas()['soporte'] || 0) > 0;
      case 18:
        return !!f['id_calificacion'];
      default:
        return true;
    }
  }

  continuar() {
    if (this.paso() === 17) this.avanzar(this.modoSoporte() === 'si' ? 'contesto' : 'sin_respuesta');
    else if (this.paso() === 5 && this.verif()?.estado === 'pendiente') this.avanzar('verificar');
    else this.avanzar();
  }

  async avanzar(accionPaso = '') {
    if (this.enviando()) return;
    const paso = this.paso();
    const datos: Record<string, any> = { ...this.form };
    if (paso === 13) datos['repuestos'] = this.repuestos();
    if (paso === 19) datos['firma'] = this.firma?.tieneFirma() ? this.firma.dataUrl() : '';
    this.errorPaso.set('');
    this.enviando.set(true);
    try {
      const r: any = await this.api.postJson('tecnicoReporte', 'flujoPaso', { id_orden: this.idOrden, paso, accion_paso: accionPaso, datos });
      if (r?.success) {
        if (accionPaso !== 'contacto') this.borrarLocal(paso);
        vibrar(20);
        this.aplicar(r);
        // Guardado pero con algo que decir (p. ej. la verificación no coincidió): se queda en el paso y lo muestra.
        if (r.aviso) this.errorPaso.set(r.aviso);
        if (accionPaso !== 'contacto') window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        this.errorPaso.set(r?.msj || 'No se pudo guardar el paso.');
        if (r?.redirect) this.router.navigateByUrl('/' + r.redirect);
      }
    } catch {
      this.errorPaso.set('Sin conexión con el servidor. Lo que escribiste sigue aquí: busca señal y vuelve a intentar.');
    } finally {
      this.enviando.set(false);
    }
  }

  async volver() {
    if (this.enviando()) return;
    this.guardarLocal();
    this.enviando.set(true);
    try {
      const r: any = await this.api.postForm('tecnicoReporte', 'flujoVolver', { id_orden: this.idOrden });
      if (r?.success) this.aplicar(r);
      else this.errorPaso.set(r?.msj || 'No se pudo volver al paso anterior.');
    } catch {
      this.errorPaso.set('Sin conexión con el servidor. Vuelve a intentar.');
    } finally {
      this.enviando.set(false);
    }
  }

  /** Paso 20: hora de salida con GPS obligatorio y cierre del servicio. */
  terminar() {
    this.errorPaso.set('');
    this.enviando.set(true);
    if (!navigator.geolocation) {
      this.falloTerminar('Tu celular no permite tomar la ubicación GPS, y es obligatoria para terminar.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const r: any = await this.api.postForm('tecnicoReporte', 'flujoFinalizar', {
            id_orden: this.idOrden,
            latitud: pos.coords.latitude,
            longitud: pos.coords.longitude
          });
          if (r?.success) {
            vibrar(40);
            this.aplicar(r);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            if (r?.flujo) this.aplicar(r);
            this.falloTerminar(r?.msj || 'No se pudo terminar el servicio.');
          }
        } catch {
          this.falloTerminar('Sin conexión con el servidor. Todo lo diligenciado está guardado: busca señal y vuelve a deslizar.');
        } finally {
          this.enviando.set(false);
        }
      },
      (e) => this.falloTerminar(MENSAJES_GPS[e.code] || 'No se pudo tomar la ubicación GPS. Vuelve a deslizar.'),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  private falloTerminar(m: string) {
    this.errorPaso.set(m);
    this.enviando.set(false);
  }

  // ---------------------------------------------------------------- textos
  ayuda(): string {
    switch (this.paso()) {
      case 1:
        return 'Respóndelo apenas llegues: ¿el cliente te dio ingreso dentro de los primeros 5 minutos?';
      case 2:
        return 'Desliza en el momento en que entres al punto: la hora se guarda sola.';
      case 3:
        return 'Escribe con quién validaste que el servicio no se puede hacer y por qué.';
      case 4:
        return 'Desliza cuando empieces a trabajar en la máquina: la hora se guarda sola.';
      case 5:
        return this.verif()?.estado === 'pendiente' ? 'Una pregunta rápida para confirmar que estás frente a la máquina.' : 'Revisa los seriales en la máquina, el router y la UPS.';
      case 6:
        return 'Elige el número de la remisión física que vas a diligenciar.';
      case 7:
        return 'Verifica las fallas o pregúntale al cliente cuáles ha notado.';
      case 8:
        return this.fallido() ? '¿Cómo estaba la máquina? Toma la foto del punto.' : '¿Cómo encontraste la máquina al llegar? Toma la foto del «antes» antes de tocarla.';
      case 9:
        return 'Describe la novedad con la que encontraste la máquina, si la tiene.';
      case 10:
        return 'Primero la limpieza y después la novedad que presente la máquina.';
      case 11:
        return 'Diligencia los documentos del servicio antes de continuar.';
      case 12:
        return '¿Qué servicio le hiciste a la máquina?';
      case 13:
        return this.esCorrectivo() ? 'Es un correctivo: agrega los componentes que cambiaste.' : 'Si cambiaste algún componente, agrégalo; si no, continúa.';
      case 14:
        return this.fallido() ? 'Fotos del punto y de la remisión.' : 'Fotos del antes, de la remisión y del después.';
      case 15:
        return this.fallido() ? 'Lo que queda pendiente con este punto.' : 'Lo que le hace falta a la máquina y cómo queda.';
      case 16:
        return 'Confirma si el servicio es urbano o interurbano.';
      case 17:
        return `Escribe quién te atendió. Si no contestan en ${this.reglas.espera_soporte_min} minutos, deja la foto del chat o la llamada.`;
      case 18:
        return '¿Cómo califica el cliente el servicio?';
      case 19:
        return 'Pídele al cliente que firme en el recuadro.';
      case 20:
        return 'Revisa el resumen y desliza al salir del punto: se guardan la hora y tu ubicación.';
      default:
        return '';
    }
  }

  esperaTexto(): string {
    const min = Math.floor((this.ahora() - ms(this.flujo()?.hora_llegada)) / 60000);
    if (isNaN(min)) return '';
    if (min < 5) return `llevas ${Math.max(0, min)} min`;
    return `ya pasaron ${min} min`;
  }

  esCorrectivo(): boolean {
    const id = this.flujo()?.datos?.['id_tipo_mantenimiento'];
    return this.nombreDe(this.d.tiposManto, 'id_tipo_mantenimiento', 'nombre_completo', id).toUpperCase().includes('CORRECTIVO');
  }

  rapidasPendientes(): string[] {
    return this.fallido() ? ['Reprogramar visita', 'Reprogramar con correo de autorización'] : ['Sin pendientes'];
  }

  maquina(): string {
    return [this.o?.device_id, this.o?.nombre_tipo_maquina].filter(Boolean).join(' · ') || 'Sin máquina';
  }

  nombreDe(lista: any[], campo: string, texto: string, valor: any): string {
    return String((lista || []).find((x) => String(x[campo]) === String(valor))?.[texto] ?? '');
  }

  reloj(msRestantes: number): string {
    const t = Math.ceil(msRestantes / 1000);
    return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  }
}
