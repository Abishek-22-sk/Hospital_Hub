import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';
import { NotificationKind, NotificationToastComponent } from '../../shared/components/notification-toast.component';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly snackBar = inject(MatSnackBar);

  success(message: string): void { this.show(message, 'success'); }
  error(message: string): void { this.show(message, 'error'); }
  warn(message: string): void { this.show(message, 'warn'); }

  errorMessage(error: unknown, fallback: string): string {
    if (error instanceof TimeoutError) return 'The request took longer than 30 seconds. Please retry.';
    if (error instanceof HttpErrorResponse && error.status === 0) return 'Could not reach the server. Check that the API is running and retry.';
    const payload = error instanceof HttpErrorResponse ? error.error : error;
    if (payload && typeof payload === 'object') {
      const problem = payload as { title?: unknown; detail?: unknown; errors?: Record<string, unknown> };
      const validation = problem.errors ? Object.values(problem.errors).flat().filter((item): item is string => typeof item === 'string') : [];
      if (validation.length) return validation.join(' ');
      if (typeof problem.detail === 'string' && problem.detail.trim()) return problem.detail;
      if (typeof problem.title === 'string' && problem.title.trim()) return problem.title;
    }
    return fallback;
  }

  private show(message: string, kind: NotificationKind): void {
    this.snackBar.openFromComponent(NotificationToastComponent, {
      data: { message, kind },
      duration: 3000,
      horizontalPosition: 'left',
      verticalPosition: 'top',
      panelClass: ['notification-panel', `notification-${kind}`]
    });
  }
}
