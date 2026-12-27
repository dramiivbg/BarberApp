import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import {
  BarberResponse,
  BarberShopResponse,
  BranchResponse,
  CutResponse,
  NearbyBranchResponse,
  ReservationResponse,
  UserResponse,
  WorksHourResponse,
} from '../../core/models/api.model';
import { Barber } from '../../core/services/barber';
import { BarberShop } from '../../core/services/barber-shop';
import { Branch } from '../../core/services/branch';
import { Cut } from '../../core/services/cut';
import { Reservation } from '../../core/services/reservation';
import { WorksHour } from '../../core/services/works-hour';
import { User } from '../../core/services/user';
import { CutCatalogComponent } from './cut-catalog.component';
import { BranchReservationsComponent } from './branch-reservations.component';
import { ReservationPanelComponent } from './reservation-panel.component';
import { MapComponent } from './map.component';
import { MenuComponent } from './menu.component';
import Swal from 'sweetalert2';

interface AvailableDate {
  key: string;
  day: string;
  dayNumber: string;
  month: string;
  enabled: boolean;
}

interface AvailableSlot {
  value: string;
  label: string;
}

@Component({
  selector: 'app-barber-explorer',
  templateUrl: './barber-explorer.component.html',
  styleUrls: ['./barber-explorer.component.scss'],
  imports: [ReactiveFormsModule, RouterLink, CutCatalogComponent, BranchReservationsComponent, ReservationPanelComponent, MapComponent, MenuComponent],
})
export class BarberExplorerComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly barberShops = inject(BarberShop);
  private readonly branches = inject(Branch);
  private readonly cuts = inject(Cut);
  private readonly barbers = inject(Barber);
  private readonly reservations = inject(Reservation);
  private readonly worksHours = inject(WorksHour);
  private readonly userApi = inject(User);
  private readonly formBuilder = inject(FormBuilder);
  private routeSubscription?: Subscription;
  private nearbyRequestInFlight = false;
  private nearbyLocationKey = '';

  readonly shops = signal<BarberShopResponse[]>([]);
  readonly shop = signal<BarberShopResponse | null>(null);
  readonly shopBranches = signal<BranchResponse[]>([]);
  readonly branch = signal<BranchResponse | null>(null);
  readonly cutsForBranch = signal<CutResponse[]>([]);
  readonly barbersForBranch = signal<BarberResponse[]>([]);
  readonly reservationsForBranch = signal<ReservationResponse[]>([]);
  readonly myBranchReservations = signal<ReservationResponse[]>([]);
  readonly editingReservation = signal<ReservationResponse | null>(null);
  readonly worksHoursForBranch = signal<WorksHourResponse[]>([]);
  readonly availableDates = signal<AvailableDate[]>([]);
  readonly availableSlots = signal<AvailableSlot[]>([]);
  readonly availableBarbers = signal<BarberResponse[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal('');
  readonly reservationMessage = signal('');
  readonly selectedCut = signal<CutResponse | null>(null);
  readonly reservationsRefresh = signal(0);
  readonly branchSection = signal<'cuts' | 'reservations'>('cuts');
  readonly nearbyBranches = signal<NearbyBranchResponse[]>([]);
  readonly isMapOpen = signal(false);
  readonly nearbyStatus = signal<'idle' | 'loading' | 'ready' | 'empty' | 'denied' | 'error'>('idle');
  readonly nearbyLocationMessage = signal('');
  readonly isMenuOpen = signal(false);
  readonly loggedUser = signal<UserResponse | null>(null);

  readonly reservationForm = this.formBuilder.nonNullable.group({
    barberId: ['', Validators.required],
    reservationDate: ['', Validators.required],
    reservationTime: ['', Validators.required],
  });

  ngOnInit(): void {
    this.loadLoggedUser();
    this.routeSubscription = this.route.paramMap.subscribe((params) => {
      const shopId = Number(params.get('shopId'));
      const branchId = Number(params.get('branchId'));
      if (branchId) {
        this.loadBranch(branchId);
      } else if (shopId) {
        this.loadShop(shopId);
      } else {
        this.loadShops();
      }
    });
  }

  ngOnDestroy(): void {
    this.routeSubscription?.unsubscribe();
  }

  openMenu(): void {
    this.isMenuOpen.set(true);
  }

  closeMenu(): void {
    this.isMenuOpen.set(false);
  }

  userInitials(): string {
    const name = this.loggedUser()?.userName?.trim();
    if (!name) return 'U';
    return name.split(/\s+/).filter(Boolean).slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('');
  }

  openNearbyMap(): void {
    this.isMenuOpen.set(false);
    this.isMapOpen.set(true);
    if (this.nearbyStatus() === 'idle') {
      this.loadNearbyBranches();
    }
  }

  retryNearbyLocation(): void {
    this.nearbyLocationKey = '';
    this.loadNearbyBranches();
  }

  closeNearbyMap(): void {
    this.isMapOpen.set(false);
  }

  reserveFromMap(branchId: number): void {
    this.closeNearbyMap();
    this.openBranch(branchId);
  }

  openShop(shopId: number): void {
    void this.router.navigate(['/explore/barbershops', shopId]);
  }

  openBranch(branchId: number): void {
    this.branchSection.set('cuts');
    void this.router.navigate(['/explore/branches', branchId]);
  }

  selectBranchSection(section: 'cuts' | 'reservations'): void {
    this.branchSection.set(section);
  }

  openReservation(cut: CutResponse): void {
    this.selectedCut.set(cut);
    this.reservationMessage.set('');
    this.buildAvailableDates();
    this.availableSlots.set([]);
    this.availableBarbers.set([]);
    this.reservationForm.reset({ barberId: '', reservationDate: '', reservationTime: '' });
  }

  selectReservationDate(dateKey: string): void {
    const date = this.availableDates().find((item) => item.key === dateKey);
    if (!date?.enabled) return;
    this.reservationForm.patchValue({ reservationDate: dateKey, reservationTime: '', barberId: '' });
    this.availableSlots.set(this.buildSlots(dateKey));
    this.availableBarbers.set([]);
  }

  selectReservationTime(time: string): void {
    const dateKey = this.reservationForm.getRawValue().reservationDate;
    if (!dateKey) return;
    this.reservationForm.patchValue({ reservationTime: time, barberId: '' });
    this.availableBarbers.set(this.getAvailableBarbers(dateKey, time));
  }

  closeReservation(): void {
    this.selectedCut.set(null);
    this.editingReservation.set(null);
  }

  onReservationSaved(): void {
    this.closeReservation();
    this.reservationsRefresh.update((value) => value + 1);
  }

  reservationStatus(reservation: ReservationResponse): string {
    if (reservation.isCancelled) return 'Cancelada';
    if (reservation.isCompleted) return 'Completada';
    if (reservation.isConfirmed) return 'Confirmada';
    return 'Pendiente';
  }

  reservationDateLabel(value: string): string {
    const date = this.parseColombiaDateTime(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  }

  openEditReservation(reservation: ReservationResponse): void {
    if (reservation.isConfirmed) {
      void Swal.fire({
        icon: 'info',
        title: 'Reserva confirmada',
        text: 'Una reserva confirmada ya no puede modificarse.',
        confirmButtonColor: '#151518',
      });
      return;
    }

    this.editingReservation.set(reservation);
    this.cuts.getById(reservation.cutId).subscribe({
      next: (cut) => this.selectedCut.set(cut),
    });
  }

  updateReservation(): void {
    const reservation = this.editingReservation();
    if (!reservation) return;
    if (reservation.isConfirmed) {
      void Swal.fire({
        icon: 'info',
        title: 'Reserva confirmada',
        text: 'Una reserva confirmada ya no puede modificarse.',
        confirmButtonColor: '#151518',
      });
      return;
    }
    if (this.reservationForm.invalid) {
      this.reservationForm.markAllAsTouched();
      return;
    }

    const value = this.reservationForm.getRawValue();
    this.isLoading.set(true);
    this.reservations.update(reservation.id, {
      barberId: Number(value.barberId),
      cutId: reservation.cutId,
      branchId: reservation.branchId,
      reservationDate: this.colombiaDateTimeValue(value.reservationDate, value.reservationTime),
    }).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.editingReservation.set(null);
        this.selectedCut.set(null);
        this.loadBranchReservations(reservation.branchId);
        void Swal.fire({
          icon: 'success',
          title: 'Reserva actualizada',
          text: 'Los cambios fueron guardados.',
          timer: 2200,
          showConfirmButton: false,
        });
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading.set(false);
        void Swal.fire({
          icon: 'error',
          title: 'No se pudo actualizar',
          text: this.apiError(error),
          confirmButtonColor: '#151518',
        });
      },
    });
  }

  private refreshReservations(branchId: number, dateKey: string): void {
    this.reservations.getAll(branchId, undefined, 1, 100).subscribe({
      next: (page) => {
        this.reservationsForBranch.set(page.items);
        this.loadBranchReservations(branchId);
        this.availableSlots.set(this.buildSlots(dateKey));
      },
    });
  }

  private loadBranchReservations(branchId: number): void {
    const userId = localStorage.getItem('barber_owner_id');
    if (!userId) {
      this.myBranchReservations.set([]);
      return;
    }
    this.reservations.getAll(branchId, userId, 1, 100).subscribe({
      next: (page) => this.myBranchReservations.set(page.items),
      error: (error: HttpErrorResponse) => {
        this.myBranchReservations.set([]);
        this.errorMessage.set(this.apiError(error));
      },
    });
  }

  createReservation(): void {
    const cut = this.selectedCut();
    const branch = this.branch();
    if (!cut || !branch) return;
    if (this.reservationForm.invalid) {
      this.reservationForm.markAllAsTouched();
      void Swal.fire({
        icon: 'warning',
        title: 'Completa la reserva',
        text: 'Selecciona una fecha, una hora y un barbero disponible.',
        confirmButtonColor: '#151518',
      });
      return;
    }

    const value = this.reservationForm.getRawValue();
    const reservationDate = this.colombiaDate(value.reservationDate, value.reservationTime);
    if (Number.isNaN(reservationDate.getTime())) {
      void Swal.fire({
        icon: 'error',
        title: 'Fecha no válida',
        text: 'Selecciona una fecha y hora válidas.',
        confirmButtonColor: '#151518',
      });
      return;
    }

    this.isLoading.set(true);
    this.reservations
      .create({
        barberId: Number(value.barberId),
        cutId: cut.id,
        branchId: branch.id,
        reservationDate: this.colombiaDateTimeValue(value.reservationDate, value.reservationTime),
      })
      .subscribe({
        next: (reservation) => {
          this.isLoading.set(false);
          this.reservationsForBranch.update((reservations) => [
            ...reservations.filter((item) => item.id !== reservation.id),
            reservation,
          ]);
          this.availableSlots.set(
            this.reservationForm.getRawValue().reservationDate
              ? this.buildSlots(this.reservationForm.getRawValue().reservationDate)
              : [],
          );
          this.availableBarbers.set([]);
          this.reservationMessage.set('Reserva creada correctamente.');
          const reservedDate = this.reservationForm.getRawValue().reservationDate;
          this.reservationForm.reset();
          if (reservedDate) this.refreshReservations(branch.id, reservedDate);
          void Swal.fire({
            icon: 'success',
            title: 'Reserva creada',
            text: 'Tu cita quedó registrada con hora de Colombia.',
            timer: 2200,
            showConfirmButton: false,
          });
        },
        error: (error: HttpErrorResponse) => {
          this.isLoading.set(false);
          const message = this.apiError(error, 'No se pudo crear la reserva.');
          this.reservationMessage.set(message);
          void Swal.fire({
            icon: 'error',
            title: 'No se pudo reservar',
            text: message,
            confirmButtonColor: '#151518',
          });
        },
      });
  }

  logout(): void {
    localStorage.removeItem('barber_access_token');
    localStorage.removeItem('barber_refresh_token');
    localStorage.removeItem('barber_selected_role');
    localStorage.removeItem('barber_owner_id');
    sessionStorage.removeItem('barber_session_type');
    void this.router.navigate(['/login']);
  }

  private loadLoggedUser(): void {
    const ownerId = localStorage.getItem('barber_owner_id');
    if (!ownerId) return;

    this.userApi.getById(ownerId).subscribe({
      next: (user) => {
        this.loggedUser.set(user);
      },
      error: () => {
        const accessToken = localStorage.getItem('barber_access_token');
        if (!accessToken) return;
        try {
          const payload = accessToken.split('.')[1];
          const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
          const decoded = decodeURIComponent(atob(normalized).split('').map((character) =>
            `%${character.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''));
          const claims = JSON.parse(decoded) as Record<string, unknown>;
          const fallbackUser: UserResponse = {
            id: ownerId,
            userName: this.firstClaim(claims, ['name', 'unique_name', 'preferred_username']) || 'Usuario',
            email: this.firstClaim(claims, ['email', 'upn']) || '',
            phoneNumber: this.firstClaim(claims, ['phone', 'phoneNumber']) || null,
            emailConfirmed: true,
            isActive: true,
            roles: [],
          };
          this.loggedUser.set(fallbackUser);
        } catch {
          this.loggedUser.set(null);
        }
      },
    });
  }

  private firstClaim(claims: Record<string, unknown>, names: string[]): string {
    for (const name of names) {
      const value = claims[name];
      if (typeof value === 'string' && value.trim()) return value;
    }
    return '';
  }

  private loadNearbyBranches(): void {
    if (this.nearbyRequestInFlight) return;
    if (!navigator.geolocation) {
      this.nearbyStatus.set('denied');
      this.nearbyLocationMessage.set('Este navegador no ofrece geolocalización.');
      this.nearbyBranches.set([]);
      return;
    }

    this.nearbyStatus.set('loading');
    this.nearbyLocationMessage.set('Solicitando tu ubicación actual...');
    this.nearbyRequestInFlight = true;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          this.nearbyStatus.set('denied');
          this.nearbyLocationMessage.set('El navegador no devolvió coordenadas válidas.');
          this.nearbyBranches.set([]);
          this.nearbyRequestInFlight = false;
          return;
        }
        this.nearbyLocationMessage.set(`Ubicación obtenida: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}.`);
        const locationKey = `${latitude.toFixed(5)},${longitude.toFixed(5)},10`;
        this.nearbyLocationKey = locationKey;
        this.requestNearby(latitude, longitude, 10);
      },
      (error) => {
        this.nearbyRequestInFlight = false;
        this.nearbyStatus.set('denied');
        if (error.code === error.PERMISSION_DENIED) {
          this.nearbyLocationMessage.set('El permiso de ubicación está denegado. Actívalo en el sitio y vuelve a intentarlo.');
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          this.nearbyLocationMessage.set('La ubicación no está disponible en este momento. Revisa los servicios de ubicación del dispositivo.');
        } else if (error.code === error.TIMEOUT) {
          this.nearbyLocationMessage.set('La ubicación tardó demasiado en responder. Vuelve a intentarlo.');
        } else {
          this.nearbyLocationMessage.set('No fue posible obtener tu ubicación.');
        }
        this.nearbyBranches.set([]);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }

  private requestNearby(latitude: number, longitude: number, radiusKm: number): void {
    this.branches.getNearby(latitude, longitude, radiusKm).subscribe({
      next: (branches) => {
        this.nearbyRequestInFlight = false;
        this.nearbyBranches.set(branches);
        this.nearbyStatus.set(branches.length > 0 ? 'ready' : 'empty');
      },
      error: (error: HttpErrorResponse) => {
        this.nearbyRequestInFlight = false;
        this.nearbyStatus.set('error');
        this.nearbyLocationMessage.set(
          error.status === 500
            ? 'El servidor devolvió un error 500 al buscar sucursales cercanas.'
            : `No fue posible consultar sucursales cercanas (HTTP ${error.status}).`,
        );
        this.nearbyBranches.set([]);
      },
    });
  }


  private loadShops(): void {
    this.resetLevel();
    this.isLoading.set(true);
    this.barberShops.getAll(undefined, 1, 100).subscribe({
      next: (page) => {
        this.shops.set(page.items);
        this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        const message = this.apiError(error);
        this.errorMessage.set(message);
        void Swal.fire({ icon: 'error', title: 'No se pudo cargar', text: message, confirmButtonColor: '#151518' });
        this.isLoading.set(false);
      },
    });
  }

  private loadShop(shopId: number): void {
    this.resetLevel();
    this.isLoading.set(true);
    this.barberShops.getById(shopId).subscribe({
      next: (shop) => {
        this.shop.set(shop);
        this.branches.getAll(shopId, undefined, 1, 100).subscribe({
          next: (page) => {
            this.shopBranches.set(page.items.filter((item) => item.isActive));
            this.isLoading.set(false);
          },
          error: (error: HttpErrorResponse) => {
            const message = this.apiError(error);
            this.errorMessage.set(message);
            void Swal.fire({ icon: 'error', title: 'No se pudieron cargar las sucursales', text: message, confirmButtonColor: '#151518' });
            this.isLoading.set(false);
          },
        });
      },
      error: (error: HttpErrorResponse) => {
        const message = this.apiError(error);
        this.errorMessage.set(message);
        void Swal.fire({ icon: 'error', title: 'No se pudo cargar la barbería', text: message, confirmButtonColor: '#151518' });
        this.isLoading.set(false);
      },
    });
  }

  private loadBranch(branchId: number): void {
    this.resetLevel();
    this.isLoading.set(true);
    this.branches.getById(branchId).subscribe({
      next: (branch) => {
        this.branch.set(branch);
        this.barberShops.getById(branch.barberShopId).subscribe({
          next: (shop) => this.shop.set(shop),
        });
        this.cuts.getAll(branchId, undefined, 1, 100).subscribe({
          next: (page) => this.cutsForBranch.set(page.items),
          error: (error: HttpErrorResponse) => this.errorMessage.set(this.apiError(error)),
        });
        this.barbers.getAll(branchId, undefined, 1, 100).subscribe({
          next: (page) => {
            this.barbersForBranch.set(page.items);
          },
          error: (error: HttpErrorResponse) => {
            this.errorMessage.set(this.apiError(error));
          },
        });
        this.worksHours.getAll(branchId, 1, 100).subscribe({
          next: (page) => this.worksHoursForBranch.set(page.items),
          error: (error: HttpErrorResponse) => this.errorMessage.set(this.apiError(error)),
        });
        this.reservations.getAll(branchId, undefined, 1, 100).subscribe({
          next: (page) => {
            this.reservationsForBranch.set(page.items);
            this.loadBranchReservations(branchId);
            this.isLoading.set(false);
          },
          error: (error: HttpErrorResponse) => {
            this.errorMessage.set(this.apiError(error));
            this.isLoading.set(false);
          },
        });
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(this.apiError(error));
        this.isLoading.set(false);
      },
    });
  }

  private resetLevel(): void {
    this.shop.set(null);
    this.shopBranches.set([]);
    this.branch.set(null);
    this.cutsForBranch.set([]);
    this.barbersForBranch.set([]);
    this.selectedCut.set(null);
    this.errorMessage.set('');
    this.reservationMessage.set('');
    this.reservationsForBranch.set([]);
    this.myBranchReservations.set([]);
    this.myBranchReservations.set([]);
    this.worksHoursForBranch.set([]);
    this.availableDates.set([]);
    this.availableSlots.set([]);
    this.availableBarbers.set([]);
  }

  private buildAvailableDates(): void {
    const dates: AvailableDate[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let index = 0; index < 21; index += 1) {
      const date = new Date(today);
      date.setDate(today.getDate() + index);
      const key = this.toDateKey(date);
      const slots = this.buildSlots(key);
      dates.push({
        key,
        day: new Intl.DateTimeFormat('es', { weekday: 'short' }).format(date).replace('.', ''),
        dayNumber: String(date.getDate()),
        month: new Intl.DateTimeFormat('es', { month: 'short' }).format(date).replace('.', ''),
        enabled: slots.length > 0,
      });
    }
    this.availableDates.set(dates);
  }

  private buildSlots(dateKey: string): AvailableSlot[] {
    const date = new Date(`${dateKey}T00:00:00`);
    const workHours = this.getWorkHoursForDate(date);
    const slots: AvailableSlot[] = [];

    for (const schedule of workHours) {
      const start = this.minutesFromTime(schedule.startTime);
      const end = this.minutesFromTime(schedule.endTime);
      const breakStart = schedule.breakStartTime ? this.minutesFromTime(schedule.breakStartTime) : null;
      const breakEnd = schedule.breakEndTime ? this.minutesFromTime(schedule.breakEndTime) : null;

      if (start === null || end === null) continue;
      for (let minutes = start; minutes < end; minutes += 30) {
        if (this.isWithinBreak(minutes, breakStart, breakEnd)) continue;

        const time = this.timeFromMinutes(minutes);
        const slotDate = this.colombiaDate(dateKey, time);
        if (slotDate.getTime() <= Date.now()) continue;
        if (this.getAvailableBarbers(dateKey, time).length === 0) continue;

        if (!slots.some((slot) => slot.value === time)) {
          slots.push({ value: time, label: this.formatTime(time) });
        }
      }
    }
    return slots;
  }

  private getAvailableBarbers(dateKey: string, time: string): BarberResponse[] {
    const reservationDate = this.colombiaDate(dateKey, time);
    const occupiedBarberIds = new Set(
      this.reservationsForBranch()
        .filter((reservation) => !reservation.isCancelled)
        .filter((reservation) => reservation.id !== this.editingReservation()?.id)
        .filter((reservation) => {
          const reservationDateValue = this.parseColombiaDateTime(reservation.reservationDate);
          return this.isSameReservationInstant(reservationDateValue, reservationDate);
        })
        .map((reservation) => reservation.barberId),
    );
    return this.barbersForBranch().filter((barber) => !occupiedBarberIds.has(barber.id));
  }

  private isSameReservationInstant(left: Date, right: Date): boolean {
    if (Number.isNaN(left.getTime()) || Number.isNaN(right.getTime())) return false;
    return left.getTime() === right.getTime();
  }

  private getWorkHoursForDate(date: Date): WorksHourResponse[] {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const expectedDay = dayNames[date.getDay()];
    return this.worksHoursForBranch().filter(
      (item) => this.normalizeDayOfWeek(item.dayOfWeek) === expectedDay,
    );
  }

  private normalizeDayOfWeek(dayOfWeek: string): string {
    const normalized = dayOfWeek
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    const aliases: Record<string, string> = {
      sunday: 'Sunday', domingo: 'Sunday', '0': 'Sunday',
      monday: 'Monday', lunes: 'Monday', '1': 'Monday',
      tuesday: 'Tuesday', martes: 'Tuesday', '2': 'Tuesday',
      wednesday: 'Wednesday', miercoles: 'Wednesday', '3': 'Wednesday',
      thursday: 'Thursday', jueves: 'Thursday', '4': 'Thursday',
      friday: 'Friday', viernes: 'Friday', '5': 'Friday',
      saturday: 'Saturday', sabado: 'Saturday', '6': 'Saturday',
    };
    return aliases[normalized] ?? '';
  }

  private isWithinBreak(
    minutes: number,
    breakStart: number | null,
    breakEnd: number | null,
  ): boolean {
    if (breakStart === null || breakEnd === null) return false;
    return minutes >= breakStart && minutes < breakEnd;
  }

  private minutesFromTime(value: string): number | null {
    const match = /^([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(value.trim());
    return match ? Number(match[1]) * 60 + Number(match[2]) : null;
  }

  private timeFromMinutes(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
  }

  private colombiaDate(dateKey: string, time: string): Date {
    return new Date(`${dateKey}T${time}:00-05:00`);
  }

  private colombiaDateTimeValue(dateKey: string, time: string): string {
    return `${dateKey}T${time}:00`;
  }

  private parseColombiaDateTime(value: string): Date {
    const normalized = value
      .trim()
      .replace(' ', 'T')
      .replace(/(\.\d{3})\d*$/, '$1');
    const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized);
    return new Date(hasZone ? normalized : `${normalized}-05:00`);
  }

  private formatTime(time: string): string {
    const [hours, minutes] = time.split(':').map(Number);
    return new Intl.DateTimeFormat('es', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(2000, 0, 1, hours, minutes));
  }

  private toDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private apiError(error: HttpErrorResponse, fallback = 'No se pudo completar la solicitud.'): string {
    const detail = error.error?.detail;
    return typeof detail === 'string' ? detail : fallback;
  }
}
