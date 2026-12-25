import { Component, inject, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { CutResponse } from '../../core/models/api.model';
import { Cut } from '../../core/services/cut';

@Component({
  selector: 'app-cut-catalog',
  imports: [CurrencyPipe],
  template: `
    @if (cuts().length === 0) {
      <div class="empty-state">
        <h2>No hay cortes disponibles</h2>
        <p>Esta sucursal aún no publicó servicios.</p>
      </div>
    } @else {
      <div class="cut-grid">
        @for (cut of cuts(); track cut.id) {
          <article class="cut-card">
            <div class="cut-image" [class.no-image]="!getImageUrl(cut.imageUrl)">
              @if (getImageUrl(cut.imageUrl); as imageUrl) {
                <img [src]="imageUrl" [alt]="cut.name" />
              } @else {
                <span>{{ cut.name.trim().slice(0, 1) || '?' }}</span>
              }
            </div>
            <div class="cut-copy">
              <h2>{{ cut.name }}</h2>
              <p>{{ cut.description }}</p>
              <div class="cut-footer">
                <strong>{{ cut.price | currency:'USD':'symbol':'1.0-0' }}</strong>
                <button type="button" (click)="reserve.emit(cut)">Reservar</button>
              </div>
            </div>
          </article>
        }
      </div>
    }
  `,
  styles: `
    .cut-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
    .cut-card { overflow: hidden; border: 1px solid #d2cec2; border-radius: 3px; background: #fbfaf6; }
    .cut-image { height: 300px; display: grid; place-items: center; overflow: hidden; background: #26262a; }
    .cut-image img { width: 100%; height: 100%; object-fit: cover; }
    .cut-copy { padding: 18px; }
    .cut-copy h2 { margin: 0 0 8px; font-family: Georgia, serif; font-size: 28px; }
    .cut-copy p { min-height: 48px; margin: 0; color: #77736a; line-height: 1.5; }
    .cut-footer { display: flex; align-items: center; justify-content: space-between; margin-top: 18px; }
    .cut-footer strong { font-family: Georgia, serif; font-size: 24px; }
    button { min-height: 44px; border: 0; border-radius: 3px; padding: 0 18px; color: #fff; background: #151518; font: inherit; font-weight: 900; cursor: pointer; }
    .cut-image.no-image span { width: 82px; height: 82px; display: grid; place-items: center; border: 1px solid #706d64; border-radius: 50%; color: #fff; font-family: Georgia, serif; font-size: 42px; }
    .empty-state { padding: 54px 24px; border: 1px solid #d2cec2; text-align: center; color: #77736a; }
    .empty-state h2 { margin: 0 0 8px; color: #151518; font-family: Georgia, serif; }
    @media (max-width: 900px) { .cut-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .cut-image { height: 260px; } }
    @media (max-width: 600px) { .cut-grid { grid-template-columns: 1fr; } .cut-image { height: 240px; } }
  `,
})
export class CutCatalogComponent {
  private readonly cutApi = inject(Cut);
  readonly cuts = input<CutResponse[]>([]);
  readonly reserve = output<CutResponse>();

  getImageUrl(imageUrl: string | null): string | null {
    return this.cutApi.getImageUrl(imageUrl);
  }
}
