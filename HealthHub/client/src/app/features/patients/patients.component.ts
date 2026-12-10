import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { Patient, PatientService } from './patient.service';

@Component({ selector: 'app-patients', standalone: true, imports: [CommonModule, ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatPaginatorModule, MatProgressSpinnerModule, MatSnackBarModule, MatTableModule], template: `
  <header class="heading"><div><h1>Patients</h1><p>Register and find patient records</p></div><button mat-flat-button color="primary" (click)="showForm = !showForm">{{ showForm ? 'Close form' : 'Register patient' }}</button></header>
  @if (showForm) { <mat-card class="form-card"><form [formGroup]="form" (ngSubmit)="save()">
    <mat-form-field appearance="outline"><mat-label>Full name</mat-label><input matInput formControlName="name"></mat-form-field>
    <mat-form-field appearance="outline"><mat-label>Gender</mat-label><input matInput formControlName="gender"></mat-form-field>
    <mat-form-field appearance="outline"><mat-label>Phone</mat-label><input matInput formControlName="phone"></mat-form-field>
    <mat-form-field appearance="outline"><mat-label>Email</mat-label><input matInput type="email" formControlName="email"></mat-form-field>
    <mat-form-field appearance="outline"><mat-label>Date of birth</mat-label><input matInput type="date" formControlName="dateOfBirth"></mat-form-field>
    <mat-form-field appearance="outline"><mat-label>Address</mat-label><input matInput formControlName="address"></mat-form-field>
    <button mat-flat-button color="primary" [disabled]="form.invalid || saving">Save patient</button>
  </form></mat-card> }
  <mat-card class="table-card"><mat-form-field appearance="outline" class="search"><mat-label>Search name, phone, or MRN</mat-label><input matInput [value]="search" (input)="searchChanged($event)"></mat-form-field>
    @if (loading) { <mat-spinner diameter="32" /> } @else {
      <table mat-table [dataSource]="patients">
        <ng-container matColumnDef="mrn"><th mat-header-cell *matHeaderCellDef><button mat-button (click)="sort('mrn')">MRN</button></th><td mat-cell *matCellDef="let row">{{ row.mrn }}</td></ng-container>
        <ng-container matColumnDef="name"><th mat-header-cell *matHeaderCellDef><button mat-button (click)="sort('name')">Name</button></th><td mat-cell *matCellDef="let row">{{ row.name }}</td></ng-container>
        <ng-container matColumnDef="phone"><th mat-header-cell *matHeaderCellDef><button mat-button (click)="sort('phone')">Phone</button></th><td mat-cell *matCellDef="let row">{{ row.phone }}</td></ng-container>
        <ng-container matColumnDef="gender"><th mat-header-cell *matHeaderCellDef>Gender</th><td mat-cell *matCellDef="let row">{{ row.gender }}</td></ng-container>
        <tr mat-header-row *matHeaderRowDef="columns"></tr><tr mat-row *matRowDef="let row; columns: columns"></tr>
      </table>
      @if (!patients.length) { <p class="empty">No matching patients found.</p> }
      <mat-paginator [length]="total" [pageSize]="10" [pageIndex]="page - 1" (page)="changePage($event)" />
    }
  </mat-card>`, styles: [`.heading{display:flex;align-items:center;justify-content:space-between;margin-bottom:18px}h1{font-size:28px;margin:0 0 6px}p{color:#6a7894;margin:0}.table-card,.form-card{padding:18px 22px;margin-bottom:18px;border-radius:14px}.search{width:min(420px,100%);display:block}.table-card table{width:100%;background:transparent}.empty{text-align:center;padding:22px}.form-card form{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:start}.form-card button{height:48px}@media(max-width:700px){.form-card form{grid-template-columns:1fr}.heading{align-items:flex-start;gap:12px;flex-direction:column}}`] })
export class PatientsComponent implements OnInit {
  private readonly service = inject(PatientService); private readonly fb = inject(FormBuilder); private readonly snack = inject(MatSnackBar);
  readonly columns = ['mrn', 'name', 'phone', 'gender']; patients: Patient[] = []; loading = true; saving = false; showForm = false; page = 1; total = 0; search = ''; sortBy = 'name'; descending = false; private timer?: ReturnType<typeof setTimeout>;
  readonly form = this.fb.nonNullable.group({ name: ['', Validators.required], gender: ['', Validators.required], phone: ['', Validators.required], email: [''], dateOfBirth: [''], address: [''] });
  ngOnInit(): void { this.load(); }
  load(): void { this.loading = true; this.service.list(this.search, this.page, this.sortBy, this.descending).subscribe({ next: result => { this.patients = result.items; this.total = result.totalCount; this.loading = false; }, error: () => { this.loading = false; this.snack.open('Could not load patients', 'Dismiss', { duration: 3000 }); } }); }
  sort(column: string): void { this.descending = this.sortBy === column ? !this.descending : false; this.sortBy = column; this.page = 1; this.load(); }
  searchChanged(event: Event): void { this.search = (event.target as HTMLInputElement).value; this.page = 1; clearTimeout(this.timer); this.timer = setTimeout(() => this.load(), 250); }
  changePage(event: PageEvent): void { this.page = event.pageIndex + 1; this.load(); }
  save(): void { if (this.form.invalid) return; this.saving = true; const value = this.form.getRawValue(); this.service.create({ ...value, email: value.email || null, dateOfBirth: value.dateOfBirth || null, address: value.address || null }).subscribe({ next: () => { this.saving = false; this.showForm = false; this.form.reset(); this.snack.open('Patient registered', 'Dismiss', { duration: 2500 }); this.load(); }, error: () => { this.saving = false; this.snack.open('Could not register patient', 'Dismiss', { duration: 3000 }); } }); }
}
