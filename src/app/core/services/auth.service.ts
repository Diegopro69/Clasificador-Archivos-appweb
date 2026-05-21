import { Injectable, NgZone, inject } from '@angular/core';
import { BehaviorSubject, Observable, catchError, finalize, tap, throwError } from 'rxjs';

import { AuthApi } from '../api/auth.api';
import { LoginResponse, RegisterResponse, UserType } from '../models/auth.models';
import { TokenService } from './token.service';

export interface User {
  userId: string;
  email: string;
  userType: UserType;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  loading: boolean;
  error: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly authApi = inject(AuthApi);
  private readonly tokenService = inject(TokenService);
  private readonly zone = inject(NgZone);

  private readonly initialState: AuthState = {
    isAuthenticated: false,
    user: null,
    loading: false,
    error: null,
  };

  private readonly authState$ = new BehaviorSubject<AuthState>(this.initialState);

  readonly state$ = this.authState$.asObservable();

  constructor() {
    this.initializeAuthState();
  }

  register(
    email: string,
    password: string,
    name: string,
    userType: 'user' | 'usuario' | 'admin' | 'administrador' = 'usuario',
    masterPassword = ''
  ): Observable<RegisterResponse> {
    this.patchState({ loading: true, error: null });

    const normalizedUserType: UserType =
      userType === 'user' ? 'usuario' : userType;

    return this.authApi
      .register({
        email,
        password,
        name,
        userType: normalizedUserType,
        masterPassword,
      })
      .pipe(
        tap({
          next: () => this.patchState({ error: null }),
        }),
        catchError((error: unknown) => {
          this.patchState({ error: this.extractErrorMessage(error, 'Error en el registro') });
          return throwError(() => error);
        }),
        finalize(() => this.patchState({ loading: false }))
      );
  }

  login(email: string, password: string): Observable<LoginResponse> {
    this.patchState({ loading: true, error: null });

    return this.authApi.login({ email, password }).pipe(
      tap({
        next: (response) => {
          if (!response?.token) {
            throw new Error('El servidor no envio un token valido');
          }

          this.tokenService.setToken(response.token);
          this.setState({
            isAuthenticated: true,
            user: {
              userId: response.userId,
              email,
              userType: response.userType || 'usuario',
            },
            loading: true,
            error: null,
          });
        },
      }),
      catchError((error: unknown) => {
        this.patchState({
          error: this.extractErrorMessage(error, 'Error en el inicio de sesion'),
        });
        return throwError(() => error);
      }),
      finalize(() => this.patchState({ loading: false }))
    );
  }

  logout(): void {
    this.tokenService.removeToken();
    this.setState(this.initialState);
  }

  getState(): AuthState {
    return this.authState$.value;
  }

  private initializeAuthState(): void {
    const token = this.tokenService.getToken();
    if (!token) {
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1])) as {
        userId?: string;
        email?: string;
        userType?: UserType;
      };

      this.setState({
        isAuthenticated: true,
        user: {
          userId: payload.userId || '',
          email: payload.email || payload.userId || '',
          userType: payload.userType || 'usuario',
        },
        loading: false,
        error: null,
      });
    } catch {
      this.tokenService.removeToken();
    }
  }

  private patchState(patch: Partial<AuthState>): void {
    const current = this.authState$.value;
    this.setState({ ...current, ...patch });
  }

  private setState(state: AuthState): void {
    this.zone.run(() => {
      this.authState$.next(state);
    });
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (!error || typeof error !== 'object') {
      return fallback;
    }

    const httpError = error as {
      error?: { message?: string } | string;
      message?: string;
    };

    if (typeof httpError.error === 'string' && httpError.error.trim()) {
      return httpError.error;
    }

    if (httpError.error && typeof httpError.error === 'object' && 'message' in httpError.error) {
      const message = httpError.error.message;
      if (typeof message === 'string' && message.trim()) {
        return message;
      }
    }

    if (typeof httpError.message === 'string' && httpError.message.trim()) {
      return httpError.message;
    }

    return fallback;
  }
}
