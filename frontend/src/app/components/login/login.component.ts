import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [CommonModule, FormsModule],
    template: `
    <div class="login-page">
      <!-- Background Effects -->
      <div class="bg-effects">
        <div class="gradient-orb orb-1"></div>
        <div class="gradient-orb orb-2"></div>
        <div class="gradient-orb orb-3"></div>
      </div>

      <div class="login-container fade-in">
        <!-- Logo & Title -->
        <div class="login-header">
          <div class="logo">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M2 17L12 22L22 17" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M2 12L12 17L22 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <h1>OPA Demo</h1>
          <p class="subtitle">Open Policy Agent Authorization Demo</p>
        </div>

        <!-- Login Form -->
        <form class="login-form" (ngSubmit)="onLogin()">
          @if (error()) {
            <div class="alert alert-error">
              {{ error() }}
            </div>
          }

          <div class="form-group">
            <label class="form-label" for="username">Username</label>
            <input
              type="text"
              id="username"
              class="form-input"
              [(ngModel)]="username"
              name="username"
              placeholder="Enter username"
              required
              autocomplete="username"
            />
          </div>

          <div class="form-group">
            <label class="form-label" for="password">Password</label>
            <input
              type="password"
              id="password"
              class="form-input"
              [(ngModel)]="password"
              name="password"
              placeholder="Enter password"
              required
              autocomplete="current-password"
            />
          </div>

          <button
            type="submit"
            class="btn btn-primary btn-lg w-full"
            [disabled]="isLoading()"
          >
            @if (isLoading()) {
              <span class="spinner"></span>
              Signing in...
            } @else {
              Sign In
            }
          </button>
        </form>

        <!-- Demo Credentials -->
        <div class="demo-credentials">
          <h4>Demo Credentials</h4>
          <div class="credential-cards">
            <button class="credential-card" (click)="fillCredentials('admin', 'admin')">
              <span class="badge badge-admin">Admin</span>
              <span class="cred-info">Full access to all documents</span>
            </button>
            <button class="credential-card" (click)="fillCredentials('editor', 'editor')">
              <span class="badge badge-editor">Editor</span>
              <span class="cred-info">Read all, edit own documents</span>
            </button>
            <button class="credential-card" (click)="fillCredentials('viewer', 'viewer')">
              <span class="badge badge-viewer">Viewer</span>
              <span class="cred-info">Read-only public access</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
    styles: [`
    .login-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: var(--space-lg);
      position: relative;
      overflow: hidden;
    }

    .bg-effects {
      position: absolute;
      inset: 0;
      overflow: hidden;
      z-index: 0;
    }

    .gradient-orb {
      position: absolute;
      border-radius: 50%;
      filter: blur(80px);
      opacity: 0.4;
    }

    .orb-1 {
      width: 400px;
      height: 400px;
      background: linear-gradient(135deg, #3b82f6, #8b5cf6);
      top: -100px;
      right: -100px;
      animation: float 8s ease-in-out infinite;
    }

    .orb-2 {
      width: 300px;
      height: 300px;
      background: linear-gradient(135deg, #10b981, #3b82f6);
      bottom: -50px;
      left: -50px;
      animation: float 10s ease-in-out infinite reverse;
    }

    .orb-3 {
      width: 200px;
      height: 200px;
      background: linear-gradient(135deg, #f59e0b, #ef4444);
      top: 50%;
      left: 50%;
      animation: float 12s ease-in-out infinite;
    }

    @keyframes float {
      0%, 100% { transform: translateY(0) rotate(0deg); }
      50% { transform: translateY(-30px) rotate(5deg); }
    }

    .login-container {
      width: 100%;
      max-width: 420px;
      background: rgba(30, 41, 59, 0.8);
      backdrop-filter: blur(20px);
      border: 1px solid var(--border-dark);
      border-radius: var(--radius-xl);
      padding: var(--space-2xl);
      position: relative;
      z-index: 1;
      box-shadow: 
        0 25px 50px -12px rgba(0, 0, 0, 0.5),
        0 0 0 1px rgba(255, 255, 255, 0.05) inset;
    }

    .login-header {
      text-align: center;
      margin-bottom: var(--space-xl);
    }

    .logo {
      width: 64px;
      height: 64px;
      margin: 0 auto var(--space-lg);
      background: linear-gradient(135deg, var(--primary-500), var(--primary-600));
      border-radius: var(--radius-lg);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      box-shadow: 0 0 30px rgba(59, 130, 246, 0.4);
    }

    .logo svg {
      width: 32px;
      height: 32px;
    }

    .login-header h1 {
      font-size: 1.75rem;
      margin-bottom: var(--space-xs);
    }

    .subtitle {
      color: var(--gray-400);
      font-size: 0.875rem;
    }

    .login-form {
      margin-bottom: var(--space-xl);
    }

    .demo-credentials {
      border-top: 1px solid var(--border-dark);
      padding-top: var(--space-lg);
    }

    .demo-credentials h4 {
      font-size: 0.875rem;
      color: var(--gray-400);
      margin-bottom: var(--space-md);
      text-align: center;
    }

    .credential-cards {
      display: flex;
      flex-direction: column;
      gap: var(--space-sm);
    }

    .credential-card {
      display: flex;
      align-items: center;
      gap: var(--space-md);
      padding: var(--space-md);
      background: var(--bg-dark);
      border: 1px solid var(--border-dark);
      border-radius: var(--radius-md);
      cursor: pointer;
      transition: all var(--transition-fast);
      text-align: left;
      width: 100%;
    }

    .credential-card:hover {
      border-color: var(--primary-500);
      background: rgba(59, 130, 246, 0.1);
    }

    .cred-info {
      color: var(--gray-400);
      font-size: 0.75rem;
    }
  `]
})
export class LoginComponent {
    username = '';
    password = '';
    isLoading = signal(false);
    error = signal<string | null>(null);

    constructor(
        private authService: AuthService,
        private router: Router
    ) { }

    fillCredentials(username: string, password: string): void {
        this.username = username;
        this.password = password;
    }

    onLogin(): void {
        if (!this.username || !this.password) {
            this.error.set('Please enter username and password');
            return;
        }

        this.isLoading.set(true);
        this.error.set(null);

        this.authService.login({ username: this.username, password: this.password }).subscribe({
            next: () => {
                this.router.navigate(['/dashboard']);
            },
            error: (err) => {
                this.isLoading.set(false);
                this.error.set(err.error?.message || 'Invalid credentials');
            }
        });
    }
}
