import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { MAT_SNACK_BAR_DATA } from '@angular/material/snack-bar';
import { MatIconModule } from '@angular/material/icon';

export type NotificationKind = 'success' | 'error' | 'warn';
export interface NotificationToastData { message: string; kind: NotificationKind; }

@Component({
  selector: 'app-notification-toast',
  host: { class: 'notification-toast' },
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<mat-icon aria-hidden="true">{{ icon }}</mat-icon><span>{{ data.message }}</span>`,
  styles: [`:host{display:flex;align-items:center;gap:12px;font:500 14px/1.4 Inter,Arial,sans-serif}:host mat-icon{flex:none}`]
})
export class NotificationToastComponent {
  constructor(@Inject(MAT_SNACK_BAR_DATA) readonly data: NotificationToastData) {}
  get icon(): string { return this.data.kind === 'success' ? 'check_circle' : this.data.kind === 'error' ? 'error_outline' : 'warning_amber'; }
}
