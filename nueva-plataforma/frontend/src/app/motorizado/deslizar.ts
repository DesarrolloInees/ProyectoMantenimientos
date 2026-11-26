import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  effect,
  inject,
  input,
  output,
  untracked,
  viewChild
} from '@angular/core';
import { Icono } from './icono';
import { resorte, vibrar } from './movimiento';

/**
 * «Desliza para confirmar»: para lo que guarda hora y GPS (marcar entrada, iniciar servicio).
 * Se arrastra el pulgar hasta el final; con teclado, Enter o Espacio confirman.
 */
@Component({
  selector: 'app-deslizar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icono],
  template: `
    <div #pista class="m-desl" [class.m-desl-azul]="tono() === 'azul'" [class.m-desl-ocupado]="ocupado()">
      <div #relleno class="m-desl-relleno"></div>
      <span #etiqueta class="m-desl-texto">{{ ocupado() ? textoOcupado() : texto() }}</span>
      <button
        #pulgar
        type="button"
        class="m-desl-pulgar"
        [attr.aria-label]="texto() + '. Enter para confirmar'"
        [disabled]="ocupado()"
        (keydown.enter)="teclado($event)"
        (keydown.space)="teclado($event)"
      >
        @if (ocupado()) {
          <app-icono nombre="loader-circle" class="m-girar" />
        } @else {
          <app-icono nombre="arrow-right" [trazo]="2.5" />
        }
      </button>
    </div>
  `
})
export class Deslizar implements AfterViewInit, OnDestroy {
  readonly texto = input.required<string>();
  readonly textoOcupado = input('Un momento…');
  readonly ocupado = input(false);
  readonly tono = input<'verde' | 'azul'>('verde');
  readonly confirmar = output<void>();

  private pista = viewChild.required<ElementRef<HTMLElement>>('pista');
  private pulgar = viewChild.required<ElementRef<HTMLButtonElement>>('pulgar');
  private relleno = viewChild.required<ElementRef<HTMLElement>>('relleno');
  private textoEl = viewChild.required<ElementRef<HTMLElement>>('etiqueta');
  private zona = inject(NgZone);

  private x = 0;
  private listo = false;
  private anim: { stop(): void } | null = null;
  private quitar: (() => void)[] = [];

  constructor() {
    // Cuando termina la espera (por error o porque no se pudo seguir), el pulgar vuelve al inicio.
    effect(() => {
      if (!this.ocupado()) untracked(() => this.ir(0));
    });
  }

  private max() {
    const p = this.pista().nativeElement;
    const b = this.pulgar().nativeElement;
    return Math.max(0, p.clientWidth - b.offsetWidth - 8);
  }

  private aplicar(x: number) {
    this.x = x;
    const max = this.max() || 1;
    const avance = Math.max(0, Math.min(1, x / max));
    this.pulgar().nativeElement.style.transform = `translate3d(${x}px,0,0)`;
    // En reposo el relleno queda escondido detrás del pulgar; al deslizar asoma lo recorrido.
    this.relleno().nativeElement.style.width = `${x + 4 + this.pulgar().nativeElement.offsetWidth / 2}px`;
    this.relleno().nativeElement.style.opacity = String(Math.min(1, x / 16));
    this.textoEl().nativeElement.style.opacity = String(Math.max(0, 1 - avance * 1.6));
  }

  private ir(destino: number, velocidad = 0, fin?: () => void) {
    this.anim?.stop();
    if (!this.listo) return;
    this.anim = resorte(this.x, destino, (v) => this.aplicar(v), velocidad, fin);
  }

  private confirmado() {
    vibrar(22);
    this.ir(this.max(), 0, () => this.zona.run(() => this.confirmar.emit()));
  }

  teclado(e: Event) {
    e.preventDefault();
    if (this.ocupado()) return;
    this.confirmado();
  }

  ngAfterViewInit() {
    const b = this.pulgar().nativeElement;
    const p = this.pista().nativeElement;
    this.zona.runOutsideAngular(() => {
      let origen: { x: number; base: number } | null = null;
      let ultimo = { x: 0, t: 0 };
      let velocidad = 0;
      const abajo = (e: PointerEvent) => {
        if (this.ocupado() || e.button !== 0) return;
        this.anim?.stop();
        origen = { x: e.clientX, base: this.x };
        ultimo = { x: this.x, t: e.timeStamp };
        velocidad = 0;
        b.setPointerCapture(e.pointerId);
        b.classList.add('m-desl-activo');
      };
      const mover = (e: PointerEvent) => {
        if (!origen) return;
        const x = Math.max(0, Math.min(this.max(), origen.base + e.clientX - origen.x));
        const dt = e.timeStamp - ultimo.t;
        if (dt > 0) velocidad = ((x - ultimo.x) / dt) * 1000;
        ultimo = { x, t: e.timeStamp };
        this.aplicar(x);
      };
      const arriba = () => {
        if (!origen) return;
        origen = null;
        b.classList.remove('m-desl-activo');
        if (this.x >= this.max() * 0.82) this.confirmado();
        else this.ir(0, velocidad);
      };
      // Un toque en la pista (no en el pulgar) enseña el gesto: el pulgar se asoma y vuelve.
      const pista = (e: PointerEvent) => {
        if (e.target === b || b.contains(e.target as Node) || this.ocupado()) return;
        this.anim?.stop();
        this.ir(Math.min(36, this.max()), 0, () => this.ir(0));
      };
      b.addEventListener('pointerdown', abajo);
      b.addEventListener('pointermove', mover);
      b.addEventListener('pointerup', arriba);
      b.addEventListener('pointercancel', arriba);
      p.addEventListener('pointerdown', pista);
      this.quitar.push(
        () => b.removeEventListener('pointerdown', abajo),
        () => b.removeEventListener('pointermove', mover),
        () => b.removeEventListener('pointerup', arriba),
        () => b.removeEventListener('pointercancel', arriba),
        () => p.removeEventListener('pointerdown', pista)
      );
    });
    this.listo = true;
    this.aplicar(0);
  }

  ngOnDestroy() {
    this.anim?.stop();
    this.quitar.forEach((f) => f());
  }
}
