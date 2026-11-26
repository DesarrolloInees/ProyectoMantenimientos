import { animate } from 'motion';

/** Resorte común de la experiencia del motorizado: firme y corto (~220 ms), sin rebote visible. */
export const RESORTE = { type: 'spring' as const, stiffness: 520, damping: 46, mass: 1 };

export function sinMovimiento(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function vibrar(ms = 18) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* sin vibración en este dispositivo */
  }
}

/** Anima un número con resorte y entrega cada valor; con movimiento reducido salta al destino. */
export function resorte(desde: number, hasta: number, alCambiar: (v: number) => void, velocidad = 0, alTerminar?: () => void) {
  if (sinMovimiento() || desde === hasta) {
    alCambiar(hasta);
    alTerminar?.();
    return { stop() {} };
  }
  return animate(desde, hasta, { ...RESORTE, velocity: velocidad, onUpdate: alCambiar, onComplete: alTerminar });
}

/**
 * Panel que entra desde un borde (menú lateral por la derecha, hoja de detalle por abajo) y se cierra arrastrándolo
 * hacia ese mismo borde. El valor es el desplazamiento en px: 0 = abierto, tamaño = cerrado.
 */
export class PanelDeslizable {
  private valor = 0;
  private anim: { stop(): void } | null = null;
  private inicio: { x: number; y: number; v: number; t: number } | null = null;
  private muestras: { v: number; t: number }[] = [];
  private arrastrando = false;
  private suprimirClic = false;

  constructor(
    private panel: HTMLElement,
    private fondo: HTMLElement,
    private eje: 'x' | 'y',
    private alCerrado: () => void
  ) {}

  private tamano() {
    return this.eje === 'x' ? this.panel.offsetWidth : this.panel.offsetHeight;
  }

  private aplicar(v: number) {
    this.valor = v;
    this.panel.style.transform = this.eje === 'x' ? `translate3d(${v}px,0,0)` : `translate3d(0,${v}px,0)`;
    const t = this.tamano() || 1;
    this.fondo.style.opacity = String(Math.max(0, Math.min(1, 1 - v / t)));
  }

  private ir(destino: number, velocidad = 0, fin?: () => void) {
    this.anim?.stop();
    this.anim = resorte(this.valor, destino, (v) => this.aplicar(v), velocidad, fin);
  }

  abrir() {
    this.aplicar(this.tamano());
    this.ir(0);
  }

  cerrar(velocidad = 0) {
    this.ir(this.tamano(), velocidad, () => this.alCerrado());
  }

  /** Conecta el arrastre para cerrar. `zona` es donde empieza el gesto (todo el panel o solo el asa). */
  conectarArrastre(zona: HTMLElement) {
    zona.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this.anim?.stop();
      this.suprimirClic = false;
      this.inicio = { x: e.clientX, y: e.clientY, v: this.valor, t: e.timeStamp };
      this.muestras = [{ v: this.valor, t: e.timeStamp }];
      this.arrastrando = false;
    });
    zona.addEventListener('pointermove', (e) => {
      if (!this.inicio) return;
      const dx = e.clientX - this.inicio.x;
      const dy = e.clientY - this.inicio.y;
      const d = this.eje === 'x' ? dx : dy;
      const cruzado = this.eje === 'x' ? dy : dx;
      if (!this.arrastrando) {
        if (Math.abs(d) < 8 || Math.abs(d) < Math.abs(cruzado)) {
          if (Math.abs(cruzado) > 10) this.inicio = null; // es desplazamiento del contenido, no arrastre
          return;
        }
        this.arrastrando = true;
        zona.setPointerCapture(e.pointerId);
      }
      // Hacia afuera sigue al dedo; hacia adentro opone resistencia.
      const v = this.inicio.v + d;
      this.aplicar(v >= 0 ? v : v * 0.25);
      this.muestras.push({ v: this.valor, t: e.timeStamp });
      if (this.muestras.length > 5) this.muestras.shift();
    });
    const soltar = (e: PointerEvent) => {
      if (!this.inicio) return;
      const arrastro = this.arrastrando;
      this.inicio = null;
      this.arrastrando = false;
      if (!arrastro) return;
      this.suprimirClic = true;
      const a = this.muestras[0];
      const b = this.muestras[this.muestras.length - 1];
      const velocidad = b && a && b.t > a.t ? ((b.v - a.v) / (b.t - a.t)) * 1000 : 0; // px/s
      if (this.valor > this.tamano() * 0.32 || velocidad > 650) this.cerrar(velocidad);
      else this.ir(0, velocidad);
      void e;
    };
    zona.addEventListener('pointerup', soltar);
    zona.addEventListener('pointercancel', soltar);
    // Un arrastre no debe terminar abriendo el enlace sobre el que empezó.
    zona.addEventListener(
      'click',
      (e) => {
        if (this.suprimirClic) {
          e.preventDefault();
          e.stopPropagation();
          this.suprimirClic = false;
        }
      },
      true
    );
  }
}
