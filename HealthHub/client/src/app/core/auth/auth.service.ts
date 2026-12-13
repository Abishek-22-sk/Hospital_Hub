import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, finalize, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface AuthResponse { userName: string; roles: string[]; permissions: string[]; accessToken: string; refreshToken: string; expiresInSeconds: number; }
@Injectable({ providedIn: 'root' })
export class AuthService {
  private refreshRequest?: Observable<AuthResponse>;
  private readonly access = signal<string | null>(localStorage.getItem('accessToken'));
  private readonly roleList = signal<string[]>(JSON.parse(localStorage.getItem('roles') ?? '[]'));
  private readonly permissionList = signal<string[]>(JSON.parse(localStorage.getItem('permissions') ?? '[]'));
  private readonly displayNameSignal = signal<string>(localStorage.getItem('userName') ?? 'Staff');
  private readonly avatarSignal = signal<string>(localStorage.getItem('hospitalHub.avatar') ?? '');
  readonly isAuthenticated = computed(() => !!this.access());
  readonly roles = this.roleList.asReadonly();
  readonly permissions = this.permissionList.asReadonly();
  readonly userName = this.displayNameSignal.asReadonly();
  readonly avatar = this.avatarSignal.asReadonly();
  constructor(private readonly http: HttpClient) {}
  token(): string | null { return this.access(); }
  login(userName: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/login`, { userName, password }).pipe(tap(value => this.store(value)));
  }
  refresh(): Observable<AuthResponse> {
    if (!this.refreshRequest) {
      this.refreshRequest = this.http.post<AuthResponse>(`${environment.apiUrl}/auth/refresh`, { refreshToken: localStorage.getItem('refreshToken') })
        .pipe(tap(value => this.store(value)), finalize(() => this.refreshRequest = undefined), shareReplay({ bufferSize: 1, refCount: false }));
    }
    return this.refreshRequest;
  }
  logout(): void {
    this.http.post(`${environment.apiUrl}/auth/logout`, {}).subscribe({ error: () => undefined });
    this.clear();
  }
  updateProfileDisplay(displayName: string, avatarDataUrl: string): void {
    localStorage.setItem('userName', displayName);
    if (avatarDataUrl) localStorage.setItem('hospitalHub.avatar', avatarDataUrl);
    else localStorage.removeItem('hospitalHub.avatar');
    this.displayNameSignal.set(displayName);
    this.avatarSignal.set(avatarDataUrl);
  }
  clear(): void {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('roles');
    localStorage.removeItem('permissions');
    localStorage.removeItem('userName');
    localStorage.removeItem('hospitalHub.avatar');
    this.access.set(null);
    this.roleList.set([]);
    this.permissionList.set([]);
    this.displayNameSignal.set('Staff');
    this.avatarSignal.set('');
  }
  private store(value: AuthResponse): void {
    localStorage.setItem('accessToken', value.accessToken);
    localStorage.setItem('refreshToken', value.refreshToken);
    localStorage.setItem('userName', value.userName);
    localStorage.setItem('roles', JSON.stringify(value.roles));
    localStorage.setItem('permissions', JSON.stringify(value.permissions ?? []));
    this.access.set(value.accessToken);
    this.roleList.set(value.roles);
    this.permissionList.set(value.permissions ?? []);
    this.displayNameSignal.set(value.userName);
  }
}
