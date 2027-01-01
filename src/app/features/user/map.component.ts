import { DecimalPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { NearbyBranchResponse } from '../../core/models/api.model';

@Component({
  selector: 'app-map',
  imports: [DecimalPipe],
  templateUrl: './map.component.html',
  styleUrls: ['./map.component.scss'],
})
export class MapComponent {
  readonly branches = input<NearbyBranchResponse[]>([]);
  readonly status = input<'idle' | 'loading' | 'ready' | 'empty' | 'denied' | 'error'>('idle');
  readonly locationMessage = input('');
  readonly closed = output<void>();
  readonly reserve = output<number>();
  readonly retryLocation = output<void>();

  googleMapsUrl(branch: NearbyBranchResponse): string {
    const query = encodeURIComponent(`${branch.latitude},${branch.longitude}`);
    return `https://www.google.com/maps/search/?api=1&query=${query}`;
  }
}
