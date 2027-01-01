import { Component, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BarberShopResponse, BranchResponse, UserResponse } from '../../core/models/api.model';
import { BarberShop } from '../../core/services/barber-shop';
import { Branch } from '../../core/services/branch';
import { Government } from '../../core/services/government';
import { Admin } from '../../core/services/admin';
import { User } from '../../core/services/user';
import Swal from 'sweetalert2';
import { AdminUsersComponent } from './admin-users.component';
import { BranchManagementComponent } from './branch-management.component';
import { AssignmentManagementComponent } from './assignment-management.component';
import { UsersComponent } from './users.component';
import { MenuComponent } from '../user/menu.component';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AdminUsersComponent,
    BranchManagementComponent,
    AssignmentManagementComponent,
    UsersComponent,
    MenuComponent,
  ],
})
export class DashboardComponent implements OnInit {
  private readonly barberShops = inject(BarberShop);
  private readonly branches = inject(Branch);
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly government = inject(Government);
  private readonly adminApi = inject(Admin);
  private readonly userApi = inject(User);

  readonly shops = signal<BarberShopResponse[]>([]);
  readonly shopBranches = signal<BranchResponse[]>([]);
  readonly selectedShopId = signal<number | null>(null);
  readonly selectedBranchId = signal<number | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly activePanel = signal<'shops' | 'users' | 'normal-users' | 'assignments'>('shops');
  readonly editingShopId = signal<number | null>(null);
  readonly editingBranchId = signal<number | null>(null);
  readonly isSuperAdmin = signal(false);
  private readonly assignedBranchIds = signal<number[]>([]);
  readonly loggedUser = signal<UserResponse | null>(null);
  readonly isProfileOpen = signal(false);
  readonly isProfileSaving = signal(false);
  readonly isAccountMenuOpen = signal(false);
  readonly isCreateShopExpanded = signal(false);
  readonly isCreateBranchExpanded = signal(false);
  readonly shopForm = this.formBuilder.nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    description: [''],
  });

  readonly branchForm = this.formBuilder.nonNullable.group({
    streetNumber: ['', Validators.required],
    addressBlock: ['', Validators.required],
    addressSuffix: ['', Validators.required],
    cityName: ['', Validators.required],
    municipality: ['', Validators.required],
    phoneNumber: ['', Validators.required],
    isMainBranch: [false],
  });

  readonly shopEditForm = this.formBuilder.nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    description: [''],
  });

  readonly branchEditForm = this.formBuilder.nonNullable.group({
    streetNumber: ['', Validators.required],
    addressBlock: ['', Validators.required],
    addressSuffix: ['', Validators.required],
    cityName: ['', Validators.required],
    municipality: ['', Validators.required],
    phoneNumber: ['', Validators.required],
    isMainBranch: [false],
  });
  readonly profileForm = this.formBuilder.nonNullable.group({
    userName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: ['', Validators.required],
    password: [''],
    confirmPassword: [''],
  });

  ngOnInit(): void {
    const role = (localStorage.getItem('barber_selected_role') ?? '')
      .replace(/[^a-z]/gi, '')
      .toLowerCase();
    this.isSuperAdmin.set(role === 'superadmin');
    this.loadLoggedUser();
    this.loadShops();
  }

  selectPanel(panel: 'shops' | 'users' | 'normal-users' | 'assignments'): void {
    this.activePanel.set(panel);
  }

  openAccountMenu(): void {
    this.isAccountMenuOpen.set(true);
  }

  closeAccountMenu(): void {
    this.isAccountMenuOpen.set(false);
  }

  selectAccountPanel(panel: 'shops' | 'users' | 'normal-users' | 'assignments'): void {
    this.selectPanel(panel);
    this.closeAccountMenu();
  }

  userInitials(): string {
    const name = this.loggedUser()?.userName.trim() ?? '';
    if (!name) return 'A';
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
  }

  openProfile(): void {
    const user = this.loggedUser();
    this.profileForm.reset({
      userName: user?.userName ?? '',
      email: user?.email ?? '',
      phoneNumber: user?.phoneNumber ?? '',
      password: '',
      confirmPassword: '',
    });
    this.isProfileOpen.set(true);
  }

  closeProfile(): void {
    if (this.isProfileSaving()) return;
    this.isProfileOpen.set(false);
  }

  saveProfile(): void {
    const user = this.loggedUser();
    if (!user) return;
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const value = this.profileForm.getRawValue();
    if (value.password && value.password !== value.confirmPassword) {
      void Swal.fire({
        icon: 'warning',
        title: 'Las contraseñas no coinciden',
        confirmButtonColor: '#111114',
      });
      return;
    }

    this.isProfileSaving.set(true);
    const updateRequest = {
      userName: value.userName,
      email: value.email,
      phoneNumber: value.phoneNumber,
      password: value.password || null,
      confirmPassword: value.password ? value.confirmPassword : null,
    };
    const update$ = this.isSuperAdmin()
      || user.roles.some((role) => role.replace(/[^a-z]/gi, '').toLowerCase().includes('admin'))
      ? this.adminApi.update(user.id, updateRequest)
      : this.userApi.update(user.id, updateRequest);
    update$.subscribe({
      next: (updatedUser) => {
        this.loggedUser.set(updatedUser);
        this.isProfileSaving.set(false);
        this.isProfileOpen.set(false);
        void Swal.fire({
          icon: 'success',
          title: 'Perfil actualizado',
          timer: 1800,
          showConfirmButton: false,
        });
      },
      error: (error: HttpErrorResponse) => {
        this.isProfileSaving.set(false);
        void Swal.fire({
          icon: 'error',
          title: 'No se pudo actualizar el perfil',
          text: this.apiError(error),
          confirmButtonColor: '#111114',
        });
      },
    });
  }

  private loadLoggedUser(): void {
    const ownerId = localStorage.getItem('barber_owner_id');
    const accessToken = localStorage.getItem('barber_access_token');
    if (!ownerId || !accessToken) return;

    try {
      const payload = accessToken.split('.')[1];
      const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
      const decoded = decodeURIComponent(
        atob(normalized)
          .split('')
          .map((character) => `%${character.charCodeAt(0).toString(16).padStart(2, '0')}`)
          .join(''),
      );
      const claims = JSON.parse(decoded) as Record<string, unknown>;
      const userName = this.firstStringClaim(claims, [
        'name',
        'unique_name',
        'preferred_username',
        'username',
        'given_name',
        'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name',
      ]);
      const email = this.firstStringClaim(claims, [
        'email',
        'upn',
        'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress',
        'emails',
      ]);
      const phoneNumber = this.firstStringClaim(claims, [
        'phone',
        'phone_number',
        'phoneNumber',
        'telephone',
        'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/mobilephone',
        'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/otherphone',
      ]);
      this.loggedUser.set({
        id: ownerId,
        userName,
        email,
        phoneNumber: phoneNumber || null,
        emailConfirmed: true,
        isActive: true,
        roles: this.readJwtRoles(claims),
      });
    } catch {
      this.loggedUser.set(null);
    }
  }

  private firstStringClaim(claims: Record<string, unknown>, names: string[]): string {
    for (const name of names) {
      const value = claims[name];
      if (typeof value === 'string' && value.trim()) return value.trim();
      if (Array.isArray(value)) {
        const item = value.find((entry): entry is string =>
          typeof entry === 'string' && entry.trim().length > 0,
        );
        if (item) return item.trim();
      }
    }
    return '';
  }

  private readJwtRoles(claims: Record<string, unknown>): string[] {
    const roleClaimNames = [
      'role',
      'roles',
      'http://schemas.microsoft.com/ws/2008/06/identity/claims/role',
    ];
    const roles: string[] = [];
    for (const claimName of roleClaimNames) {
      const value = claims[claimName];
      if (typeof value === 'string') roles.push(value);
      if (Array.isArray(value)) {
        roles.push(...value.filter((role): role is string => typeof role === 'string'));
      }
    }
    return [...new Set(roles)];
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
        if (role !== 'superadmin' && ownerId) {
          this.government.getAll(ownerId, 1, 100).subscribe({
            next: (assignments) => {
              const branchIds = [...new Set(assignments.items.map((item) => item.branchId))];
              this.assignedBranchIds.set(branchIds);
              this.loadAdminShops(page.items, branchIds);
            },
            error: (error: HttpErrorResponse) => {
              this.assignedBranchIds.set([]);
              this.shops.set([]);
              this.errorMessage.set(this.apiError(error));
              this.isLoading.set(false);
            },
          });
          return;
        }
        this.assignedBranchIds.set([]);
        this.shops.set(page.items);
        const ownedShops = page.items;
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
        const branchIds = this.assignedBranchIds();
        const visibleBranches = this.isSuperAdmin()
          ? page.items
          : page.items.filter((branch) => branchIds.includes(branch.id));
        this.shopBranches.set(visibleBranches);
        const mainBranch = visibleBranches.find((branch) => branch.isMainBranch) ?? visibleBranches[0] ?? null;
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
    if (!this.isSuperAdmin()) return;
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
    if (!this.isSuperAdmin()) return;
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
    const address = this.formatAddress(value.streetNumber, value.addressBlock, value.addressSuffix);
    const city = this.formatCity(value.cityName, value.municipality);
    this.branches
      .create({
        barberShopId: shopId,
        address,
        city,
        phoneNumber: value.phoneNumber,
        isMainBranch: value.isMainBranch,
      })
      .subscribe({
        next: (branch) => {
          this.branchForm.reset({
            streetNumber: '',
            addressBlock: '',
            addressSuffix: '',
            cityName: '',
            municipality: '',
            phoneNumber: '',
            isMainBranch: false,
          });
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
    if (!this.isSuperAdmin()) return;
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
    if (!this.isSuperAdmin()) return;
    this.editingBranchId.set(branch.id);
    this.editingShopId.set(null);
    const addressParts = this.parseAddress(branch.address);
    const cityParts = this.parseCity(branch.city);
    this.branchEditForm.reset({
      streetNumber: addressParts.streetNumber,
      addressBlock: addressParts.addressBlock,
      addressSuffix: addressParts.addressSuffix,
      cityName: cityParts.cityName,
      municipality: cityParts.municipality,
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
    const address = this.formatAddress(value.streetNumber, value.addressBlock, value.addressSuffix);
    const city = this.formatCity(value.cityName, value.municipality);
    this.branches
      .update(branch.id, {
        barberShopId: branch.barberShopId,
        address,
        city,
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

  private loadAdminShops(allShops: BarberShopResponse[], branchIds: number[]): void {
    if (branchIds.length === 0) {
      this.shops.set([]);
      this.isLoading.set(false);
      return;
    }

    let remaining = branchIds.length;
    const shopIds = new Set<number>();
    for (const branchId of branchIds) {
      this.branches.getById(branchId).subscribe({
        next: (branch) => {
          shopIds.add(branch.barberShopId);
          remaining -= 1;
          if (remaining === 0) {
            this.shops.set(allShops.filter((shop) => shopIds.has(shop.id)));
            const savedShopId = Number(localStorage.getItem('barber_selected_shop_id'));
            const selected =
              this.shops().find((shop) => shop.id === savedShopId) ??
              this.shops()[0] ??
              null;
            this.selectShop(selected?.id ?? null);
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

  private apiError(error: HttpErrorResponse): string {
    const detail = error.error?.detail;
    return typeof detail === 'string' ? detail : 'No se pudo completar la solicitud.';
  }

  private formatAddress(streetNumber: string, addressBlock: string, addressSuffix: string): string {
    return `Calle ${streetNumber.trim()} #${addressBlock.trim()}-${addressSuffix.trim()}`;
  }

  private formatCity(cityName: string, municipality: string): string {
    return `${cityName.trim()}, ${municipality.trim()}`;
  }

  private parseAddress(address: string): {
    streetNumber: string;
    addressBlock: string;
    addressSuffix: string;
  } {
    const match = address.match(/^Calle\s+(.+?)\s+#(.+?)-(.+)$/i);
    return match
      ? { streetNumber: match[1].trim(), addressBlock: match[2].trim(), addressSuffix: match[3].trim() }
      : { streetNumber: address, addressBlock: '', addressSuffix: '' };
  }

  private parseCity(city: string): { cityName: string; municipality: string } {
    const [cityName = '', municipality = ''] = city.split(',').map((part) => part.trim());
    return { cityName, municipality };
  }
}
