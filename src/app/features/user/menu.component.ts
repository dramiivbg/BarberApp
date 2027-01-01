import { Component, inject, input, output, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { UserResponse } from '../../core/models/api.model';
import { User } from '../../core/services/user';
import { Admin } from '../../core/services/admin';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-menu',
  imports: [ReactiveFormsModule],
  templateUrl: './menu.component.html',
  styleUrls: ['./menu.component.scss'],
})
export class MenuComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly userApi = inject(User);
  private readonly adminApi = inject(Admin);

  readonly user = input<UserResponse | null>(null);
  readonly nearbyCount = input(0);
  readonly adminMode = input(false);
  readonly isSuperAdmin = input(false);
  readonly closed = output<void>();
  readonly locationRequested = output<void>();
  readonly loggedOut = output<void>();
  readonly profileSaved = output<UserResponse>();
  readonly panelSelected = output<'shops' | 'normal-users' | 'users' | 'assignments'>();

  readonly isSaving = signal(false);
  readonly profileForm = this.formBuilder.nonNullable.group({
    userName: [this.user()?.userName ?? '', Validators.required],
    email: [this.user()?.email ?? '', [Validators.required, Validators.email]],
    phoneNumber: [this.user()?.phoneNumber ?? '', Validators.required],
    password: [''],
    confirmPassword: [''],
  });

  ngOnChanges(): void {
    const user = this.user();
    this.profileForm.reset({
      userName: user?.userName ?? '',
      email: user?.email ?? '',
      phoneNumber: user?.phoneNumber ?? '',
      password: '',
      confirmPassword: '',
    });
  }

  userInitials(): string {
    const name = this.user()?.userName?.trim();
    if (!name) return 'U';
    return name.split(/\s+/).filter(Boolean).slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('');
  }

  saveProfile(): void {
    const user = this.user();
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
        confirmButtonColor: '#151518',
      });
      return;
    }

    this.isSaving.set(true);
    const updateRequest = {
      userName: value.userName,
      email: value.email,
      phoneNumber: value.phoneNumber,
      password: value.password || null,
      confirmPassword: value.password ? value.confirmPassword : null,
    };
    const update$ = this.adminMode()
      ? this.adminApi.update(user.id, updateRequest)
      : this.userApi.update(user.id, updateRequest);
    update$.subscribe({
      next: (updatedUser) => {
        this.isSaving.set(false);
        this.profileSaved.emit(updatedUser);
        void Swal.fire({
          icon: 'success',
          title: 'Perfil actualizado',
          timer: 1800,
          showConfirmButton: false,
        });
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving.set(false);
        const detail = error.error?.detail;
        void Swal.fire({
          icon: 'error',
          title: 'No se pudo actualizar el perfil',
          text: typeof detail === 'string' ? detail : 'Revisa los datos e intenta nuevamente.',
          confirmButtonColor: '#151518',
        });
      },
    });
  }
}
