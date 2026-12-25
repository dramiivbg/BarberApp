import { Component, effect, inject, input, signal, ViewChild, ElementRef } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { of, switchMap } from 'rxjs';
import Swal from 'sweetalert2';
import { Barber } from '../../core/services/barber';
import { Cut } from '../../core/services/cut';
import { WorksHour } from '../../core/services/works-hour';
import { Reservation } from '../../core/services/reservation';
import { User } from '../../core/services/user';
import {
  BarberResponse,
  CutResponse,
  UserResponse,
  WorksHourResponse,
  ReservationResponse,
} from '../../core/models/api.model';

@Component({
  selector: 'app-branch-management',
  templateUrl: './branch-management.component.html',
  styleUrl: './branch-management.component.scss',
  standalone: true,
  imports: [ReactiveFormsModule],
})
export class BranchManagementComponent {
  readonly branchId = input<number | null>(null);
  @ViewChild('cutImageInput') cutImageInput?: ElementRef<HTMLInputElement>;

  private readonly barberApi = inject(Barber);
  private readonly cutApi = inject(Cut);
  private readonly worksHourApi = inject(WorksHour);
  private readonly reservationApi = inject(Reservation);
  private readonly userApi = inject(User);
  private readonly formBuilder = inject(FormBuilder);

  readonly activeTab = signal<'barbers' | 'cuts' | 'hours' | 'reservations'>('barbers');
  readonly isSuperAdmin = signal(false);
  readonly barbers = signal<BarberResponse[]>([]);
  readonly cuts = signal<CutResponse[]>([]);
  readonly hours = signal<WorksHourResponse[]>([]);
  readonly reservations = signal<ReservationResponse[]>([]);
  readonly users = signal<UserResponse[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly isBarberModalOpen = signal(false);
  readonly isCreatingBarber = signal(false);
  readonly editingCutId = signal<number | null>(null);
  readonly editingHoursId = signal<number | null>(null);
  readonly cutImageFile = signal<File | null>(null);
  readonly cutImagePreview = signal<string | null>(null);

  readonly barberForm = this.formBuilder.nonNullable.group({
    userId: ['', Validators.required],
  });
  readonly newBarberForm = this.formBuilder.nonNullable.group({
    userName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', Validators.required],
  });
  readonly cutForm = this.formBuilder.nonNullable.group({
    name: ['', Validators.required],
    description: ['', Validators.required],
    price: [0, [Validators.required, Validators.min(1)]],
  });
  readonly hoursForm = this.formBuilder.nonNullable.group({
    dayOfWeek: ['', Validators.required],
    startTime: ['', Validators.required],
    endTime: ['', Validators.required],
    breakStartTime: [''],
    breakEndTime: [''],
  });
  readonly cutEditForm = this.formBuilder.nonNullable.group({
    name: ['', Validators.required],
    description: ['', Validators.required],
    price: [0, [Validators.required, Validators.min(1)]],
  });
  readonly hoursEditForm = this.formBuilder.nonNullable.group({
    dayOfWeek: ['', Validators.required],
    startTime: ['', Validators.required],
    endTime: ['', Validators.required],
    breakStartTime: [''],
    breakEndTime: [''],
  });

  readonly days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  readonly dayLabels: Record<string, string> = {
    Monday: 'Lunes',
    Tuesday: 'Martes',
    Wednesday: 'Miércoles',
    Thursday: 'Jueves',
    Friday: 'Viernes',
    Saturday: 'Sábado',
    Sunday: 'Domingo',
  };

  constructor() {
    const role = (localStorage.getItem('barber_selected_role') ?? '')
      .replace(/[^a-z]/gi, '')
      .toLowerCase();
    this.isSuperAdmin.set(role === 'superadmin');
    if (!this.isSuperAdmin()) this.activeTab.set('cuts');
    effect(() => {
      const branchId = this.branchId();
      if (branchId !== null) this.loadBranchData(branchId);
      else this.clearData();
    });
  }

  selectTab(tab: 'barbers' | 'cuts' | 'hours' | 'reservations'): void {
    this.activeTab.set(tab);
  }

  openCreateBarberModal(): void {
    this.newBarberForm.reset({
      userName: '',
      email: '',
      phoneNumber: '',
      password: '',
      confirmPassword: '',
    });
    this.errorMessage.set('');
    this.isBarberModalOpen.set(true);
  }

  closeCreateBarberModal(): void {
    if (this.isCreatingBarber()) return;
    this.isBarberModalOpen.set(false);
  }

  createBarberFromUser(): void {
    const branchId = this.branchId();
    if (branchId === null) return;
    if (this.newBarberForm.invalid) {
      this.newBarberForm.markAllAsTouched();
      return;
    }

    const value = this.newBarberForm.getRawValue();
    if (value.password !== value.confirmPassword) {
      this.errorMessage.set('La contraseña y la confirmación no coinciden.');
      return;
    }

    this.isCreatingBarber.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.userApi
      .create({
        userName: value.userName,
        email: value.email,
        phoneNumber: value.phoneNumber,
        password: value.password,
        confirmPassword: value.confirmPassword,
      })
      .pipe(
        switchMap((user) => this.barberApi.create({ userId: user.id, branchId })),
      )
      .subscribe({
        next: () => {
          this.isCreatingBarber.set(false);
          this.isBarberModalOpen.set(false);
          this.finishAction('Usuario y barbero creados correctamente.');
          this.loadBranchData(branchId);
        },
        error: (error: HttpErrorResponse) => {
          this.isCreatingBarber.set(false);
          this.failAction(error);
        },
      });
  }

  createBarber(): void {
    const branchId = this.branchId();
    if (branchId === null || this.barberForm.invalid) {
      this.barberForm.markAllAsTouched();
      return;
    }
    this.startAction();
    this.barberApi.create({ userId: this.barberForm.getRawValue().userId, branchId }).subscribe({
      next: () => {
        this.finishAction('Barbero agregado correctamente.');
        this.barberForm.reset({ userId: '' });
        this.loadBarbers(branchId);
      },
      error: (error: HttpErrorResponse) => this.failAction(error),
    });
  }

  createCut(): void {
    const branchId = this.branchId();
    if (branchId === null || this.cutForm.invalid) {
      this.cutForm.markAllAsTouched();
      return;
    }
    const value = this.cutForm.getRawValue();
    this.startAction();
    this.cutApi.create({
      name: value.name,
      description: value.description,
      price: value.price,
      branchId,
      imageUrl: null,
    }).pipe(
      switchMap((cut) => {
        const file = this.cutImageFile();
        return file ? this.cutApi.uploadImage(cut.id, file) : of(undefined);
      }),
    ).subscribe({
      next: () => {
        this.finishAction('Corte creado correctamente.');
        this.cutForm.reset({ name: '', description: '', price: 0 });
        this.cutImageFile.set(null);
        this.cutImagePreview.set(null);
        if (this.cutImageInput) this.cutImageInput.nativeElement.value = '';
        this.loadCuts(branchId);
      },
      error: (error: HttpErrorResponse) => this.failAction(error),
    });
  }

  selectCutImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (!file) {
      this.cutImageFile.set(null);
      this.cutImagePreview.set(null);
      return;
    }
    const allowedTypes = new Set(['image/png', 'image/svg+xml', 'image/webp']);
    const allowedExtensions = /\.(png|svg|webp)$/i;
    const hasAllowedFormat = file.type
      ? allowedTypes.has(file.type.toLowerCase())
      : allowedExtensions.test(file.name);
    if (!hasAllowedFormat) {
      input.value = '';
      this.cutImageFile.set(null);
      this.cutImagePreview.set(null);
      void Swal.fire({ icon: 'error', title: 'Archivo no permitido', text: 'Solo se aceptan imágenes PNG, SVG o WebP.' });
      return;
    }
    this.cutImageFile.set(file);
    const reader = new FileReader();
    reader.onload = () => this.cutImagePreview.set(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(file);
  }

  createHours(): void {
    const branchId = this.branchId();
    if (branchId === null || this.hoursForm.invalid) {
      this.hoursForm.markAllAsTouched();
      return;
    }
    const value = this.hoursForm.getRawValue();
    this.startAction();
    this.worksHourApi.create({
      branchId,
      dayOfWeek: value.dayOfWeek,
      startTime: value.startTime,
      endTime: value.endTime,
      breakStartTime: value.breakStartTime || null,
      breakEndTime: value.breakEndTime || null,
    }).subscribe({
      next: () => {
        this.finishAction('Horario creado correctamente.');
        this.hoursForm.reset({
          dayOfWeek: '',
          startTime: '',
          endTime: '',
          breakStartTime: '',
          breakEndTime: '',
        });
        this.loadHours(branchId);
        this.loadReservations(branchId);
      },
      error: (error: HttpErrorResponse) => this.failAction(error),
    });
  }

  startEditCut(cut: CutResponse): void {
    this.editingHoursId.set(null);
    this.editingCutId.set(cut.id);
    this.cutEditForm.reset({
      name: cut.name,
      description: cut.description,
      price: cut.price,
    });
  }

  cancelEditCut(): void {
    this.editingCutId.set(null);
  }

  getCutImageUrl(imageUrl: string | null): string | null {
    return this.cutApi.getImageUrl(imageUrl);
  }

  updateCut(cut: CutResponse): void {
    if (this.cutEditForm.invalid) {
      this.cutEditForm.markAllAsTouched();
      return;
    }
    const value = this.cutEditForm.getRawValue();
    this.startAction();
    this.cutApi.update(cut.id, {
      name: value.name,
      description: value.description,
      price: value.price,
      branchId: cut.branchId,
      imageUrl: cut.imageUrl,
    }).subscribe({
      next: () => {
        this.cancelEditCut();
        this.finishAction('Corte actualizado correctamente.');
        this.loadCuts(cut.branchId);
      },
      error: (error: HttpErrorResponse) => this.failAction(error),
    });
  }

  startEditHours(item: WorksHourResponse): void {
    this.editingCutId.set(null);
    this.editingHoursId.set(item.id);
    const dayOfWeek = this.normalizeDayOfWeek(item.dayOfWeek);
    this.hoursEditForm.reset({
      dayOfWeek,
      startTime: item.startTime,
      endTime: item.endTime,
      breakStartTime: item.breakStartTime ?? '',
      breakEndTime: item.breakEndTime ?? '',
    });
  }

  cancelEditHours(): void {
    this.editingHoursId.set(null);
  }

  updateHours(item: WorksHourResponse): void {
    if (this.hoursEditForm.invalid) {
      this.hoursEditForm.markAllAsTouched();
      return;
    }
    const value = this.hoursEditForm.getRawValue();
    this.startAction();
    this.worksHourApi.update(item.id, {
      branchId: item.branchId,
      dayOfWeek: value.dayOfWeek,
      startTime: value.startTime,
      endTime: value.endTime,
      breakStartTime: value.breakStartTime || null,
      breakEndTime: value.breakEndTime || null,
    }).subscribe({
      next: () => {
        this.cancelEditHours();
        this.finishAction('Horario actualizado correctamente.');
        this.loadHours(item.branchId);
      },
      error: (error: HttpErrorResponse) => this.failAction(error),
    });
  }

  async deleteBarber(barber: BarberResponse): Promise<void> {
    if (!(await this.confirmDelete(`¿Eliminar a ${barber.userName}?`, 'Este barbero será retirado de la sucursal.'))) return;
    this.startAction();
    this.barberApi.delete(barber.id).subscribe({
      next: () => {
        this.finishAction('Barbero retirado de la sucursal.');
        this.loadBarbers(barber.branchId);
        void Swal.fire({ icon: 'success', title: 'Barbero eliminado', timer: 1800, showConfirmButton: false });
      },
      error: (error: HttpErrorResponse) => this.failAction(error),
    });
  }

  async deleteCut(cut: CutResponse): Promise<void> {
    if (!(await this.confirmDelete(`¿Eliminar el corte "${cut.name}"?`, 'Esta acción no se puede deshacer.'))) return;
    this.startAction();
    this.cutApi.delete(cut.id).subscribe({
      next: () => {
        this.finishAction('Corte eliminado correctamente.');
        this.loadCuts(cut.branchId);
        void Swal.fire({ icon: 'success', title: 'Corte eliminado', timer: 1800, showConfirmButton: false });
      },
      error: (error: HttpErrorResponse) => this.failAction(error),
    });
  }

  async deleteHours(hours: WorksHourResponse): Promise<void> {
    const day = this.dayLabels[this.normalizeDayOfWeek(hours.dayOfWeek)] ?? hours.dayOfWeek;
    if (!(await this.confirmDelete(`¿Eliminar el horario del ${day}?`, 'El horario se eliminará de esta sucursal.'))) return;
    this.startAction();
    this.worksHourApi.delete(hours.id).subscribe({
      next: () => {
        this.finishAction('Horario eliminado correctamente.');
        this.loadHours(hours.branchId);
        void Swal.fire({ icon: 'success', title: 'Horario eliminado', timer: 1800, showConfirmButton: false });
      },
      error: (error: HttpErrorResponse) => this.failAction(error),
    });
  }

  confirmReservation(reservation: ReservationResponse): void {
    this.reservationApi.confirm(reservation.id).subscribe({
      next: () => {
        this.finishAction('Reserva confirmada correctamente.');
        this.loadReservations(reservation.branchId);
      },
      error: (error: HttpErrorResponse) => this.failAction(error),
    });
  }

  reservationStatus(reservation: ReservationResponse): string {
    if (reservation.isCancelled) return 'Cancelada';
    if (reservation.isCompleted) return 'Completada';
    if (reservation.isConfirmed) return 'Confirmada';
    return 'Pendiente';
  }

  reservationDateLabel(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  }

  barberName(barberId: number): string {
    return this.barbers().find((barber) => barber.id === barberId)?.userName ?? 'No asignado';
  }

  private loadBranchData(branchId: number): void {
    this.errorMessage.set('');
    this.successMessage.set('');
    this.isLoading.set(true);
    this.loadBarbers(branchId);
    this.loadCuts(branchId);
    this.loadHours(branchId);
    this.loadReservations(branchId);
    this.userApi.getAll(undefined, 1, 100).subscribe({
      next: (page) => this.users.set(page.items),
      error: (error: HttpErrorResponse) => this.errorMessage.set(this.apiError(error)),
    });
  }

  private loadBarbers(branchId: number): void {
    this.barberApi.getAll(branchId, undefined, 1, 100).subscribe({
      next: (page) => this.barbers.set(page.items),
      error: (error: HttpErrorResponse) => this.errorMessage.set(this.apiError(error)),
    });
  }

  private loadCuts(branchId: number): void {
    this.cutApi.getAll(branchId, undefined, 1, 100).subscribe({
      next: (page) => this.cuts.set(page.items),
      error: (error: HttpErrorResponse) => this.errorMessage.set(this.apiError(error)),
    });
  }

  private loadHours(branchId: number): void {
    this.worksHourApi.getAll(branchId, 1, 100).subscribe({
      next: (page) => {
        this.hours.set(page.items);
        this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(this.apiError(error));
        this.isLoading.set(false);
      },
    });
  }

  private loadReservations(branchId: number): void {
    this.reservationApi.getAll(branchId, undefined, 1, 100).subscribe({
      next: (page) => this.reservations.set(page.items),
      error: (error: HttpErrorResponse) => this.errorMessage.set(this.apiError(error)),
    });
  }

  private clearData(): void {
    this.barbers.set([]);
    this.cuts.set([]);
    this.hours.set([]);
    this.reservations.set([]);
  }

  private normalizeDayOfWeek(dayOfWeek: string): string {
    const normalized = dayOfWeek
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    const aliases: Record<string, string> = {
      monday: 'Monday',
      lunes: 'Monday',
      0: 'Monday',
      tuesday: 'Tuesday',
      martes: 'Tuesday',
      1: 'Tuesday',
      wednesday: 'Wednesday',
      miercoles: 'Wednesday',
      2: 'Wednesday',
      thursday: 'Thursday',
      jueves: 'Thursday',
      3: 'Thursday',
      friday: 'Friday',
      viernes: 'Friday',
      4: 'Friday',
      saturday: 'Saturday',
      sabado: 'Saturday',
      5: 'Saturday',
      sunday: 'Sunday',
      domingo: 'Sunday',
      6: 'Sunday',
    };

    return aliases[normalized] ?? '';
  }

  private startAction(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  private finishAction(message: string): void {
    this.successMessage.set(message);
    void Swal.fire({
      icon: 'success',
      title: message,
      timer: 1800,
      showConfirmButton: false,
    });
  }

  private failAction(error: HttpErrorResponse): void {
    const message = this.apiError(error);
    this.errorMessage.set(message);
    void Swal.fire({
      icon: 'error',
      title: 'No se pudo completar la acción',
      text: message,
      confirmButtonColor: '#111114',
    });
  }

  private async confirmDelete(title: string, text: string): Promise<boolean> {
    const result = await Swal.fire({
      icon: 'warning',
      title,
      text,
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#b42318',
      cancelButtonColor: '#68665f',
      reverseButtons: true,
    });
    return result.isConfirmed;
  }

  private apiError(error: HttpErrorResponse): string {
    const detail = error.error?.detail;
    return typeof detail === 'string' ? detail : 'No se pudo completar la solicitud.';
  }
}
