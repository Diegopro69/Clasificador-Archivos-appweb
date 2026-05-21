import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { timeout } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  AdminRegisterRequest,
  DeleteUserResponse,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
  UpdateUserRequest,
  UpdateUserResponse,
  UserListResponse,
} from '../models/auth.models';

@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.api.authBaseUrl;
  private readonly requestTimeout = 8000;

  register(payload: RegisterRequest) {
    return this.http.post<RegisterResponse>(`${this.baseUrl}/register`, payload).pipe(timeout(this.requestTimeout));
  }

  login(payload: LoginRequest) {
    return this.http.post<LoginResponse>(`${this.baseUrl}/login`, payload).pipe(timeout(this.requestTimeout));
  }

  listUsers(requesterEmail: string) {
    return this.http.get<UserListResponse>(`${this.baseUrl}/users`, {
      params: { requesterEmail },
    }).pipe(timeout(this.requestTimeout));
  }

  adminRegister(payload: AdminRegisterRequest) {
    return this.http.post<RegisterResponse>(`${this.baseUrl}/admin/register`, payload).pipe(timeout(this.requestTimeout));
  }

  deleteUser(userId: string, requesterEmail: string) {
    return this.http.request<DeleteUserResponse>(
      'delete',
      `${this.baseUrl}/user/${encodeURIComponent(userId)}`,
      {
        body: { requesterEmail },
      }
    ).pipe(timeout(this.requestTimeout));
  }

  updateUser(userId: string, payload: UpdateUserRequest) {
    return this.http
      .put<UpdateUserResponse>(`${this.baseUrl}/user/${encodeURIComponent(userId)}`, payload)
      .pipe(timeout(this.requestTimeout));
  }
}
