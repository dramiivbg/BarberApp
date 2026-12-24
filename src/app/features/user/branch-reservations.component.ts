import { Component, inject, input, OnChanges, output, signal, SimpleChanges } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { BarberResponse, ReservationResponse } from '../../core/models/api.model';
import { Reservation } from '../../core/services/reservation';
import { Barber } from '../../core/services/barber';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-branch-reservations',
  template: `
    <section class="my-branch-reservations" aria-labelledby="my-reservations-title">
      @if (items().length === 0) {
        <p class="empty">No tienes reservas en esta sucursal.</p>
      } @else {
        <div class="list">
          @for (reservation of items(); track reservation.id) {
            <article>
              <div>
                <span class="status">{{ status(reservation) }}</span>
                <h3>{{ reservation.cutName }}</h3>
                <strong>{{ dateLabel(reservation.reservationDate) }}</strong>
                <small class="barber">Barbero: {{ barberName(reservation.barberId) }}</small>
              </div>
              <div class="actions">
                @if (!reservation.isCancelled && !reservation.isCompleted) {
                  @if (!reservation.isConfirmed) {
                    <button type="button" class="edit" (click)="edit.emit(reservation)">Editar</button>
                  }
                  <button type="button" class="cancel" (click)="cancelReservation(reservation)">Cancelar</button>
                } @else {
                  <span class="locked">No editable</span>
                }
              </div>
            </article>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .my-branch-reservations { margin: 0 0 28px; border: 1px solid #d2cec2; border-radius: 3px; padding: 20px; background: #fbfaf6; }
    .heading { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
    .heading p { margin: 0 0 4px; color: #ef4b3f; font-size: 12px; font-weight: 900; }
    .heading h2 { margin: 0; font-family: Georgia, serif; font-size: 28px; }
    .heading > span { width: 34px; height: 34px; display: grid; place-items: center; border: 1px solid #d2cec2; border-radius: 50%; font-weight: 900; }
    .list { max-height: 420px; overflow-y: auto; display: grid; gap: 8px; }
    article { display: flex; align-items: center; justify-content: space-between; gap: 14px; border-top: 1px solid #e2ded2; padding: 14px 0 4px; }
    h3 { margin: 6px 0 4px; font-family: Georgia, serif; font-size: 20px; }
    strong, .empty, .locked { color: #77736a; font-size: 13px; }
    .barber { display: block; margin-top: 6px; color: #151518; font-size: 12px; font-weight: 900; }
    .status { display: inline-flex; border: 1px solid #d2cec2; border-radius: 999px; padding: 4px 8px; color: #77736a; font-size: 11px; font-weight: 900; }
    .actions { display: flex; gap: 8px; align-items: center; }
    button { min-height: 40px; border: 0; border-radius: 3px; padding: 0 14px; font-weight: 900; cursor: pointer; }
    button.edit { color: #fff; background: #151518; }
    button.cancel { border: 1px solid #efbbb5; color: #b42318; background: #fffafa; }
  `,
})
export class BranchReservationsComponent implements OnChanges {
  private readonly reservationApi = inject(Reservation);
  private readonly barberApi = inject(Barber);
  readonly branchId = input<number | null>(null);
  readonly refresh = input(0);
  readonly edit = output<ReservationResponse>();
  readonly items = signal<ReservationResponse[]>([]);
  readonly barbers = signal<BarberResponse[]>([]);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['branchId'] || changes['refresh']) this.load();
  }

  private load(): void {
    const branchId = this.branchId();
    const userId = localStorage.getItem('barber_owner_id');
    if (branchId === null || !userId) {
      this.items.set([]);
      return;
    }
    this.barberApi.getAll(branchId, undefined, 1, 100).subscribe({
      next: (page) => this.barbers.set(page.items),
    });
    this.reservationApi.getAll(branchId, userId, 1, 100).subscribe({
      next: (page) => this.items.set(page.items),
      error: (error: HttpErrorResponse) => {
        this.items.set([]);
        void Swal.fire({ icon: 'error', title: 'No se pudieron cargar tus reservas', text: error.error?.detail ?? 'No se pudo completar la solicitud.', confirmButtonColor: '#151518' });
      },
    });
  }

  async cancelReservation(reservation: ReservationResponse): Promise<void> {
    if (reservation.isCancelled || reservation.isCompleted) return;
    const result = await Swal.fire({
      icon: 'warning',
      title: '¿Cancelar reserva?',
      text: 'La cita quedará cancelada y el horario volverá a estar disponible.',
      showCancelButton: true,
      confirmButtonText: 'Sí, cancelar',
      cancelButtonText: 'No',
      confirmButtonColor: '#b42318',
      cancelButtonColor: '#68665f',
      reverseButtons: true,
    });
    if (!result.isConfirmed) return;

    this.reservationApi.cancel(reservation.id).subscribe({
      next: () => {
        this.load();
        void Swal.fire({
          icon: 'success',
          title: 'Reserva cancelada',
          timer: 1800,
          showConfirmButton: false,
        });
      },
      error: (error: HttpErrorResponse) => {
        const detail = error.error?.detail;
        void Swal.fire({
          icon: 'error',
          title: 'No se pudo cancelar',
          text: typeof detail === 'string' ? detail : 'No se pudo completar la solicitud.',
          confirmButtonColor: '#151518',
        });
      },
    });
  }

  status(reservation: ReservationResponse): string {
    if (reservation.isCancelled) return 'Cancelada';
    if (reservation.isCompleted) return 'Completada';
    if (reservation.isConfirmed) return 'Confirmada';
    return 'Pendiente';
  }

  dateLabel(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? value
      : new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }

  barberName(barberId: number): string {
    return this.barbers().find((barber) => barber.id === barberId)?.userName ?? 'No asignado';
  }
}
