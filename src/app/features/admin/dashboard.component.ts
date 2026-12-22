import { Component, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BarberShopResponse, BranchResponse } from '../../core/models/api.model';
import { BarberShop } from '../../core/services/barber-shop';
import { Branch } from '../../core/services/branch';
import { AdminUsersComponent } from './admin-users.component';
import { BranchManagementComponent } from './branch-management.component';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AdminUsersComponent,
    BranchManagementComponent,
  ],
})
export class DashboardComponent implements OnInit {
  private readonly barberShops = inject(BarberShop);
  private readonly branches = inject(Branch);
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);

  readonly shops = signal<BarberShopResponse[]>([]);
  readonly shopBranches = signal<BranchResponse[]>([]);
  readonly selectedShopId = signal<number | null>(null);
  readonly selectedBranchId = signal<number | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly activePanel = signal<'shops' | 'users'>('shops');
  readonly editingShopId = signal<number | null>(null);
  readonly editingBranchId = signal<number | null>(null);
  readonly shopForm = this.formBuilder.nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    description: [''],
  });

  readonly branchForm = this.formBuilder.nonNullable.group({
    address: ['', Validators.required],
    city: ['', Validators.required],
    phoneNumber: ['', Validators.required],
    isMainBranch: [false],
  });

  readonly shopEditForm = this.formBuilder.nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    description: [''],
  });

  readonly branchEditForm = this.formBuilder.nonNullable.group({
    address: ['', Validators.required],
    city: ['', Validators.required],
    phoneNumber: ['', Validators.required],
    isMainBranch: [false],
  });

  ngOnInit(): void {
    this.loadShops();
  }

  selectPanel(panel: 'shops' | 'users'): void {
    this.activePanel.set(panel);
  }

  loadShops(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.barberShops.getAll(undefined, 1, 100).subscribe({
      next: (page) => {
        const ownerId = localStorage.getItem('barber_owner_id');
        const role = (localStorage.getItem('barber_selected_role') ?? '')
          .replace(/[^a-z]/gi, '')
          .toLowerCase();
        const ownedShops = role !== 'superadmin' && ownerId
          ? page.items.filter((shop) => shop.ownerId === ownerId)
          : page.items;
        this.shops.set(ownedShops);
        const savedShopId = Number(localStorage.getItem('barber_selected_shop_id'));
        const selected =
          ownedShops.find((shop) => shop.id === savedShopId) ??
          ownedShops[0] ??
          null;
        this.selectShop(selected?.id ?? null);
        this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(this.apiError(error));
        this.isLoading.set(false);
      },
    });
  }

  selectShop(shopId: number | null): void {
    this.selectedShopId.set(shopId);
    this.selectedBranchId.set(null);
    this.shopBranches.set([]);

    if (shopId === null) return;
    localStorage.setItem('barber_selected_shop_id', String(shopId));

    this.branches.getAll(shopId, undefined, 1, 100).subscribe({
      next: (page) => {
        this.shopBranches.set(page.items);
        const mainBranch = page.items.find((branch) => branch.isMainBranch) ?? null;
        this.selectBranch(mainBranch?.id ?? null);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(this.apiError(error));
      },
    });
  }

  selectBranch(branchId: number | null): void {
    this.selectedBranchId.set(branchId);
    if (branchId !== null) {
      localStorage.setItem('barber_selected_branch_id', String(branchId));
    }
  }

  createShop(): void {
    if (this.shopForm.invalid) {
      this.shopForm.markAllAsTouched();
      return;
    }

    const value = this.shopForm.getRawValue();
    this.barberShops
      .create({
        name: value.name,
        email: value.email,
        description: value.description || null,
        logoUrl: null,
        coverImageUrl: null,
      })
      .subscribe({
        next: (shop) => {
          this.shopForm.reset();
          this.loadShops();
          this.selectedShopId.set(shop.id);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(this.apiError(error));
        },
      });
  }

  createBranch(): void {
    const shopId = this.selectedShopId();
    if (shopId === null) {
      this.errorMessage.set('Selecciona una barbería antes de crear una sucursal.');
      return;
    }
    if (this.branchForm.invalid) {
      this.branchForm.markAllAsTouched();
      return;
    }

    const value = this.branchForm.getRawValue();
    this.branches
      .create({
        barberShopId: shopId,
        address: value.address,
        city: value.city,
        phoneNumber: value.phoneNumber,
        isMainBranch: value.isMainBranch,
      })
      .subscribe({
        next: (branch) => {
          this.branchForm.reset({ address: '', city: '', phoneNumber: '', isMainBranch: false });
          this.loadShops();
          this.selectShop(shopId);
          if (branch.isMainBranch) this.selectBranch(branch.id);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(this.apiError(error));
        },
      });
  }

  startEditShop(shop: BarberShopResponse): void {
    this.editingShopId.set(shop.id);
    this.editingBranchId.set(null);
    this.shopEditForm.reset({
      name: shop.name,
      email: shop.email,
      description: shop.description ?? '',
    });
  }

  cancelEditShop(): void {
    this.editingShopId.set(null);
  }

  updateShop(shop: BarberShopResponse): void {
    if (this.shopEditForm.invalid) {
      this.shopEditForm.markAllAsTouched();
      return;
    }
    const value = this.shopEditForm.getRawValue();
    this.barberShops
      .update(shop.id, {
        name: value.name,
        email: value.email,
        description: value.description || null,
        logoUrl: shop.logoUrl,
        coverImageUrl: shop.coverImageUrl,
      })
      .subscribe({
        next: () => {
          this.cancelEditShop();
          this.loadShops();
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(this.apiError(error));
        },
      });
  }

  startEditBranch(branch: BranchResponse): void {
    this.editingBranchId.set(branch.id);
    this.editingShopId.set(null);
    this.branchEditForm.reset({
      address: branch.address,
      city: branch.city,
      phoneNumber: branch.phoneNumber,
      isMainBranch: branch.isMainBranch,
    });
  }

  cancelEditBranch(): void {
    this.editingBranchId.set(null);
  }

  updateBranch(branch: BranchResponse): void {
    if (this.branchEditForm.invalid) {
      this.branchEditForm.markAllAsTouched();
      return;
    }
    const value = this.branchEditForm.getRawValue();
    this.branches
      .update(branch.id, {
        barberShopId: branch.barberShopId,
        address: value.address,
        city: value.city,
        phoneNumber: value.phoneNumber,
        isMainBranch: value.isMainBranch,
      })
      .subscribe({
        next: () => {
          this.cancelEditBranch();
          this.selectShop(branch.barberShopId);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(this.apiError(error));
        },
      });
  }

  logout(): void {
    localStorage.removeItem('barber_access_token');
    localStorage.removeItem('barber_refresh_token');
    localStorage.removeItem('barber_selected_role');
    localStorage.removeItem('barber_owner_id');
    localStorage.removeItem('barber_selected_shop_id');
    localStorage.removeItem('barber_selected_branch_id');
    sessionStorage.removeItem('barber_session_type');
    void this.router.navigate(['/login']);
  }

  private apiError(error: HttpErrorResponse): string {
    const detail = error.error?.detail;
    return typeof detail === 'string' ? detail : 'No se pudo completar la solicitud.';
  }
}
