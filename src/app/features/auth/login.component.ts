import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Auth } from '../../core/services/auth';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  imports: [ReactiveFormsModule, RouterLink],
})
export class LoginComponent {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);

  readonly sessionType = signal<'user' | 'barbershop'>('user');
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly availableRoles = signal<string[]>([]);
  readonly successRole = signal('');

  readonly form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  readonly roleForm = this.formBuilder.nonNullable.group({
    role: ['', Validators.required],
  });

  selectSession(type: 'user' | 'barbershop'): void {
    this.sessionType.set(type);
    this.errorMessage.set('');
    this.availableRoles.set([]);
    this.successRole.set('');
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      void Swal.fire({ icon: 'warning', title: 'Completa el acceso', text: 'Ingresa tu correo y contraseña.', confirmButtonColor: '#111114' });
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.availableRoles.set([]);
    this.successRole.set('');
    const credentials = this.form.getRawValue();

    this.auth
      .login(credentials)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (response) => {
          localStorage.setItem('barber_access_token', response.accessToken);
          localStorage.setItem('barber_refresh_token', response.refreshToken);
          this.storeIdentityClaims(response.accessToken);
          this.resolveUserRole(response.accessToken);
        },
        error: (error: HttpErrorResponse) => {
          const message = this.apiError(error, 'Correo o contraseña incorrectos.');
          this.errorMessage.set(message);
          void Swal.fire({ icon: 'error', title: 'No se pudo iniciar sesión', text: message, confirmButtonColor: '#111114' });
        },
      });
  }

  completeRoleSelection(): void {
    if (this.roleForm.invalid) {
      this.roleForm.markAllAsTouched();
      return;
    }

    this.completeLogin(this.roleForm.getRawValue().role);
  }

  private resolveUserRole(accessToken: string): void {
    const roles = this.readRolesFromJwt(accessToken);

    if (this.sessionType() === 'barbershop') {
      const isSuperAdmin = roles.some(this.isSuperAdminRole);
      const isAdmin = roles.some(this.isAdminRole);
      if (!isSuperAdmin && !isAdmin) {
        this.errorMessage.set('Este acceso es exclusivo para cuentas con rol SuperAdmin o Administrador.');
        return;
      }
      this.completeLogin(isSuperAdmin ? 'SuperAdmin' : 'Admin');
      return;
    }

    if (roles.some(this.isSuperAdminRole)) {
      this.errorMessage.set(
        'Las cuentas SuperAdmin deben iniciar sesión desde la sección Barbería.',
      );
      return;
    }

    if (roles.length === 0) {
      this.errorMessage.set('El token no contiene roles asignados a esta cuenta.');
      return;
    }

    if (roles.length >= 2) {
      this.availableRoles.set(roles);
      this.roleForm.reset({ role: '' });
      return;
    }

    this.completeLogin(roles[0]);
  }

  private readRolesFromJwt(accessToken: string): string[] {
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

      return [...new Set(roles.map((role) => role.trim()).filter(Boolean))];
    } catch {
      this.errorMessage.set('No se pudo leer la información de roles del token.');
      return [];
    }
  }

  private isSuperAdminRole(role: string): boolean {
    return role.replace(/[^a-z]/gi, '').toLowerCase() === 'superadmin';
  }

  private isAdminRole(role: string): boolean {
    const normalized = role.replace(/[^a-z]/gi, '').toLowerCase();
    return normalized === 'admin' || normalized === 'administrator' || normalized === 'administrador';
  }

  private storeIdentityClaims(accessToken: string): void {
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
      const ownerId =
        claims['sub'] ??
        claims['nameid'] ??
        claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'];
      if (typeof ownerId === 'string') localStorage.setItem('barber_owner_id', ownerId);
    } catch {
      localStorage.removeItem('barber_owner_id');
    }
  }

  private completeLogin(role: string): void {
    localStorage.setItem('barber_selected_role', role);
    sessionStorage.setItem('barber_session_type', this.sessionType());
    this.successRole.set(role);
    if (this.isSuperAdminRole(role) || this.isAdminRole(role)) {
      void this.router.navigate(['/admin']);
    } else {
      void this.router.navigate(['/explore']);
    }
  }

  private apiError(error: HttpErrorResponse, fallback = 'No se pudo completar la solicitud.') {
    const detail = error.error?.detail;
    return typeof detail === 'string' ? detail : fallback;
  }
}
