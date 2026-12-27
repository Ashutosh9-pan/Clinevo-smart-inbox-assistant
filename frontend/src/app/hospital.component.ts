import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, Input, inject } from '@angular/core';

import { HospitalStore } from './hospital-item.component';

@Component({
  selector: 'app-hospital',
  standalone: true,
  imports: [CommonModule],
  template: `
  <section class="card hero">
    <h2>🏥 Hospital Tools</h2>
    <p class="muted">Demo only, use fake data. Verify every result with a doctor.</p>
    <textarea #t rows="6" placeholder="Paste email or report text here"></textarea>
    <div class="row">
      <button class="primary" (click)="send(undefined, t.value)" [disabled]="busy">{{ busy ? 'Checking…' : 'Analyze text' }}</button>
      <label class="upload">+ Upload PDF<input type="file" accept=".pdf" #f hidden [disabled]="busy" (change)="send(f.files?.[0]); f.value=''"></label>
    </div>
    <p class="bad" *ngIf="error">{{ error }}</p>
  </section>

  <div class="grid" *ngIf="r">
    <section class="card">
      <h3>🏷️ Department</h3>
      <span class="chip" *ngFor="let d of r.departments">{{ d }}</span>
    </section>
    <section class="card">
      <h3>🧪 Lab values</h3>
      <p class="muted" *ngIf="!r.labs.length">No supported lab value could be read. This does not mean the report is normal.</p>
      <p class="line" *ngFor="let l of r.labs" [class.bad]="l.status !== 'NOT FLAGGED'">
        {{ l.test }}: {{ l.value }} {{ l.unit }} <span *ngIf="l.range">(range {{ l.range }})</span> — <b>{{ l.status }}</b>
      </p>
    </section>
    <section class="card" *ngIf="r.claim">
      <h3>🛡️ Insurance / TPA checklist</h3>
      <p class="line" *ngFor="let c of r.claim | keyvalue">{{ c.value ? '✅' : '❌' }} {{ c.key }}</p>
    </section>
    <section class="card" *ngIf="r.discharge">
      <h3>📋 Discharge summary</h3>
      <p class="line">Diagnosis: <b>{{ r.discharge.diagnosis || 'Not found' }}</b></p>
      <p class="line">Medicines (first line only): <b>{{ r.discharge.medicines || 'Not found' }}</b></p>
      <p class="line">Follow-up: <b>{{ r.discharge.followUp || 'Not found' }}</b></p>
    </section>
  </div>

  <div class="grid">
    <section class="card">
      <h3>📅 Appointment requests</h3>
      <div class="row form">
        <input #ap placeholder="Patient name"><input #ad placeholder="Doctor name"><input #at type="date" [min]="today">
        <button type="button" class="primary" (click)="addAppointment(ap, ad, at)">Add appointment</button>
      </div>
      <p class="muted" *ngIf="!allAppointments.length">No appointments yet.</p>
      <p class="line" *ngFor="let a of allAppointments">{{ a.patient || 'Unknown' }} · {{ a.doctor || 'Doctor not stated' }} · {{ a.date || 'Date not stated' }}
        <button type="button" class="x" *ngIf="appointments.includes(a)" (click)="remove('appointments', a)">✕</button></p>
    </section>
    <section class="card">
      <h3>⏰ Follow-up reminders</h3>
      <div class="row form">
        <input #fp placeholder="Patient name"><input #fd type="date">
        <button type="button" class="primary" (click)="addReminder(fp, fd)">Add reminder</button>
      </div>
      <p class="muted" *ngIf="!allFollowUps.length">No reminders yet.</p>
      <p class="line" *ngFor="let x of allFollowUps" [class.bad]="x.date <= today">{{ x.date }} · {{ x.patient || 'Unknown' }} <b *ngIf="x.date <= today">DUE</b>
        <button type="button" class="x" *ngIf="followUps.includes(x)" (click)="remove('followUps', x)">✕</button></p>
    </section>
  </div>
  <button class="upload" (click)="clear()">Clear my entries</button>`,
  styles: [`
  .card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:22px;box-shadow:0 6px 20px rgba(15,23,42,.05);color:#1e293b}
  .hero{border-left:4px solid #4f46e5;margin-bottom:18px}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:18px;margin-bottom:18px}
  h2,h3{margin:0 0 10px}.muted{color:#64748b}
  textarea{box-sizing:border-box;width:100%;padding:12px;border:1px solid #cbd5e1;border-radius:10px;font:inherit}
  .row{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}
  .primary,.upload{padding:11px 18px;border-radius:10px;font-weight:700;cursor:pointer}
  .primary{border:0;background:#2563eb;color:#fff}.upload{border:1px solid #cbd5e1;background:#fff;color:#2563eb}
  .chip{display:inline-block;margin:0 8px 8px 0;padding:6px 14px;border-radius:999px;background:#eef2ff;color:#4338ca;font-weight:700}
  .line{margin:0 0 8px;padding:10px 12px;border-radius:10px;background:#f8fafc}
  .form{margin:0 0 12px}.form input{flex:1;min-width:130px;padding:10px;border:1px solid #cbd5e1;border-radius:10px;font:inherit}
  .x{float:right;border:0;background:none;color:#64748b;cursor:pointer}
  .bad{color:#b91c1c}.line.bad{background:#fef2f2;font-weight:600}`]
})
export class HospitalComponent {
  @Input() items: any[] = [];
  private store = inject(HospitalStore);
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);
  private url = (location.port === '4200' ? 'http://localhost:8080' : '') + '/api/hospital';
  r: any = null;
  busy = false;
  error = '';
  today = new Date().toLocaleDateString('en-CA');
  appointments: any[] = this.load('appointments');
  followUps: any[] = this.load('followUps');

  private merge(manual: any[], key: 'appointment' | 'followUp') {
    const found = this.items.map(i => this.store.results()[i.id]?.[key]).filter(Boolean);
    return [...new Map([...manual, ...found].map(x => [JSON.stringify(x), x])).values()];
  }

  get allAppointments() { return this.merge(this.appointments, 'appointment'); }

  get allFollowUps() { return this.merge(this.followUps, 'followUp').sort((a, b) => a.date.localeCompare(b.date)); }

  addAppointment(patient: HTMLInputElement, doctor: HTMLInputElement, date: HTMLInputElement) {
    this.error = '';
    if (!patient.value.trim() || !doctor.value.trim() || !date.value) { alert('Fill patient, doctor and date.'); return; }
    this.appointments = this.save('appointments', this.appointments,
      { patient: patient.value.trim(), doctor: doctor.value.trim(), date: date.value });
    patient.value = doctor.value = date.value = '';
  }

  addReminder(patient: HTMLInputElement, date: HTMLInputElement) {
    if (!patient.value.trim() || !date.value) { alert('Fill patient and date.'); return; }
    this.followUps = this.save('followUps', this.followUps, { patient: patient.value.trim(), date: date.value });
    patient.value = date.value = '';
  }

  remove(key: 'appointments' | 'followUps', item: any) {
    this[key] = this[key].filter(x => x !== item);
    try { localStorage.setItem(key, JSON.stringify(this[key])); } catch {}
  }

  send(file?: File, text = '') {
    if (!file && !text.trim()) return;
    const data = new FormData();
    if (file) data.append('file', file); else data.append('text', text);
    this.busy = true; this.error = ''; this.r = null;
    this.http.post<any>(this.url, data).subscribe({
      next: r => {
        this.r = r; this.busy = false;
        if (r.appointment) this.appointments = this.save('appointments', this.appointments, r.appointment);
        if (r.followUp) this.followUps = this.save('followUps', this.followUps, r.followUp)
          .sort((a, b) => a.date.localeCompare(b.date));
        this.cdr.detectChanges();
      },
      error: () => { this.busy = false; this.error = 'Could not analyze. Please try again.'; this.cdr.detectChanges(); }
    });
  }

  clear() {
    this.appointments = []; this.followUps = [];
    try { localStorage.removeItem('appointments'); localStorage.removeItem('followUps'); } catch {}
  }

  private load(key: string): any[] {
    try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
  }

  private save(key: string, list: any[], item: any) {
    const next = list.some(x => JSON.stringify(x) === JSON.stringify(item)) ? list : [...list, item];
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
    return next;
  }
}
