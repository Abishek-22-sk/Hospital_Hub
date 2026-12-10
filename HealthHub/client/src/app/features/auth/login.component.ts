import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({ selector: 'app-login', standalone: true, imports: [ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule], template: `
  <main class="login-page"><section class="brand-panel"><div class="brand"><span class="brand-icon">✚</span><strong>Hospital Hub</strong></div><div class="brand-copy"><span>CARE, CONNECTED.</span><h1>Better care starts with a clearer view.</h1><p>Bring your clinical team and patient services together in one calm, secure workspace.</p></div><small>Healthcare operations, thoughtfully organized.</small></section><section class="form-side"><mat-card class="login-card"><mat-card-header><mat-card-title>Welcome back</mat-card-title><mat-card-subtitle>Sign in to continue to your workspace</mat-card-subtitle></mat-card-header>
    <form [formGroup]="form" (ngSubmit)="submit()"><mat-card-content>
      <mat-form-field appearance="outline"><mat-label>Username</mat-label><input matInput formControlName="userName" autocomplete="username"><mat-error>Enter your username</mat-error></mat-form-field>
      <mat-form-field appearance="outline"><mat-label>Password</mat-label><input matInput type="password" formControlName="password" autocomplete="current-password"><mat-error>Enter your password</mat-error></mat-form-field>
    </mat-card-content><mat-card-actions><button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || loading">{{ loading ? 'Signing in…' : 'Sign in' }}</button></mat-card-actions></form>
  </mat-card></section></main>`, styles: [`.login-page{min-height:100vh;display:grid;grid-template-columns:minmax(320px,1fr) minmax(420px,1fr);background:var(--surface)}.brand-panel{padding:48px clamp(32px,7vw,110px);display:flex;flex-direction:column;justify-content:space-between;color:#fff;background:radial-gradient(circle at 80% 18%,rgba(107,226,191,.38),transparent 30%),linear-gradient(145deg,#0d3d4a,#126f70 62%,#27a88f)}.brand{display:flex;align-items:center;gap:12px;font-size:17px}.brand-icon{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:rgba(255,255,255,.17);font-size:26px}.brand-copy{max-width:460px}.brand-copy>span{font-size:11px;letter-spacing:.2em;color:#a8ead9;font-weight:700}.brand-copy h1{font-size:clamp(34px,4vw,54px);line-height:1.1;letter-spacing:-.04em;margin:18px 0}.brand-copy p{font-size:16px;line-height:1.7;color:#d1eeea}.brand-panel small{color:#c5e5e1}.form-side{display:grid;place-items:center;padding:30px}.login-card{width:min(420px,100%);padding:20px;box-shadow:none!important}.login-card mat-card-title{font-size:28px;letter-spacing:-.03em;color:var(--ink)}.login-card mat-card-subtitle{margin-top:8px;color:var(--muted)}.login-card mat-card-content{display:grid;gap:8px;margin-top:28px}.login-card mat-form-field{width:100%}.login-card mat-card-actions{justify-content:stretch;padding:0 16px 12px}.login-card button{width:100%;height:48px}@media(max-width:800px){.login-page{grid-template-columns:1fr}.brand-panel{min-height:270px;padding:28px 30px}.brand-copy{margin:35px 0 20px}.brand-copy h1{font-size:34px}.brand-panel small{display:none}}`] })
export class LoginComponent {
  private readonly fb = inject(FormBuilder); private readonly auth = inject(AuthService); private readonly router = inject(Router); private readonly notices = inject(NotificationService);
  readonly form = this.fb.nonNullable.group({ userName: ['', Validators.required], password: ['', [Validators.required, Validators.minLength(8)]] });
  loading = false;
  submit(): void {
    if (this.form.invalid) return;
    this.loading = true;
    this.auth.login(this.form.controls.userName.value, this.form.controls.password.value).pipe(finalize(() => this.loading = false)).subscribe({
      next: () => void this.router.navigate(['/dashboard']), error: () => this.notices.error('Username or password is incorrect')
    });
  }
}
