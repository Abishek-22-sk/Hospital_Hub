import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { AccentName, defaultHubSettings, HubSettings, ThemeService } from '../../core/services/theme.service';
import { environment } from '../../../environments/environment';

function optionalMinLength(min: number) {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = String(control.value ?? '');
    if (!val) return null;
    return val.trim().length < min ? { minlength: { requiredLength: min, actualLength: val.length } } : null;
  };
}

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatTabsModule],
  template: `
    <header class="page-heading">
      <div>
        <span class="eyebrow">WORKSPACE</span>
        <h1>Settings</h1>
        <p>Personalize the workspace and manage your account.</p>
      </div>
    </header>
    <mat-card class="settings-card">
      <mat-tab-group animationDuration="180ms">
        <mat-tab label="Appearance">
          <section class="tab-body">
            <h2>Appearance</h2>
            <p>Changes preview instantly and save to your account.</p>
            <div class="field">
              <label>Color mode</label>
              <div class="choice-row">
                @for (mode of modes; track mode) {
                  <button type="button" mat-stroked-button [class.selected]="settings().theme === mode" (click)="patch('theme', mode)">{{ mode | titlecase }}</button>
                }
              </div>
            </div>
            <div class="field">
              <label>Accent color</label>
              <div class="swatches">
                @for (color of accents; track color) {
                  <button type="button" class="swatch" [class.selected]="settings().accent === color" [style.background]="accentColor(color)" [attr.aria-label]="color" [title]="color" (click)="patch('accent', color)"></button>
                }
              </div>
              <small class="muted-label">{{ settings().accent }}</small>
            </div>
            <div class="two-col">
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Font size</mat-label>
                <mat-select [value]="settings().fontSize" (selectionChange)="patch('fontSize', $event.value)">
                  <mat-option value="S">Small (S)</mat-option>
                  <mat-option value="M">Medium (M)</mat-option>
                  <mat-option value="L">Large (L)</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Density</mat-label>
                <mat-select [value]="settings().density" (selectionChange)="patch('density', $event.value)">
                  <mat-option value="comfortable">Comfortable</mat-option>
                  <mat-option value="compact">Compact</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Default sidebar</mat-label>
                <mat-select [value]="settings().sidebarCollapsed" (selectionChange)="patch('sidebarCollapsed', $event.value)">
                  <mat-option [value]="false">Expanded</mat-option>
                  <mat-option [value]="true">Collapsed</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
            <div class="preview">
              <span class="preview-dot"></span>
              <div><strong>Live preview</strong><p>Hospital Hub care workspace</p></div>
              <button type="button" mat-flat-button color="primary">Primary action</button>
            </div>
            <div class="tab-actions">
              <button mat-flat-button color="primary" (click)="saveSettings()" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Save appearance' }}</button>
            </div>
          </section>
        </mat-tab>

        <mat-tab label="Profile">
          <section class="tab-body">
            <h2>Your profile</h2>
            <p>Update your display name, profile photo, or password.</p>
            <div class="upload-card">
              @if (avatar()) {
                <img [src]="avatar()" alt="Profile avatar">
              } @else {
                <span class="avatar-placeholder"><mat-icon aria-hidden="true">person</mat-icon></span>
              }
              <div class="upload-meta">
                <strong>Profile photo</strong>
                <small>PNG, JPG or WebP up to 2 MB</small>
                <div class="upload-actions">
                  <label class="file-btn">
                    <mat-icon aria-hidden="true">upload</mat-icon>
                    <span>Choose image</span>
                    <input type="file" accept="image/*" (change)="readAvatar($event)">
                  </label>
                  @if (avatar()) {
                    <button type="button" mat-button color="warn" (click)="avatar.set('')">Remove</button>
                  }
                </div>
              </div>
            </div>
            <form [formGroup]="profile" (ngSubmit)="saveProfile()">
              <mat-form-field appearance="outline" class="wide">
                <mat-label>Display name *</mat-label>
                <input matInput formControlName="displayName">
                <mat-error>Enter a display name.</mat-error>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Current password</mat-label>
                <input matInput type="password" formControlName="currentPassword" autocomplete="current-password">
                <mat-hint>Required only when setting a new password</mat-hint>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>New password (optional)</mat-label>
                <input matInput type="password" formControlName="newPassword" autocomplete="new-password">
                <mat-hint>Leave blank to keep current password (min 12 chars)</mat-hint>
                <mat-error>New password must be at least 12 characters.</mat-error>
              </mat-form-field>
              <div class="tab-actions wide">
                <button mat-flat-button color="primary" type="submit" [disabled]="profile.invalid || saving()">
                  {{ saving() ? 'Saving…' : 'Save profile' }}
                </button>
              </div>
            </form>
          </section>
        </mat-tab>

        <mat-tab label="Hospital" [disabled]="!isAdmin">
          <section class="tab-body">
            <h2>Hospital details</h2>
            <p>These fields are available to administrators and appear on printed invoices.</p>
            <form [formGroup]="hospital">
              <mat-form-field appearance="outline"><mat-label>Hospital name</mat-label><input matInput formControlName="name"></mat-form-field>
              <mat-form-field appearance="outline"><mat-label>Logo URL</mat-label><input matInput formControlName="logo"></mat-form-field>
              <mat-form-field appearance="outline"><mat-label>Address</mat-label><input matInput formControlName="address"></mat-form-field>
              <mat-form-field appearance="outline"><mat-label>Phone</mat-label><input matInput formControlName="phone"></mat-form-field>
              <mat-form-field appearance="outline"><mat-label>Invoice header</mat-label><textarea matInput rows="2" formControlName="invoiceHeader"></textarea></mat-form-field>
              <mat-form-field appearance="outline"><mat-label>Invoice footer</mat-label><textarea matInput rows="2" formControlName="invoiceFooter"></textarea></mat-form-field>
            </form>
            <div class="tab-actions">
              <button mat-flat-button color="primary" (click)="saveSettings()" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Save hospital details' }}</button>
            </div>
          </section>
        </mat-tab>

        <mat-tab label="Preferences">
          <section class="tab-body">
            <h2>Regional preferences</h2>
            <p>Configure date, time, currency, and language formatting.</p>
            <div class="two-col">
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Date format</mat-label>
                <mat-select [value]="settings().dateFormat" (selectionChange)="patch('dateFormat', $event.value)">
                  <mat-option value="dd/MM/yyyy">DD/MM/YYYY</mat-option>
                  <mat-option value="MM/dd/yyyy">MM/DD/YYYY</mat-option>
                  <mat-option value="yyyy-MM-dd">YYYY-MM-DD</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Time format</mat-label>
                <mat-select [value]="settings().timeFormat" (selectionChange)="patch('timeFormat', $event.value)">
                  <mat-option value="12h">12 hour</mat-option>
                  <mat-option value="24h">24 hour</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Currency</mat-label>
                <mat-select [value]="settings().currency" (selectionChange)="patch('currency', $event.value)">
                  <mat-option value="INR">INR</mat-option>
                  <mat-option value="USD">USD</mat-option>
                  <mat-option value="EUR">EUR</mat-option>
                  <mat-option value="GBP">GBP</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Language</mat-label>
                <mat-select [value]="settings().language" (selectionChange)="patch('language', $event.value)">
                  <mat-option value="en">English</mat-option>
                  <mat-option value="hi">हिन्दी</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
            <div class="tab-actions">
              <button mat-flat-button color="primary" (click)="saveSettings()" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Save preferences' }}</button>
            </div>
          </section>
        </mat-tab>
      </mat-tab-group>
    </mat-card>
  `,
  styles: [`
    h1{margin:6px 0 4px;color:var(--ink);font-size:30px;letter-spacing:-.03em}
    .page-heading p,.tab-body>p{margin:0 0 20px;color:var(--muted);font-size:14px}
    .settings-card{overflow:hidden;padding:0!important}
    .tab-body{padding:28px;max-width:860px}
    .tab-body h2{font-size:19px;color:var(--ink);margin:0 0 6px}
    .field{margin:20px 0;display:grid;gap:10px}
    .field>label{font-size:13px;font-weight:600;color:var(--ink)}
    .muted-label{color:var(--muted);font-size:12px}
    .choice-row,.swatches{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
    .choice-row button.selected{outline:2px solid var(--accent-strong);outline-offset:1px}
    .swatch{width:34px;height:34px;border:2px solid var(--surface);border-radius:50%;box-shadow:0 0 0 1px var(--border);cursor:pointer}
    .swatch.selected{outline:2px solid var(--accent-strong);outline-offset:2px}
    .two-col{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:20px 0}
    .two-col mat-form-field{width:100%}
    .preview{display:flex;align-items:center;gap:14px;padding:18px;border:1px solid var(--border);border-radius:14px;background:color-mix(in srgb,var(--surface),var(--mint) 32%);margin:22px 0}
    .preview-dot{width:40px;height:40px;border-radius:12px;background:var(--accent-strong);flex:none}
    .preview div{flex:1}
    .preview strong{color:var(--ink)}
    .preview p{margin:3px 0 0;color:var(--muted);font-size:12px}
    .tab-body form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 18px}
    .tab-body form mat-form-field{width:100%}
    .wide{grid-column:span 2}
    .upload-card{display:flex;align-items:center;gap:18px;padding:18px;border:1px solid var(--border);border-radius:14px;background:var(--surface-subtle);margin:0 0 22px}
    .upload-card img,.avatar-placeholder{width:68px;height:68px;border-radius:50%;object-fit:cover;background:var(--mint);display:grid;place-items:center;color:var(--teal-strong);flex:none;border:2px solid var(--border)}
    .upload-meta{display:grid;gap:4px}
    .upload-meta strong{color:var(--ink);font-size:14px}
    .upload-meta small{color:var(--muted);font-size:12px}
    .upload-actions{display:flex;align-items:center;gap:8px;margin-top:6px}
    .file-btn{position:relative;overflow:hidden;display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:10px;border:1px solid var(--border-strong);background:var(--surface);color:var(--ink);font-size:13px;font-weight:600;cursor:pointer}
    .file-btn mat-icon{font-size:17px;width:17px;height:17px;color:var(--accent-strong)}
    .file-btn input{position:absolute;inset:0;opacity:0;cursor:pointer}
    .tab-actions{display:flex;justify-content:flex-end;margin-top:10px}
    @media(max-width:650px){.tab-body{padding:18px}.two-col,.tab-body form{grid-template-columns:1fr}.wide{grid-column:auto}.preview{align-items:flex-start;flex-wrap:wrap}.preview button{width:100%}.upload-card{flex-direction:column;align-items:flex-start}}
  `]
})
export class SettingsComponent {
  private readonly fb = inject(FormBuilder);
  private readonly themeService = inject(ThemeService);
  private readonly http = inject(HttpClient);
  private readonly notices = inject(NotificationService);
  private readonly auth = inject(AuthService);

  readonly accents: AccentName[] = ['Teal', 'Blue', 'Purple', 'Green', 'Orange', 'Rose'];
  readonly modes = ['light', 'dark', 'system'] as const;
  readonly settings = signal<HubSettings>({ ...defaultHubSettings, hospital: { ...defaultHubSettings.hospital } });
  readonly avatar = signal('');
  readonly saving = signal(false);
  readonly isAdmin = this.auth.roles().includes('Admin');

  readonly profile = this.fb.nonNullable.group({
    displayName: [this.auth.userName() || '', Validators.required],
    currentPassword: [''],
    newPassword: ['', [optionalMinLength(12)]]
  });

  readonly hospital = this.fb.nonNullable.group({
    name: ['Hospital Hub'],
    logo: [''],
    address: [''],
    phone: [''],
    invoiceHeader: [''],
    invoiceFooter: ['']
  });

  constructor() {
    this.themeService.load().subscribe({
      next: r => {
        const merged: HubSettings = {
          ...defaultHubSettings,
          ...r.settings,
          hospital: { ...defaultHubSettings.hospital, ...r.settings.hospital }
        };
        this.settings.set(merged);
        this.themeService.apply(merged);
        this.hospital.patchValue(merged.hospital);
      },
      error: e => this.notices.error(this.notices.errorMessage(e, 'Could not load saved settings.'))
    });

    this.http.get<{ userName: string; displayName: string; avatarDataUrl: string | null }>(`${environment.apiUrl}/settings/profile`).subscribe({
      next: p => {
        this.profile.controls.displayName.setValue(p.displayName);
        this.avatar.set(p.avatarDataUrl ?? '');
        this.auth.updateProfileDisplay(p.displayName, p.avatarDataUrl ?? '');
      },
      error: e => this.notices.error(this.notices.errorMessage(e, 'Could not load profile.'))
    });
  }

  patch<K extends keyof HubSettings>(key: K, value: HubSettings[K]): void {
    const updated = { ...this.settings(), [key]: value };
    this.settings.set(updated);
    this.themeService.apply(updated);
  }

  accentColor(color: AccentName): string {
    return ({ Teal: '#168c78', Blue: '#2f6fed', Purple: '#754fc9', Green: '#2c8a56', Orange: '#d9731f', Rose: '#c9456b' })[color];
  }

  saveSettings(): void {
    const updated: HubSettings = { ...this.settings(), hospital: this.hospital.getRawValue() };
    this.settings.set(updated);
    this.saving.set(true);
    this.themeService.save(updated)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => this.notices.success('Settings saved successfully'),
        error: e => this.notices.error(this.notices.errorMessage(e, 'Could not save settings.'))
      });
  }

  saveProfile(): void {
    if (this.profile.invalid) { this.profile.markAllAsTouched(); return; }
    const raw = this.profile.getRawValue();
    const newPassword = raw.newPassword.trim() ? raw.newPassword : null;
    const currentPassword = newPassword ? raw.currentPassword : null;
    this.saving.set(true);
    this.http.put<void>(`${environment.apiUrl}/settings/profile`, {
      displayName: raw.displayName.trim(),
      currentPassword,
      newPassword,
      avatarDataUrl: this.avatar() || null
    })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.auth.updateProfileDisplay(raw.displayName.trim(), this.avatar());
          this.profile.patchValue({ currentPassword: '', newPassword: '' });
          this.notices.success('Profile saved successfully');
        },
        error: e => this.notices.error(this.notices.errorMessage(e, 'Could not save profile.'))
      });
  }

  readAvatar(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      this.notices.warn('Choose an image under 2 MB.');
      input.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => this.avatar.set(String(reader.result));
    reader.onerror = () => this.notices.error('Could not read the selected image.');
    reader.readAsDataURL(file);
  }
}
