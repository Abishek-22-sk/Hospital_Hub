import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export type AccentName = 'Teal' | 'Blue' | 'Purple' | 'Green' | 'Orange' | 'Rose';
export interface HubSettings {
  theme: 'light' | 'dark' | 'system';
  accent: AccentName;
  fontSize: 'S' | 'M' | 'L';
  density: 'comfortable' | 'compact';
  sidebarCollapsed: boolean;
  dateFormat: string;
  timeFormat: '12h' | '24h';
  currency: string;
  language: string;
  hospital: { name: string; logo: string; address: string; phone: string; invoiceHeader: string; invoiceFooter: string };
}

interface AccentPreset {
  accent: string;
  lightStrong: string;
  lightMint: string;
  darkAccent: string;
  darkStrong: string;
  darkMint: string;
}

const presets: Record<AccentName, AccentPreset> = {
  Teal:   { accent: '#168c78', lightStrong: '#0d5c55', lightMint: '#ddf5ed', darkAccent: '#3dd4b7', darkStrong: '#5ce0c5', darkMint: '#163838' },
  Blue:   { accent: '#2f6fed', lightStrong: '#1d4ea8', lightMint: '#e3ecff', darkAccent: '#6ea1ff', darkStrong: '#8ab4ff', darkMint: '#182b4d' },
  Purple: { accent: '#754fc9', lightStrong: '#52349c', lightMint: '#eee7ff', darkAccent: '#a98bff', darkStrong: '#bfa8ff', darkMint: '#2a2048' },
  Green:  { accent: '#2c8a56', lightStrong: '#1c5e3a', lightMint: '#dff3e6', darkAccent: '#56d18c', darkStrong: '#76de9f', darkMint: '#163626' },
  Orange: { accent: '#d9731f', lightStrong: '#a14e0b', lightMint: '#ffefe0', darkAccent: '#ffa257', darkStrong: '#ffb87a', darkMint: '#3d2514' },
  Rose:   { accent: '#c9456b', lightStrong: '#8f2747', lightMint: '#ffe6ee', darkAccent: '#ff7fa3', darkStrong: '#ff9cb8', darkMint: '#3d1927' }
};

export const defaultHubSettings: HubSettings = {
  theme: 'system',
  accent: 'Teal',
  fontSize: 'M',
  density: 'comfortable',
  sidebarCollapsed: false,
  dateFormat: 'dd/MM/yyyy',
  timeFormat: '12h',
  currency: 'INR',
  language: 'en',
  hospital: { name: 'Hospital Hub', logo: '', address: '', phone: '', invoiceHeader: '', invoiceFooter: '' }
};

const storageKey = 'hospitalHub.settings';

function applySettingsToDom(settings: Partial<HubSettings>): void {
  const root = document.documentElement;
  const theme = settings.theme ?? 'system';
  const dark = theme === 'dark' || (theme === 'system' && typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset['theme'] = dark ? 'dark' : 'light';
  root.classList.toggle('theme-dark', dark);
  const preset = presets[settings.accent ?? 'Teal'] ?? presets.Teal;
  root.style.setProperty('--accent', dark ? preset.darkAccent : preset.accent);
  root.style.setProperty('--accent-strong', dark ? preset.darkStrong : preset.lightStrong);
  root.style.setProperty('--teal-strong', dark ? preset.darkStrong : preset.lightStrong);
  root.style.setProperty('--mint', dark ? preset.darkMint : preset.lightMint);
  root.style.setProperty('--active-bg', dark ? preset.darkMint : preset.lightMint);
  root.dataset['density'] = settings.density ?? 'comfortable';
  root.dataset['fontSize'] = settings.fontSize ?? 'M';
}

export function applyInitialTheme(): void {
  try {
    const settings = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Partial<HubSettings>;
    applySettingsToDom(settings);
  } catch {
    applySettingsToDom(defaultHubSettings);
  }
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly http = inject(HttpClient);
  private readonly state = signal<HubSettings>({ ...defaultHubSettings, hospital: { ...defaultHubSettings.hospital } });
  readonly settingsSignal = this.state.asReadonly();
  get settings(): HubSettings { return this.state(); }
  set settings(value: HubSettings) { this.state.set(value); }

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Partial<HubSettings>;
      const merged: HubSettings = {
        ...defaultHubSettings,
        ...saved,
        hospital: { ...defaultHubSettings.hospital, ...saved.hospital }
      };
      this.state.set(merged);
    } catch {}
    applyInitialTheme();
    if (typeof matchMedia === 'function') {
      matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (this.state().theme === 'system') this.apply(this.state());
      });
    }
  }

  load() {
    return this.http.get<{ settings: Partial<HubSettings> }>(`${environment.apiUrl}/settings/me`);
  }

  save(settings: HubSettings) {
    this.apply(settings);
    return this.http.put<void>(`${environment.apiUrl}/settings/me`, { settings });
  }

  apply(settings: HubSettings): void {
    this.state.set(settings);
    localStorage.setItem(storageKey, JSON.stringify(settings));
    applySettingsToDom(settings);
  }
}
