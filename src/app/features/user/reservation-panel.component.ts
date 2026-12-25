import { Component, inject, input, output, signal, OnChanges, SimpleChanges } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BarberResponse, BranchResponse, CutResponse, ReservationResponse, WorksHourResponse } from '../../core/models/api.model';
import { Barber } from '../../core/services/barber';
import { Reservation } from '../../core/services/reservation';
import { WorksHour } from '../../core/services/works-hour';
import { forkJoin } from 'rxjs';
import Swal from 'sweetalert2';

interface AvailableDate { key: string; day: string; dayNumber: string; month: string; enabled: boolean }
interface AvailableSlot { value: string; label: string }

@Component({
  selector: 'app-reservation-panel',
  imports: [ReactiveFormsModule],
  template: `
    @if (cut()) {
      <div class="backdrop" role="presentation" (click)="closed.emit()">
        <section class="dialog" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="heading">
            <div><p>{{ reservation() ? 'Editar reserva' : 'Reservar corte' }}</p><h2>{{ cut()!.name }}</h2></div>
            <button type="button" class="close" (click)="closed.emit()" aria-label="Cerrar">×</button>
          </div>
          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <fieldset><legend>Fecha disponible</legend><div class="dates">
              @for (date of dates(); track date.key) {
                <button type="button" class="date" [disabled]="!date.enabled" [class.selected]="form.getRawValue().date === date.key" (click)="selectDate(date.key)">
                  <span>{{ date.day }}</span><strong>{{ date.dayNumber }}</strong><small>{{ date.month }}</small>
                </button>
              }
            </div></fieldset>
            @if (form.getRawValue().date) {
              <fieldset><legend>Hora disponible</legend>
                @if (slots().length === 0) {
                  <p class="empty">No quedan horarios disponibles para esta fecha.</p>
                } @else {
                  <div class="times">
                    @for (slot of slots(); track slot.value) {
                      <button type="button" class="time" [class.selected]="form.getRawValue().time === slot.value" (click)="selectTime(slot.value)">{{ slot.label }}</button>
                    }
                  </div>
                }
              </fieldset>
            }
            @if (form.getRawValue().time) {
              <label><span>Barbero</span><select formControlName="barberId">
                <option value="">Selecciona un barbero</option>
                @for (barber of availableBarbers(); track barber.id) { <option [value]="barber.id">{{ barber.userName }}</option> }
              </select></label>
            }
            <button type="submit" class="confirm" [disabled]="loading()">{{ reservation() ? 'Guardar cambios' : 'Confirmar reserva' }}</button>
          </form>
        </section>
      </div>
    }
  `,
  styles: `
    :host { display: contents; }
    .backdrop { position: fixed; z-index: 1000; inset: 0; display: grid; place-items: center; padding: 20px; background: rgba(21,21,24,.72); box-sizing: border-box; }
    .dialog { width: min(440px, 100%); max-height: calc(100dvh - 40px); overflow-y: auto; overscroll-behavior: contain; border-radius: 4px; padding: 24px; background: #fbfaf6; box-sizing: border-box; }
    .heading { position: sticky; top: -24px; z-index: 3; display: flex; justify-content: space-between; align-items: flex-start; margin: -24px -24px 20px; padding: 20px 24px 16px; border-bottom: 1px solid #e2ded2; background: #fbfaf6; }
    .heading p { margin: 0 0 8px; color: #ef4b3f; font-size: 13px; font-weight: 900; }
    .heading h2 { margin: 0; font-family: Georgia, serif; font-size: 36px; }
    .close { width: 38px; height: 38px; border: 1px solid #d2cec2; border-radius: 50%; background: transparent; font-size: 24px; cursor: pointer; }
    form { display: grid; gap: 16px; }
    fieldset { min-width: 0; margin: 0; border: 0; padding: 0; }
    legend, label { font-size: 13px; font-weight: 900; }
    label { display: grid; gap: 8px; }
    .dates { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; }
    .date { min-height: 78px; display: grid; place-items: center; border: 1px solid #d2cec2; border-radius: 3px; background: #fff; cursor: pointer; }
    .date span, .date small { font-size: 10px; text-transform: capitalize; }
    .date strong { font-family: Georgia, serif; font-size: 24px; }
    .date.selected, .time.selected { border-color: #151518; background: #151518; color: #fff; }
    .date:disabled { opacity: .38; cursor: not-allowed; }
    .times { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; }
    .time { min-height: 42px; border: 1px solid #d2cec2; border-radius: 3px; background: #fff; font-weight: 800; cursor: pointer; }
    select { width: 100%; height: 52px; border: 1px solid #c9c4b7; border-radius: 3px; padding: 0 12px; background: #fff; }
    .confirm { position: sticky; bottom: 0; min-height: 44px; border: 0; border-radius: 3px; color: #fff; background: #151518; font-weight: 900; cursor: pointer; }
    .empty { color: #77736a; }
    @media (max-width: 600px) {
      .backdrop { align-items: end; padding: 0; height: 100dvh; overflow: hidden; }
      .dialog { width: 100%; height: auto; max-height: calc(100dvh - 8px); margin: 0; border-radius: 14px 14px 0 0; padding: 0 16px calc(16px + env(safe-area-inset-bottom)); overflow-y: auto; -webkit-overflow-scrolling: touch; }
      .heading { top: 0; margin: 0 -16px 16px; padding: 16px; border-radius: 14px 14px 0 0; }
      .heading h2 { font-size: 28px; }
      .dates { display: flex; width: 100%; overflow-x: auto; overflow-y: hidden; padding: 2px 2px 8px; scroll-snap-type: x mandatory; scrollbar-width: thin; }
      .date { min-width: 58px; width: 58px; flex: 0 0 58px; min-height: 72px; scroll-snap-align: start; }
      .times { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      form { gap: 14px; }
      .confirm { width: 100%; min-height: 52px; bottom: 0; border-radius: 6px; }
    }
  `,
})
export class ReservationPanelComponent implements OnChanges {
  private readonly barbers = inject(Barber);
  private readonly worksHours = inject(WorksHour);
  private readonly reservations = inject(Reservation);
  private readonly formBuilder = inject(FormBuilder);

  readonly branch = input<BranchResponse | null>(null);
  readonly cut = input<CutResponse | null>(null);
  readonly reservation = input<ReservationResponse | null>(null);
  readonly closed = output<void>();
  readonly saved = output<void>();
  readonly dates = signal<AvailableDate[]>([]);
  readonly slots = signal<AvailableSlot[]>([]);
  readonly availableBarbers = signal<BarberResponse[]>([]);
  readonly loading = signal(false);
  readonly form = this.formBuilder.nonNullable.group({
    barberId: ['', Validators.required],
    date: ['', Validators.required],
    time: ['', Validators.required],
  });
  private branchBarbers: BarberResponse[] = [];
  private branchHours: WorksHourResponse[] = [];
  private branchReservations: ReservationResponse[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['cut'] || changes['branch'] || changes['reservation']) this.load();
  }

  private load(): void {
    const branch = this.branch();
    if (!branch || !this.cut()) return;
    this.loading.set(true);
    forkJoin({
      barbers: this.barbers.getAll(branch.id, undefined, 1, 100),
      hours: this.worksHours.getAll(branch.id, 1, 100),
      reservations: this.reservations.getAll(branch.id, undefined, 1, 100),
    }).subscribe({
      next: ({ barbers, hours, reservations }) => {
        this.branchBarbers = barbers.items;
        this.branchHours = hours.items;
        this.branchReservations = reservations.items;
        this.buildDates();
        const existing = this.reservation();
        if (existing) {
          const date = this.parseReservationInstant(existing.reservationDate);
          const dateKey = this.dateKey(date);
          const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
          this.form.reset({ barberId: String(existing.barberId), date: dateKey, time });
          this.slots.set(this.buildSlots(dateKey));
          this.availableBarbers.set(this.freeBarbers(dateKey, time));
        } else {
          this.form.reset({ barberId: '', date: '', time: '' });
        }
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => this.fail(error),
    });
  }

  selectDate(dateKey: string): void {
    this.form.patchValue({ date: dateKey, time: '', barberId: '' });
    this.slots.set(this.buildSlots(dateKey));
    this.availableBarbers.set([]);
  }

  selectTime(time: string): void {
    const dateKey = this.form.getRawValue().date;
    this.form.patchValue({ time, barberId: '' });
    this.availableBarbers.set(this.freeBarbers(dateKey, time));
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const branch = this.branch();
    const cut = this.cut();
    if (!branch || !cut) return;
    const value = this.form.getRawValue();
    const reservationDate = `${value.date}T${value.time}:00`;
    const request = { barberId: Number(value.barberId), cutId: cut.id, branchId: branch.id, reservationDate };
    this.loading.set(true);
    const existing = this.reservation();
    const result = existing
      ? this.reservations.update(existing.id, request)
      : this.reservations.create(request);
    result.subscribe({
      next: () => {
        this.loading.set(false);
        void Swal.fire({ icon: 'success', title: existing ? 'Reserva actualizada' : 'Reserva creada', timer: 2200, showConfirmButton: false });
        this.saved.emit();
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.fail(error);
      },
    });
  }

  private buildDates(): void {
    const dates: AvailableDate[] = [];
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    for (let index = 0; index < 21; index++) {
      const date = new Date(today); date.setDate(today.getDate() + index);
      const key = this.dateKey(date);
      dates.push({ key, day: new Intl.DateTimeFormat('es', { weekday: 'short' }).format(date).replace('.', ''), dayNumber: String(date.getDate()), month: new Intl.DateTimeFormat('es', { month: 'short' }).format(date).replace('.', ''), enabled: this.buildSlots(key).length > 0 });
    }
    this.dates.set(dates);
  }

  private buildSlots(dateKey: string): AvailableSlot[] {
    const [year, month, day] = dateKey.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const hours = this.branchHours.filter((item) => this.normalizeDay(item.dayOfWeek) === names[date.getDay()]);
    const slots: AvailableSlot[] = [];
    for (const hour of hours) {
      const start = this.minutes(hour.startTime); const end = this.minutes(hour.endTime);
      const breakStart = hour.breakStartTime ? this.minutes(hour.breakStartTime) : null;
      const breakEnd = hour.breakEndTime ? this.minutes(hour.breakEndTime) : null;
      if (start === null || end === null) continue;
      for (let minute = start; minute < end; minute += 30) {
        if (breakStart !== null && breakEnd !== null && minute >= breakStart && minute < breakEnd) continue;
        const time = this.time(minute);
        const slotDate = new Date(`${dateKey}T${time}:00-05:00`);
        if (slotDate.getTime() <= Date.now() || this.freeBarbers(dateKey, time).length === 0) continue;
        if (!slots.some((item) => item.value === time)) slots.push({ value: time, label: time });
      }
    }
    return slots;
  }

  private freeBarbers(dateKey: string, time: string): BarberResponse[] {
    const target = new Date(`${dateKey}T${time}:00-05:00`).getTime();
    const existing = this.reservation();
    const occupied = new Set(
      this.branchReservations
        .filter((item) => !item.isCancelled && item.id !== existing?.id)
        .filter((item) => this.parseReservationInstant(item.reservationDate).getTime() === target)
        .map((item) => item.barberId),
    );
    return this.branchBarbers.filter((barber) => !occupied.has(barber.id));
  }

  private parseReservationInstant(value: string): Date {
    const normalized = value.trim().replace(' ', 'T').replace(/(\.\d{3})\d*$/, '$1');
    const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized);
    return new Date(hasZone ? normalized : `${normalized}-05:00`);
  }

  private minutes(value: string): number | null {
    const match = /^([01]?\d|2[0-3]):([0-5]\d)/.exec(value);
    return match ? Number(match[1]) * 60 + Number(match[2]) : null;
  }
  private time(minutes: number): string { return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`; }
  private dateKey(date: Date): string { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
  private normalizeDay(value: string): string {
    const normalized = value
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    const aliases: Record<string, string> = {
      monday: 'Monday', lunes: 'Monday', mon: 'Monday', '1': 'Monday',
      tuesday: 'Tuesday', martes: 'Tuesday', tue: 'Tuesday', '2': 'Tuesday',
      wednesday: 'Wednesday', miercoles: 'Wednesday', wed: 'Wednesday', '3': 'Wednesday',
      thursday: 'Thursday', jueves: 'Thursday', thu: 'Thursday', '4': 'Thursday',
      friday: 'Friday', viernes: 'Friday', fri: 'Friday', '5': 'Friday',
      saturday: 'Saturday', sabado: 'Saturday', sat: 'Saturday', '6': 'Saturday',
      sunday: 'Sunday', domingo: 'Sunday', sun: 'Sunday', '0': 'Sunday',
    };
    return aliases[normalized] ?? '';
  }
  private fail(error: HttpErrorResponse): void {
    void Swal.fire({ icon: 'error', title: 'No se pudo completar', text: error.error?.detail ?? 'No se pudo completar la solicitud.', confirmButtonColor: '#151518' });
  }
}
