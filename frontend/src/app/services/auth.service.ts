import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, of } from 'rxjs';
import { environment } from '@env/environment';
import { User, LoginRequest, LoginResponse } from '../models/user.model';

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    private readonly API_URL = environment.apiUrl;

    // Reactive state using signals
    private userSignal = signal<User | null>(null);

    // Computed values
    readonly user = this.userSignal.asReadonly();
    readonly isAuthenticated = computed(() => !!this.userSignal());
    readonly userRole = computed(() => this.userSignal()?.role || null);
    readonly isAdmin = computed(() => this.userSignal()?.role === 'admin');
    readonly isEditor = computed(() => this.userSignal()?.role === 'editor');
    readonly isViewer = computed(() => this.userSignal()?.role === 'viewer');

    constructor(
        private http: HttpClient,
        private router: Router
    ) {
        this.loadStoredUser();
    }

    private loadStoredUser(): void {
        const storedUser = localStorage.getItem('opa_user');
        if (storedUser) {
            try {
                const user = JSON.parse(storedUser) as User;
                this.userSignal.set(user);
            } catch {
                localStorage.removeItem('opa_user');
            }
        }
    }

    login(credentials: LoginRequest): Observable<LoginResponse> {
        return this.http.post<LoginResponse>(`${this.API_URL}/auth/login`, credentials).pipe(
            tap(response => {
                if (response.token) {
                    const user: User = {
                        username: response.username,
                        role: response.role as 'admin' | 'editor' | 'viewer',
                        token: response.token
                    };
                    this.userSignal.set(user);
                    localStorage.setItem('opa_user', JSON.stringify(user));
                }
            })
        );
    }

    logout(): void {
        this.userSignal.set(null);
        localStorage.removeItem('opa_user');
        this.router.navigate(['/login']);
    }

    getToken(): string | null {
        return this.userSignal()?.token || null;
    }

    getCredentials(): string | null {
        const token = this.getToken();
        return token ? `Basic ${token}` : null;
    }

    getCurrentUser(): Observable<LoginResponse> {
        return this.http.get<LoginResponse>(`${this.API_URL}/auth/me`);
    }

    // Role-based permission helpers
    canCreate(): boolean {
        const role = this.userSignal()?.role;
        return role === 'admin' || role === 'editor';
    }

    canDelete(): boolean {
        return this.userSignal()?.role === 'admin';
    }
}
