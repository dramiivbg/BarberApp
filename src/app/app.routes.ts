import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';

const adminRouteGuard: CanActivateFn = () => {
  const role = (localStorage.getItem('barber_selected_role') ?? '')
    .replace(/[^a-z]/gi, '')
    .toLowerCase();

  if (role === 'superadmin' || role === 'admin' || role === 'administrator' || role === 'administrador') {
    return true;
  }

  return inject(Router).createUrlTree(['/login']);
};

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/auth/login.component').then((component) => component.LoginComponent),
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login.component').then((component) => component.LoginComponent),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register.component').then((component) => component.RegisterComponent),
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./features/auth/reset-password.component').then(
        (component) => component.ResetPasswordComponent,
      ),
  },
  {
    path: 'explore',
    loadComponent: () =>
      import('./features/user/barber-explorer.component').then(
        (component) => component.BarberExplorerComponent,
      ),
  },
  {
    path: 'explore/barbershops/:shopId',
    loadComponent: () =>
      import('./features/user/barber-explorer.component').then(
        (component) => component.BarberExplorerComponent,
      ),
  },
  {
    path: 'explore/branches/:branchId',
    loadComponent: () =>
      import('./features/user/barber-explorer.component').then(
        (component) => component.BarberExplorerComponent,
      ),
  },
  {
    path: 'admin',
    canActivate: [adminRouteGuard],
    loadComponent: () =>
      import('./features/admin/dashboard.component').then(
        (component) => component.DashboardComponent,
      ),
  },
  { path: '**', redirectTo: '' },
];
