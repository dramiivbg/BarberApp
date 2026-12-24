import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { User } from '../../core/services/user';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.scss'],
  imports: [ReactiveFormsModule, RouterLink],
})
export class ResetPasswordComponent {
  private readonly users = inject(User);
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);

  readonly isLoading = signal(false);
  readonly message = signal('');
  readonly errorMessage = signal('');
  readonly stage = signal<'request' | 'reset'>('request');

  readonly requestForm = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  readonly resetForm = this.formBuilder.nonNullable.group(
    {
      userId: [this.route.snapshot.queryParamMap.get('userId') ?? '', Validators.required],
      token: [this.route.snapshot.queryParamMap.get('token') ?? '', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: this.passwordsMatch },
  );

  constructor() {
    if (this.resetForm.getRawValue().userId && this.resetForm.getRawValue().token) {
      this.stage.set('reset');
    }
  }

  showReset(): void {
    this.stage.set('reset');
    this.message.set('');
    this.errorMessage.set('');
  }

  requestReset(): void {
    if (this.requestForm.invalid) {
      this.requestForm.markAllAsTouched();
      void Swal.fire({ icon: 'warning', title: 'Correo requerido', text: 'Ingresa un correo electrónico válido.', confirmButtonColor: '#111114' });
      return;
    }

    this.isLoading.set(true);
    this.message.set('');
    this.errorMessage.set('');
    this.users
      .requestPasswordReset(this.requestForm.getRawValue())
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: () => {
          const message = 'Si el correo existe, recibirás instrucciones para cambiar tu contraseña.';
          this.message.set(message);
          void Swal.fire({ icon: 'info', title: 'Revisa tu correo', text: message, confirmButtonColor: '#111114' });
        },
        error: (error: HttpErrorResponse) => {
          const message = this.apiError(error);
          this.errorMessage.set(message);
          void Swal.fire({ icon: 'error', title: 'No se pudo enviar', text: message, confirmButtonColor: '#111114' });
        },
      });
  }

  submitReset(): void {
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      void Swal.fire({ icon: 'warning', title: 'Revisa los datos', text: 'Completa correctamente la nueva contraseña.', confirmButtonColor: '#111114' });
      return;
    }

    this.isLoading.set(true);
    this.message.set('');
    this.errorMessage.set('');
    this.users
      .resetPassword(this.resetForm.getRawValue())
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: () => {
          const message = 'Contraseña cambiada correctamente.';
          this.message.set(message);
          void Swal.fire({ icon: 'success', title: 'Contraseña cambiada', text: message, confirmButtonColor: '#111114' });
        },
        error: (error: HttpErrorResponse) => {
          const message = this.apiError(error);
          this.errorMessage.set(message);
          void Swal.fire({ icon: 'error', title: 'No se pudo cambiar', text: message, confirmButtonColor: '#111114' });
        },
      });
  }

  private passwordsMatch(control: AbstractControl) {
    const password = control.get('newPassword')?.value;
    const confirmPassword = control.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordsMismatch: true };
  }

  private apiError(error: HttpErrorResponse) {
    const detail = error.error?.detail;
    return typeof detail === 'string' ? detail : 'No se pudo completar la solicitud.';
  }
}
