import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, input } from '@angular/core';
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  CalendarDays,
  Check,
  ChevronRight,
  CircleAlert,
  Clock,
  ClockPlus,
  FileClock,
  LoaderCircle,
  LogOut,
  MapPin,
  Menu,
  Navigation,
  PackagePlus,
  ParkingMeter,
  Plus,
  RefreshCw,
  Route,
  Search,
  Timer,
  Wrench,
  X,
  type IconNode
} from 'lucide';

/** Íconos de la experiencia del motorizado (Lucide, trazo uniforme). Solo se empaquetan los que están aquí. */
const ICONOS: Record<string, IconNode> = {
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  boxes: Boxes,
  'calendar-days': CalendarDays,
  check: Check,
  'chevron-right': ChevronRight,
  'circle-alert': CircleAlert,
  clock: Clock,
  'clock-plus': ClockPlus,
  'file-clock': FileClock,
  'loader-circle': LoaderCircle,
  'log-out': LogOut,
  'map-pin': MapPin,
  menu: Menu,
  navigation: Navigation,
  'package-plus': PackagePlus,
  'parking-meter': ParkingMeter,
  plus: Plus,
  'refresh-cw': RefreshCw,
  route: Route,
  search: Search,
  timer: Timer,
  wrench: Wrench,
  x: X
};

const SVG = 'http://www.w3.org/2000/svg';

@Component({
  selector: 'app-icono',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
  host: { 'aria-hidden': 'true' },
  styles: `
    :host { display: inline-flex; width: 1.25em; height: 1.25em; flex-shrink: 0; }
    :host ::ng-deep svg { width: 100%; height: 100%; display: block; }
  `
})
export class Icono {
  readonly nombre = input.required<string>();
  readonly trazo = input(2);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    effect(() => {
      const nodo = ICONOS[this.nombre()] ?? [];
      const svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', String(this.trazo()));
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      for (const [etiqueta, atributos] of nodo) {
        const hijo = document.createElementNS(SVG, etiqueta);
        for (const [k, v] of Object.entries(atributos)) hijo.setAttribute(k, String(v));
        svg.appendChild(hijo);
      }
      this.host.nativeElement.replaceChildren(svg);
    });
  }
}
