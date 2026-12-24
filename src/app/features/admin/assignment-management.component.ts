import { Component, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import Swal from 'sweetalert2';
import {
  BarberShopResponse,
  BranchResponse,
  GovernmentResponse,
  UserResponse,
} from '../../core/models/api.model';
import { Admin } from '../../core/services/admin';
import { BarberShop } from '../../core/services/barber-shop';
import { Branch } from '../../core/services/branch';
import { Government } from '../../core/services/government';

@Component({
  selector: 'app-assignment-management',
  templateUrl: './assignment-management.component.html',
  styleUrl: './assignment-management.component.scss',
})
export class AssignmentManagementComponent implements OnInit {
  private readonly adminApi = inject(Admin);
  private readonly barberShopApi = inject(BarberShop);
  private readonly branchApi = inject(Branch);
  private readonly governmentApi = inject(Government);

  readonly shops = signal<BarberShopResponse[]>([]);
  readonly branches = signal<BranchResponse[]>([]);
  readonly admins = signal<UserResponse[]>([]);
  readonly assignments = signal<GovernmentResponse[]>([]);
  readonly assignedAdmins = signal<UserResponse[]>([]);
  readonly selectedShopId = signal<number | null>(null);
  readonly selectedBranchId = signal<number | null>(null);
  readonly selectedAdminId = signal('');
  readonly isLoading = signal(true);

  ngOnInit(): void {
    this.loadInitialData();
  }

  private loadInitialData(): void {
    this.isLoading.set(true);
    this.adminApi.getAll(undefined, 1, 100).subscribe({
      next: (adminsPage) => {
        this.admins.set(adminsPage.items);
        if (adminsPage.items[0]) this.selectedAdminId.set(adminsPage.items[0].id);
        this.loadShops();
      },
      error: (error: HttpErrorResponse) => this.showError(error),
    });
  }

  private loadShops(): void {
    this.barberShopApi.getAll(undefined, 1, 100).subscribe({
      next: (shopsPage) => {
        this.shops.set(shopsPage.items);
        const savedShopId = Number(localStorage.getItem('assignment_barber_shop_id'));
        const selected = shopsPage.items.find((shop) => shop.id === savedShopId) ??
          shopsPage.items[0] ?? null;
        if (selected) this.selectShop(selected.id);
        else this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => this.showError(error),
    });
  }

  selectShop(shopId: number): void {
    this.selectedShopId.set(Number(shopId));
    localStorage.setItem('assignment_barber_shop_id', String(shopId));
    this.selectedBranchId.set(null);
    this.branches.set([]);
    this.assignments.set([]);
    this.assignedAdmins.set([]);
    this.isLoading.set(true);

    this.branchApi.getAll(Number(shopId), undefined, 1, 100).subscribe({
      next: (branchesPage) => {
        this.branches.set(branchesPage.items);
        if (branchesPage.items[0]) this.selectBranch(branchesPage.items[0].id);
        else this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => this.showError(error),
    });
  }

  selectBranch(branchId: number): void {
    this.selectedBranchId.set(Number(branchId));
    this.loadAssignments();
  }

  selectAdmin(adminId: string): void {
    this.selectedAdminId.set(adminId);
  }

  assignSelectedAdmin(): void {
    const adminId = this.selectedAdminId();
    const branchId = this.selectedBranchId();
    if (!adminId || branchId === null) return;
    if (this.assignments().some((item) => item.branchId === branchId && item.adminId === adminId)) return;

    this.governmentApi.create({ adminId, branchId }).subscribe({
      next: () => {
        this.loadAssignments();
        void Swal.fire({ icon: 'success', title: 'Administrador asignado', timer: 1800, showConfirmButton: false });
      },
      error: (error: HttpErrorResponse) => this.showError(error),
    });
  }

  removeAssignedAdmin(adminId: string): void {
    const branchId = this.selectedBranchId();
    if (branchId === null) return;
    const assignment = this.assignments().find((item) =>
      item.branchId === branchId && item.adminId === adminId,
    );
    if (!assignment) return;
    this.governmentApi.delete(assignment.id).subscribe({
      next: () => this.loadAssignments(),
      error: (error: HttpErrorResponse) => this.showError(error),
    });
  }

  private loadAssignments(): void {
    const branchId = this.selectedBranchId();
    const admins = this.admins();
    if (branchId === null) return;
    this.isLoading.set(true);
    this.assignments.set([]);
    this.assignedAdmins.set([]);

    if (admins.length === 0) {
      this.isLoading.set(false);
      return;
    }

    const matches: GovernmentResponse[] = [];
    let remaining = admins.length;
    for (const admin of admins) {
      this.governmentApi.getAll(admin.id, 1, 100).subscribe({
        next: (page) => matches.push(...page.items.filter((item) => item.branchId === branchId)),
        complete: () => {
          remaining -= 1;
          if (remaining === 0) {
            this.assignments.set(matches);
            const ids = new Set(matches.map((item) => item.adminId));
            this.assignedAdmins.set(admins.filter((admin) => ids.has(admin.id)));
            this.isLoading.set(false);
          }
        },
        error: () => {
          remaining -= 1;
          if (remaining === 0) this.isLoading.set(false);
        },
      });
    }
  }

  private showError(error: HttpErrorResponse): void {
    this.isLoading.set(false);
    const detail = error.error?.detail;
    void Swal.fire({
      icon: 'error',
      title: 'No se pudo completar la acción',
      text: typeof detail === 'string' ? detail : 'No se pudo completar la solicitud.',
      confirmButtonColor: '#111114',
    });
  }
}
