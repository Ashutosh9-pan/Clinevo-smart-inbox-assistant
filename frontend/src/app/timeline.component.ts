import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, Input, inject, signal } from '@angular/core';
import { HospitalStore } from './hospital-item.component';

@Component({
  selector: 'app-timeline',
  standalone: true,
  imports: [CommonModule],
  template: `
  <section class="card">
    <h2>🧑‍⚕️ Patient timeline</h2>
    <p class="muted">Search by patient name. Different people can share a name, so verify before using.</p>
    <div class="row">
      <input #q placeholder="Patient name" (keyup.enter)="search(q.value)">
      <button (click)="search(q.value)">Show timeline</button>
    </div>
    <p class="bad" *ngIf="error()">{{ error() }}</p>
  </section>

  <section class="card" *ngIf="name()">
    <h3>{{ name() }}: {{ events.length }} record(s)</h3>
    <p class="muted" *ngIf="!events.length">Nothing found for this name.</p>
    <div class="event" *ngFor="let e of events">
      <b>{{ e.date || 'No date' }}</b>
      <span>{{ e.icon }} {{ e.text }}</span>
    </div>
  </section>`,
  styles: [`.card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:22px;margin-bottom:18px;color:#1e293b}
  h2,h3{margin:0 0 12px}.muted{color:#64748b}.bad{color:#b91c1c}.row{display:flex;flex-wrap:wrap;gap:10px}
  input{flex:1;min-width:180px;padding:11px;border:1px solid #cbd5e1;border-radius:10px;font:inherit}
  button{padding:11px 18px;border:0;border-radius:10px;background:#2563eb;color:#fff;font-weight:700;cursor:pointer}
  .event{display:flex;gap:16px;padding:12px 0 12px 16px;border-left:3px solid #4f46e5;margin-left:6px}
  .event b{min-width:105px}.event span{flex:1}`]
})
export class TimelineComponent {
  @Input() items: any[] = [];
  private store = inject(HospitalStore);
  private http = inject(HttpClient);
  name = signal('');
  tasks = signal<any[]>([]);
  booked = signal<any[]>([]);
  error = signal('');

  search(value: string) {
    this.name.set(value.trim());
    this.error.set('');
    this.items.forEach(i => this.store.check(i));
    const url = (location.port === '4200' ? 'http://localhost:8080' : '') + '/api/tasks';
    this.http.get<any[]>(url.replace('tasks', 'appointments')).subscribe({
      next: list => this.booked.set(list),
      error: () => this.error.set('Appointments could not be loaded, so the timeline may be incomplete.')
    });
    this.http.get<any[]>(url).subscribe({
      next: list => this.tasks.set(list),
      error: () => this.error.set('Tasks could not be loaded, so the timeline may be incomplete.')
    });
  }

  // Whole words only, so that "Ram" does not match "Ramesh".
  private matches(text: string) {
    const safe = this.name().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^\\p{L}\\p{N}])${safe}($|[^\\p{L}\\p{N}])`, 'iu').test(text || '');
  }

  get events() {
    const out: { date: string; icon: string; text: string }[] = [];
    const found = new Set<string>();
    for (const i of this.items) {
      const r = this.store.results()[i.id];
      const all = [i.subject, i.body, i.extractedText, r?.patient].join('\n');
      if (!this.matches(all)) continue;
      found.add(i.attachmentName || i.subject);
      const date = (i.emailDate || '').slice(0, 10);
      out.push({ date, icon: '📄', text: `${i.attachmentName || i.subject} · ${i.classification}` });
      r?.labs?.filter((l: any) => l.status !== 'NOT FLAGGED')
        .forEach((l: any) => out.push({ date, icon: '🧪', text: `${l.test} ${l.value} ${l.unit} ${l.status}` }));
      if (r?.appointment) out.push({ date: r.appointment.date, icon: '📅', text: `Appointment: ${r.appointment.doctor || 'doctor not stated'}` });
      if (r?.followUp) out.push({ date: r.followUp.date, icon: '⏰', text: 'Follow-up due' });
    }
    for (const a of this.saved('appointments')) {
      if (this.matches(a.patient)) out.push({ date: a.date, icon: '📅', text: `Appointment: ${a.doctor || 'doctor not stated'}` });
    }
    for (const f of this.saved('followUps')) {
      if (this.matches(f.patient)) out.push({ date: f.date, icon: '⏰', text: 'Follow-up due' });
    }
    for (const a of this.booked()) {
      if (this.matches(a.patient)) out.push({ date: a.visitDate, icon: '📅', text: `Booked: ${a.doctor} at ${a.slot}` });
    }
    for (const t of this.tasks()) {
      if (this.matches(t.title) || found.has(t.title)) {
        out.push({ date: t.dueDate, icon: '✅', text: `Task: ${t.title} · ${t.assignee} · ${t.status}` });
      }
    }
    return [...new Map(out.map(e => [JSON.stringify(e), e])).values()]
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }

  private saved(key: string): any[] {
    try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
  }
}
