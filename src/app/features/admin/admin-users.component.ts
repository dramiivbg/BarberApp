import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  CreateAdminRequest,
  UpdateUserRequest,
  UserResponse,
} from '../../core/models/api.model';
import { Admin } from '../../core/services/admin';

@Component({
  selector: 'app-admin-users',
  templateUrl: './admin-users.component.html',
  styleUrl: './admin-users.component.scss',
  standalone: true,
  imports: [ReactiveFormsModule],
  host: { class: 'admin-users-panel' },
})
export class AdminUsersComponent implements OnInit {
  private readonly adminsApi = inject(Admin);
  private readonly formBuilder = inject(FormBuilder);

  readonly isSuperAdmin = signal(false);
  readonly admins = signal<UserResponse[]>([]);
  readonly editingAdminId = signal<string | null>(null);
  readonly isSavingAdmin = signal(false);
  readonly isLoading = signal(false);
  readonly isFormOpen = signal(false);
  readonly searchTerm = signal('');
  readonly errorMessage = signal('');

  readonly filteredAdmins = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) return this.admins();
    return this.admins().filter((admin) =>
      [admin.userName, admin.email, admin.phoneNumber ?? '', admin.roles.join(' ')]
        .join(' ')
        .toLowerCase()
        .includes(term),
    );
  });

  readonly adminForm = this.formBuilder.nonNullable.group({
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
    this.loadAdmins();
  }

  loadAdmins(): void {
    this.errorMessage.set('');
    this.isLoading.set(true);
    if (this.isSuperAdmin()) {
      this.adminsApi.getAll(undefined, 1, 100).subscribe({
        next: (page) => {
          this.admins.set(page.items);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(this.apiError(error));
          this.isLoading.set(false);
        },
      });
      return;
    }

    const ownerId = localStorage.getItem('barber_owner_id');
    if (!ownerId) {
      this.admins.set([]);
      this.isLoading.set(false);
      return;
    }
    this.adminsApi.getById(ownerId).subscribe({
      next: (admin) => {
        this.admins.set([admin]);
        this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(this.apiError(error));
        this.isLoading.set(false);
      },
    });
  }

  updateSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  clearSearch(): void {
    this.searchTerm.set('');
  }

  initials(admin: UserResponse): string {
    const names = admin.userName.trim().split(/\s+/).filter(Boolean);
    return names.slice(0, 2).map((name) => name[0]?.toUpperCase()).join('');
  }

  startCreateAdmin(): void {
    if (!this.isSuperAdmin()) return;
    this.editingAdminId.set(null);
    this.isFormOpen.set(true);
    this.errorMessage.set('');
    this.adminForm.reset({
      userName: '',
      email: '',
      phoneNumber: '',
      password: '',
      confirmPassword: '',
    });
  }

  startEditAdmin(admin: UserResponse): void {
    if (!this.isSuperAdmin() && admin.id !== localStorage.getItem('barber_owner_id')) return;
    this.editingAdminId.set(admin.id);
    this.isFormOpen.set(true);
    this.errorMessage.set('');
    this.adminForm.reset({
      userName: admin.userName,
      email: admin.email,
      phoneNumber: admin.phoneNumber ?? '',
      password: '',
      confirmPassword: '',
    });
  }

  saveAdmin(): void {
    if (this.adminForm.invalid) {
      this.adminForm.markAllAsTouched();
      return;
    }

    const value = this.adminForm.getRawValue();
    const editingId = this.editingAdminId();
    if (!editingId && !this.isSuperAdmin()) return;

    if (value.password !== value.confirmPassword) {
      this.errorMessage.set('La contraseña y la confirmación no coinciden.');
      return;
    }

    this.isSavingAdmin.set(true);
    this.errorMessage.set('');

    if (editingId) {
      if (!this.isSuperAdmin() && editingId !== localStorage.getItem('barber_owner_id')) {
        this.isSavingAdmin.set(false);
        return;
      }
      const request: UpdateUserRequest = {
        userName: value.userName,
        email: value.email,
        phoneNumber: value.phoneNumber,
        password: value.password || null,
        confirmPassword: value.password ? value.confirmPassword || null : null,
      };
      this.adminsApi.update(editingId, request).subscribe({
        next: () => {
          this.isSavingAdmin.set(false);
          this.cancelAdminEdit();
          this.loadAdmins();
        },
        error: (error: HttpErrorResponse) => {
          this.isSavingAdmin.set(false);
          this.errorMessage.set(this.apiError(error));
        },
      });
      return;
    }

    if (!value.password) {
      this.isSavingAdmin.set(false);
      this.errorMessage.set('La contraseña es obligatoria al crear un administrador.');
      return;
    }
    const request: CreateAdminRequest = {
      userName: value.userName,
      email: value.email,
      phoneNumber: value.phoneNumber,
      password: value.password,
      confirmPassword: value.confirmPassword,
    };
    this.adminsApi.create(request).subscribe({
      next: () => {
        this.isSavingAdmin.set(false);
        this.cancelAdminEdit();
        this.loadAdmins();
      },
      error: (error: HttpErrorResponse) => {
        this.isSavingAdmin.set(false);
        this.errorMessage.set(this.apiError(error));
      },
    });
  }

  cancelAdminEdit(): void {
    this.editingAdminId.set(null);
    this.isFormOpen.set(false);
    this.adminForm.reset({
      userName: '',
      email: '',
      phoneNumber: '',
      password: '',
      confirmPassword: '',
    });
  }

  setAdminStatus(admin: UserResponse): void {
    if (!this.isSuperAdmin()) return;
    this.adminsApi.setStatus(admin.id, { isActive: !admin.isActive }).subscribe({
      next: () => this.loadAdmins(),
      error: (error: HttpErrorResponse) => this.errorMessage.set(this.apiError(error)),
    });
  }

  private apiError(error: HttpErrorResponse): string {
    const detail = error.error?.detail;
    return typeof detail === 'string' ? detail : 'No se pudo completar la solicitud.';
  }
}
