import { ChangeDetectionStrategy, Component, NgZone, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { instalarIconosLucide } from './shared/iconos-lucide';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `<router-outlet />`
})
export class App {
  constructor() {
    // Un solo juego de íconos (Lucide, trazo 2) también en las pantallas que aún escriben Font Awesome.
    instalarIconosLucide(inject(NgZone));
  }
}
