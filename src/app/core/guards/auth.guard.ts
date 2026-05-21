import { Injectable, inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard {
  private authService = inject(AuthService);
  private router = inject(Router);

  canActivate(): boolean {
    const state = this.authService.getState();

    if (!state.isAuthenticated) {
      this.router.navigate(['/login']);
      return false;
    }

    return true;
  }
}

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const authState = authService.getState();

  if (!authState.isAuthenticated) {
    router.navigate(['/login']);
    return false;
  }

  return true;
};
