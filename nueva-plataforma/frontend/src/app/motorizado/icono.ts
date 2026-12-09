import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, input } from '@angular/core';
import {
  ArrowBigUp,
  ArrowLeft,
  ArrowRight,
  Boxes,
  CalendarDays,
  Check,
  ChevronRight,
  Circle,
  CircleAlert,
  CircleCheck,
  Clock,
  ClockPlus,
  FileClock,
  LoaderCircle,
  LogOut,
  MailCheck,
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
  // Servicio guiado (20 pasos).
  Ban,
  Camera,
  ClipboardCheck,
  Cpu,
  DoorOpen,
  Headset,
  MessageSquare,
  Signature,
  Sparkles,
  Star,
  // Oficina: armazón, menús e inicios.
  Banknote,
  Bike,
  ChartColumn,
  ChartLine,
  ChartPie,
  ChevronDown,
  ChevronLeft,
  CirclePlus,
  ClipboardList,
  FileSpreadsheet,
  FileText,
  Gauge,
  History,
  House,
  KeyRound,
  ListChecks,
  MapPinned,
  PackageSearch,
  Puzzle,
  Receipt,
  Settings,
  Ticket,
  TrafficCone,
  Truck,
  Upload,
  UserCog,
  Users,
  type IconNode
} from 'lucide';

/** Íconos de la plataforma (Lucide, trazo uniforme). Solo se empaquetan los que están aquí. */
const ICONOS: Record<string, IconNode> = {
  banknote: Banknote,
  bike: Bike,
  'chart-column': ChartColumn,
  'chart-line': ChartLine,
  'chart-pie': ChartPie,
  'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft,
  'circle-plus': CirclePlus,
  'clipboard-list': ClipboardList,
  'file-spreadsheet': FileSpreadsheet,
  'file-text': FileText,
  gauge: Gauge,
  history: History,
  house: House,
  'key-round': KeyRound,
  'list-checks': ListChecks,
  'map-pinned': MapPinned,
  'package-search': PackageSearch,
  puzzle: Puzzle,
  receipt: Receipt,
  settings: Settings,
  ticket: Ticket,
  'traffic-cone': TrafficCone,
  truck: Truck,
  upload: Upload,
  'user-cog': UserCog,
  users: Users,
  'arrow-big-up': ArrowBigUp,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  boxes: Boxes,
  'calendar-days': CalendarDays,
  check: Check,
  'chevron-right': ChevronRight,
  circle: Circle,
  'circle-alert': CircleAlert,
  'circle-check': CircleCheck,
  clock: Clock,
  'clock-plus': ClockPlus,
  'file-clock': FileClock,
  'loader-circle': LoaderCircle,
  'log-out': LogOut,
  'mail-check': MailCheck,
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
  x: X,
  ban: Ban,
  camera: Camera,
  'clipboard-check': ClipboardCheck,
  cpu: Cpu,
  'door-open': DoorOpen,
  headset: Headset,
  'message-square': MessageSquare,
  signature: Signature,
  sparkles: Sparkles,
  star: Star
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
