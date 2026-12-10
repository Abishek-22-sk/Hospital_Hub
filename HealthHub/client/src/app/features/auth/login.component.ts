import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';

@Component({ selector: 'app-login', standalone: true, imports: [ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatSnackBarModule], template: `
  <main class="login-page"><mat-card class="login-card"><mat-card-header><mat-card-title>Hospital Hub</mat-card-title><mat-card-subtitle>Sign in to manage care</mat-card-subtitle></mat-card-header>
    <form [formGroup]="form" (ngSubmit)="submit()"><mat-card-content>
      <mat-form-field appearance="outline"><mat-label>Username</mat-label><input matInput formControlName="userName" autocomplete="username"><mat-error>Enter your username</mat-error></mat-form-field>
      <mat-form-field appearance="outline"><mat-label>Password</mat-label><input matInput type="password" formControlName="password" autocomplete="current-password"><mat-error>Enter your password</mat-error></mat-form-field>
    </mat-card-content><mat-card-actions><button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || loading">{{ loading ? 'Signing in…' : 'Sign in' }}</button></mat-card-actions></form>
  </mat-card></main>`, styles: [`.login-page{min-height:100vh;display:grid;place-items:center;padding:24px;background:linear-gradient(135deg,#edf3ff,#f8f9fc)}.login-card{width:min(420px,100%);padding:20px}.login-card mat-card-content{display:grid;gap:8px;margin-top:24px}.login-card mat-form-field{width:100%}.login-card mat-card-actions{justify-content:flex-end;padding:0 16px 12px}`] })
export class LoginComponent {
  private readonly fb = inject(FormBuilder); private readonly auth = inject(AuthService); private readonly router = inject(Router); private readonly snack = inject(MatSnackBar);
  readonly form = this.fb.nonNullable.group({ userName: ['', Validators.required], password: ['', [Validators.required, Validators.minLength(8)]] });
  loading = false;
  submit(): void {
    if (this.form.invalid) return;
    this.loading = true;
    this.auth.login(this.form.controls.userName.value, this.form.controls.password.value).pipe(finalize(() => this.loading = false)).subscribe({
      next: () => void this.router.navigate(['/dashboard']), error: () => this.snack.open('Username or password is incorrect', 'Dismiss', { duration: 3500 })
    });
  }
}
