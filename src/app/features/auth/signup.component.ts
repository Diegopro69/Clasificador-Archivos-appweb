import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, NgZone, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import { ButtonComponent } from '../../shared/ui/button/button.component';
import { InputComponent } from '../../shared/ui/input/input.component';
import { AuthShellComponent } from './components/auth-shell.component';
import { AuthStatusComponent } from './components/auth-status.component';

@Component({
  selector: 'app-signup',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    ButtonComponent,
    InputComponent,
    AuthShellComponent,
    AuthStatusComponent,
  ],
  templateUrl: './signup.component.html',
  styleUrl: './signup.component.scss',
})
export class SignupComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);

  readonly state$ = this.authService.state$;

  name = '';
  email = '';
  password = '';
  confirmPassword = '';
  isAdmin = false;
  masterPassword = '';

  nameError = '';
  emailError = '';
  passwordError = '';
  confirmPasswordError = '';
  masterPasswordError = '';

  async onSubmit(): Promise<void> {
    if (!this.validateForm()) {
      return;
    }

    const userType = this.isAdmin ? 'admin' : 'user';

    try {
      await firstValueFrom(
        this.authService.register(
          this.email.trim(),
          this.password,
          this.name.trim(),
          userType,
          this.masterPassword
        )
      );
      await this.zone.run(() => this.router.navigateByUrl('/login'));
    } catch (err: unknown) {
      console.error('Error en registro:', err);
    }
  }

  isFormValid(): boolean {
    return (
      this.name.trim().length > 0 &&
      this.email.trim().length > 0 &&
      this.password.length > 0 &&
      this.confirmPassword.length > 0 &&
      this.password === this.confirmPassword &&
      (!this.isAdmin || this.masterPassword.length > 0)
    );
  }

  private validateForm(): boolean {
    this.nameError = '';
    this.emailError = '';
    this.passwordError = '';
    this.confirmPasswordError = '';
    this.masterPasswordError = '';

    if (!this.name.trim()) {
      this.nameError = 'El nombre es requerido';
      return false;
    }

    if (!this.email.trim()) {
      this.emailError = 'El correo es requerido';
      return false;
    }

    if (!this.email.includes('@')) {
      this.emailError = 'Ingresa un correo valido';
      return false;
    }

    if (!this.password) {
      this.passwordError = 'La contrasena es requerida';
      return false;
    }

    if (this.password.length < 8) {
      this.passwordError = 'La contrasena debe tener al menos 8 caracteres';
      return false;
    }

    if (!this.confirmPassword) {
      this.confirmPasswordError = 'Debes confirmar la contrasena';
      return false;
    }

    if (this.password !== this.confirmPassword) {
      this.confirmPasswordError = 'Las contrasenas no coinciden';
      return false;
    }

    if (this.isAdmin && !this.masterPassword) {
      this.masterPasswordError = 'La contrasena maestra es requerida';
      return false;
    }

    return true;
  }
}
