import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule],
  template: `
    <main class="login-page">
      <section class="brand-panel">
        <div class="brand">
          <span class="brand-icon"><mat-icon aria-hidden="true">local_hospital</mat-icon></span>
          <strong>Hospital Hub</strong>
        </div>
        <div class="brand-copy">
          <span>CARE, CONNECTED.</span>
          <h1>Better care starts with a clearer view.</h1>
          <p>Bring your clinical team, patient workflows, pharmacy, and billing together in one calm, secure workspace.</p>
        </div>
        <small>Healthcare operations, thoughtfully organized.</small>
      </section>
      <section class="form-side">
        <mat-card class="login-card">
          <div class="card-head">
            <span class="eyebrow">STAFF PORTAL</span>
            <h1>Welcome back</h1>
            <p>Sign in to continue to your workspace</p>
          </div>
          <form [formGroup]="form" (ngSubmit)="submit()">
            <mat-form-field appearance="outline">
              <mat-label>Username</mat-label>
              <mat-icon matPrefix aria-hidden="true">person_outline</mat-icon>
              <input matInput formControlName="userName" autocomplete="username">
              <mat-error>Enter your username</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Password</mat-label>
              <mat-icon matPrefix aria-hidden="true">lock_outline</mat-icon>
              <input matInput [type]="hidePassword() ? 'password' : 'text'" formControlName="password" autocomplete="current-password">
              <button mat-icon-button matSuffix type="button" (click)="hidePassword.set(!hidePassword())" [attr.aria-label]="hidePassword() ? 'Show password' : 'Hide password'">
                <mat-icon>{{ hidePassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              <mat-error>Enter your password</mat-error>
            </mat-form-field>
            <button mat-flat-button color="primary" type="submit" class="submit-btn" [disabled]="form.invalid || loading()">
              {{ loading() ? 'Signing in…' : 'Sign in' }}
            </button>
          </form>
        </mat-card>
      </section>
    </main>
  `,
  styles: [`
    .login-page{min-height:100vh;display:grid;grid-template-columns:minmax(320px,1.05fr) minmax(400px,1fr);background:var(--background)}
    .brand-panel{padding:52px clamp(32px,7vw,100px);display:flex;flex-direction:column;justify-content:space-between;color:#fff;background:radial-gradient(circle at 82% 18%,rgba(107,226,191,.34),transparent 34%),linear-gradient(145deg,#0b3540,#116667 60%,#1fa38a)}
    .brand{display:flex;align-items:center;gap:12px;font-size:18px}
    .brand-icon{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,.18);backdrop-filter:blur(6px)}
    .brand-copy{max-width:480px}
    .brand-copy>span{font-size:11px;letter-spacing:.2em;color:#a8ead9;font-weight:700}
    .brand-copy h1{font-size:clamp(34px,4vw,52px);line-height:1.08;letter-spacing:-.04em;margin:16px 0;color:#fff}
    .brand-copy p{font-size:16px;line-height:1.68;color:#d6f1ed}
    .brand-panel small{color:#bfe3df}
    .form-side{display:grid;place-items:center;padding:32px}
    .login-card{width:min(430px,100%);padding:34px 32px!important}
    .card-head{margin-bottom:24px}
    .card-head h1{font-size:28px;letter-spacing:-.03em;color:var(--ink);margin:8px 0 6px}
    .card-head p{margin:0;color:var(--muted);font-size:14px}
    form{display:grid;gap:10px}
    mat-form-field{width:100%}
    .submit-btn{width:100%;height:48px;margin-top:6px;font-size:15px}
    @media(max-width:840px){.login-page{grid-template-columns:1fr}.brand-panel{min-height:260px;padding:28px}.brand-copy{margin:28px 0 18px}.brand-copy h1{font-size:32px}.brand-panel small{display:none}}
  `]
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notices = inject(NotificationService);

  readonly form = this.fb.nonNullable.group({
    userName: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(8)]]
  });
  readonly loading = signal(false);
  readonly hidePassword = signal(true);

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.auth.login(this.form.controls.userName.value, this.form.controls.password.value)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => void this.router.navigate(['/dashboard']),
        error: () => this.notices.error('Username or password is incorrect')
      });
  }
}
