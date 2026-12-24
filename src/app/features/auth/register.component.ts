import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Auth } from '../../core/services/auth';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss'],
  imports: [ReactiveFormsModule, RouterLink],
})
export class RegisterComponent {
  private readonly auth = inject(Auth);
  private readonly formBuilder = inject(FormBuilder);

  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly form = this.formBuilder.nonNullable.group(
    {
      userName: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      phoneNumber: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: this.passwordsMatch },
  );

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      void Swal.fire({ icon: 'warning', title: 'Revisa el formulario', text: 'Completa correctamente todos los campos.', confirmButtonColor: '#111114' });
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.auth
      .register(this.form.getRawValue())
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (response) => {
          const message = response.message || 'Cuenta creada. Revisa tu correo para confirmar el registro.';
          this.successMessage.set(message);
          void Swal.fire({ icon: 'success', title: 'Cuenta creada', text: message, confirmButtonColor: '#111114' });
        },
        error: (error: HttpErrorResponse) => {
          const detail = error.error?.detail;
          const message = typeof detail === 'string' ? detail : 'No se pudo crear la cuenta.';
          this.errorMessage.set(message);
          void Swal.fire({ icon: 'error', title: 'No se pudo crear la cuenta', text: message, confirmButtonColor: '#111114' });
        },
      });
  }

  private passwordsMatch(control: AbstractControl) {
    const password = control.get('password')?.value;
    const confirmPassword = control.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordsMismatch: true };
  }
}
