export type UserType = 'usuario' | 'admin' | 'administrador';

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  userType?: UserType;
  masterPassword?: string;
}

export interface AdminRegisterRequest extends RegisterRequest {
  requesterEmail?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterResponse {
  message: string;
  userId: string;
  userType: UserType;
}

export interface LoginResponse {
  message: string;
  userId: string;
  name: string;
  userType: UserType;
  token: string;
}

export interface UserListEntry {
  userId: string;
  name: string;
  email: string;
  userType: UserType;
  createdAt?: string;
}

export interface UserListResponse {
  total: number;
  users: UserListEntry[];
}

export interface DeleteUserResponse {
  message: string;
  userId: string;
}

export interface UpdateUserRequest {
  requesterEmail: string;
  name?: string;
  email?: string;
  password?: string;
  userType?: UserType;
  masterPassword?: string;
}

export interface UpdateUserResponse {
  message: string;
  user: UserListEntry;
}
