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
  selector: 'app-login',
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
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);

  readonly state$ = this.authService.state$;

  email = '';
  password = '';
  emailError = '';
  passwordError = '';

  async onSubmit(): Promise<void> {
    if (!this.validateForm()) {
      return;
    }

    try {
      await firstValueFrom(this.authService.login(this.email.trim(), this.password));
      await this.zone.run(() => this.router.navigateByUrl('/dashboard'));
    } catch (err: unknown) {
      console.error('Error en login:', err);
    }
  }

  isFormValid(): boolean {
    return this.email.trim().length > 0 && this.password.length > 0;
  }

  private validateForm(): boolean {
    this.emailError = '';
    this.passwordError = '';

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

    if (this.password.length < 6) {
      this.passwordError = 'La contrasena debe tener al menos 6 caracteres';
      return false;
    }

    return true;
  }
}
