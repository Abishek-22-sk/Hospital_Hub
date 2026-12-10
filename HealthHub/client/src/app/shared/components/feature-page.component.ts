import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { environment } from '../../../environments/environment';
import { finalize } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';

@Component({ selector: 'app-feature-page', standalone: true, imports: [CommonModule, MatCardModule, MatProgressSpinnerModule, MatButtonModule], template: `
  <h1>{{ title }}</h1><p class="sub">{{ description }}</p>
  <mat-card class="panel">@if (loading) { <mat-spinner diameter="32" /> } @else if (error) { <p>{{ error }}</p><button mat-button (click)="load()">Retry</button> } @else {
    @if (rows.length) { @for (row of rows; track $index) { <pre>{{ row | json }}</pre> } } @else { <p>No records to show yet.</p> }
  }</mat-card>`, styles: [`h1{font-size:28px;margin:0 0 6px}.sub{color:#6a7894;margin:0 0 18px}.panel{padding:20px;border-radius:14px}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f7f8fb;padding:12px;border-radius:8px}`] })
export class FeaturePageComponent implements OnInit {
  private readonly http = inject(HttpClient); private readonly route = inject(ActivatedRoute); private readonly notices=inject(NotificationService);
  title = ''; description = ''; rows: unknown[] = []; loading = true; error = ''; private endpoint='';
  ngOnInit(): void {
    const data = this.route.snapshot.data;
    this.title = data['title']; this.description = data['description'];
    this.endpoint = data['endpoint'] as string ?? '';
    if (!this.endpoint) { this.loading = false; return; }
    this.load();
  }
  load():void{this.loading=true;this.error='';this.http.get<unknown>(`${environment.apiUrl}/${this.endpoint}`).pipe(finalize(()=>this.loading=false)).subscribe({next:value=>this.rows=Array.isArray(value)?value:((value as {items?:unknown[]})?.items??[value]),error:e=>{this.error=this.notices.errorMessage(e,'Could not load records.');this.notices.error(this.error);}});}
}
