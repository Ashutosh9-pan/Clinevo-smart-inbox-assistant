import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, inject } from '@angular/core';
import { HospitalStore } from './hospital-item.component';

@Component({
  selector: 'app-hospital',
  standalone: true,
  imports: [CommonModule],
  template: `
  <section class="card hero">
    <h2>🏥 Hospital Dashboard</h2>
    <p class="muted">Fills itself from the {{ items.length }} Inbox item(s). Checked: {{ rows.length }}. Demo only, verify with a doctor.</p>
  </section>

  <div class="grid">
    <section class="card">
      <h3>🧪 Lab alerts</h3>
      <p class="muted" *ngIf="!alerts.length">No alert found. This does not mean reports are normal.</p>
      <p class="line bad" *ngFor="let a of alerts">{{ a.who }} · {{ a.test }} {{ a.value }} {{ a.unit }} — <b>{{ a.status }}</b></p>
    </section>
    <section class="card">
      <h3>🏷️ Department wise</h3>
      <p class="muted" *ngIf="!departments.length">No items yet.</p>
      <p class="line" *ngFor="let d of departments"><b>{{ d.name }} ({{ d.who.length }})</b><br>{{ d.who.join(', ') }}</p>
    </section>
    <section class="card">
      <h3>🛡️ Incomplete claims</h3>
      <p class="muted" *ngIf="!claims.length">No incomplete claim found.</p>
      <p class="line" *ngFor="let c of claims">{{ c.who }} · missing: {{ c.missing }}</p>
    </section>
    <section class="card">
      <h3>📋 Discharge summaries</h3>
      <p class="muted" *ngIf="!discharges.length">None yet.</p>
      <p class="line" *ngFor="let d of discharges">{{ d.who }} · {{ d.diagnosis || 'diagnosis not found' }} · {{ d.medicines || 'medicines not found' }}</p>
    </section>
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
export class HospitalComponent implements OnChanges {
  @Input() items: any[] = [];
  private store = inject(HospitalStore);
  today = new Date().toLocaleDateString('en-CA');
  appointments: any[] = this.load('appointments');
  followUps: any[] = this.load('followUps');

  ngOnChanges() { this.items.forEach(i => this.store.check(i)); }

  // Inbox items that have been checked, each with a readable name.
  get rows() {
    return this.items
      .map(i => ({ r: this.store.results()[i.id], i }))
      .filter(x => x.r && !x.r.failed)
      .map(x => ({ r: x.r, who: x.r.patient || x.i.attachmentName || x.i.subject }));
  }

  get alerts() {
    return this.rows.flatMap(x => x.r.labs.filter((l: any) => l.status !== 'NOT FLAGGED').map((l: any) => ({ ...l, who: x.who })))
      .sort((a: any, b: any) => (a.status === 'CRITICAL' ? 0 : 1) - (b.status === 'CRITICAL' ? 0 : 1));
  }

  get departments() {
    const map = new Map<string, string[]>();
    this.rows.forEach(x => x.r.departments.forEach((d: string) => map.set(d, [...(map.get(d) || []), x.who])));
    return [...map].map(([name, who]) => ({ name, who }));
  }

  get claims() {
    return this.rows.filter(x => x.r.claim)
      .map(x => ({ who: x.who, missing: Object.keys(x.r.claim).filter(k => !x.r.claim[k]).join(', ') }))
      .filter(c => c.missing);
  }

  get discharges() {
    return this.rows.filter(x => x.r.discharge).map(x => ({ ...x.r.discharge, who: x.who }));
  }

  private merge(manual: any[], key: 'appointment' | 'followUp') {
    const found = this.items.map(i => this.store.results()[i.id]?.[key]).filter(Boolean);
    return [...new Map([...manual, ...found].map(x => [JSON.stringify(x), x])).values()];
  }

  get allAppointments() { return this.merge(this.appointments, 'appointment'); }

  get allFollowUps() { return this.merge(this.followUps, 'followUp').sort((a, b) => a.date.localeCompare(b.date)); }

  addAppointment(patient: HTMLInputElement, doctor: HTMLInputElement, date: HTMLInputElement) {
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
