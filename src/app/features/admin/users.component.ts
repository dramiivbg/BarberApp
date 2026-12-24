import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import Swal from 'sweetalert2';
import { UserResponse } from '../../core/models/api.model';
import { User } from '../../core/services/user';

@Component({
  selector: 'app-users',
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent implements OnInit {
  private readonly userApi = inject(User);

  readonly users = signal<UserResponse[]>([]);
  readonly searchTerm = signal('');
  readonly isLoading = signal(true);
  readonly errorMessage = signal('');

  readonly filteredUsers = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) return this.users();
    return this.users().filter((user) =>
      [user.userName, user.email, user.phoneNumber ?? '', user.roles.join(' ')]
        .join(' ')
        .toLowerCase()
        .includes(term),
    );
  });

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.userApi.getAll(undefined, 1, 100).subscribe({
      next: (page) => {
        this.users.set(page.items.filter((user) =>
          !user.roles.some((role) => {
            const normalized = role.replace(/[^a-z]/gi, '').toLowerCase();
            return normalized === 'superadmin' || normalized === 'admin' ||
              normalized === 'administrator' || normalized === 'administrador';
          }),
        ));
        this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading.set(false);
        const detail = error.error?.detail;
        this.errorMessage.set(typeof detail === 'string' ? detail : 'No se pudieron cargar los usuarios.');
      },
    });
  }

  updateSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  clearSearch(): void {
    this.searchTerm.set('');
  }

  setUserStatus(user: UserResponse): void {
    this.userApi.setStatus(user.id, { isActive: !user.isActive }).subscribe({
      next: () => {
        this.loadUsers();
        void Swal.fire({
          icon: 'success',
          title: user.isActive ? 'Usuario desactivado' : 'Usuario activado',
          timer: 1800,
          showConfirmButton: false,
        });
      },
      error: (error: HttpErrorResponse) => {
        const detail = error.error?.detail;
        const message = typeof detail === 'string' ? detail : 'No se pudo cambiar el estado.';
        void Swal.fire({ icon: 'error', title: 'No se pudo actualizar', text: message, confirmButtonColor: '#111114' });
      },
    });
  }

  initials(user: UserResponse): string {
    return user.userName.trim().split(/\s+/).filter(Boolean).slice(0, 2)
      .map((name) => name[0]?.toUpperCase()).join('');
  }
}
