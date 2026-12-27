import { NgStyle } from '@angular/common';
import { DecimalPipe } from '@angular/common';
import { Component, effect, input, output, signal } from '@angular/core';
import { NearbyBranchResponse } from '../../core/models/api.model';

@Component({
  selector: 'app-map',
  imports: [NgStyle, DecimalPipe],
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

  readonly selectedBranch = signal<NearbyBranchResponse | null>(null);

  constructor() {
    effect(() => {
      const branches = this.branches();
      if (!branches.some((branch) => branch.id === this.selectedBranch()?.id)) {
        this.selectedBranch.set(branches[0] ?? null);
      }
    });
  }

  selectBranch(branch: NearbyBranchResponse): void {
    this.selectedBranch.set(branch);
  }

  markerStyle(branch: NearbyBranchResponse): Record<string, string> {
    const seed = branch.id * 92821 + branch.address.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
    return {
      left: `${20 + (seed % 58)}%`,
      top: `${18 + ((seed >>> 5) % 55)}%`,
    };
  }
}
