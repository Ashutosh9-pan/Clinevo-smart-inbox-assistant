import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, Input, OnInit, inject, signal } from '@angular/core';

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [CommonModule],
  template: `
  <section class="card">
    <h2>✅ Tasks and deadlines</h2>
    <div class="row">
      <input #title list="cases" placeholder="Case or task">
      <datalist id="cases"><option *ngFor="let i of items" [value]="i.attachmentName || i.subject"></option></datalist>
      <select #who><option value="doctor">Doctor</option><option value="reception">Reception</option><option value="admin">Admin</option></select>
      <input #due type="date">
      <button class="primary" (click)="add(title, who.value, due)">Assign</button>
    </div>
    <p class="bad" *ngIf="error()">{{ error() }}</p>
  </section>

  <section class="card">
    <h3>Late: {{ count('late') }} · Due in 2 days: {{ count('soon') }} · Open: {{ count('open') }}</h3>
    <p *ngIf="count('late')"><a [href]="lateMail()">📧 Email the late tasks list</a></p>
    <p *ngIf="!tasks().length">No tasks yet.</p>
    <div class="task" *ngFor="let t of tasks()" [ngClass]="state(t)">
      <span><b>{{ clean(t.title) }}</b><br>{{ t.assignee }} · due {{ t.dueDate }} <b *ngIf="state(t) === 'late'">LATE</b></span>
      <select #s (change)="setStatus(t, s.value)">
        <option value="PENDING" [selected]="t.status === 'PENDING'">Pending</option>
        <option value="IN_PROGRESS" [selected]="t.status === 'IN_PROGRESS'">In progress</option>
        <option value="DONE" [selected]="t.status === 'DONE'">Done</option>
      </select>
      <button (click)="remove(t)" title="Delete (admin only)">✕</button>
    </div>
  </section>`,
  styles: [`.card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:22px;margin-bottom:18px;color:#1e293b}
  h2,h3{margin:0 0 14px}.row{display:flex;flex-wrap:wrap;gap:10px}
  input,select{padding:10px;border:1px solid #cbd5e1;border-radius:10px;font:inherit}.row input{flex:1;min-width:150px}
  button{padding:10px 16px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;cursor:pointer}
  .primary{border:0;background:#2563eb;color:#fff;font-weight:700}
  .task{display:flex;gap:10px;align-items:center;padding:12px;margin-bottom:8px;border-radius:10px;background:#f8fafc}
  .task span{flex:1}.late{background:#fef2f2;color:#b91c1c}.soon{background:#fffbeb}.done{opacity:.55}.bad{color:#b91c1c}`]
})
export class TasksComponent implements OnInit {
  clean(title: string) { return title.replace(/ #\d+/g, ''); }
  @Input() items: any[] = [];
  private http = inject(HttpClient);
  private url = (location.port === '4200' ? 'http://localhost:8080' : '') + '/api/tasks';
  tasks = signal<any[]>([]);
  error = signal('');

  ngOnInit() { this.reload(); }

  reload() {
    this.http.get<any[]>(this.url).subscribe({
      next: list => this.tasks.set(list.sort((a, b) => a.dueDate.localeCompare(b.dueDate))),
      error: () => this.error.set('Could not load tasks. Reload the page and sign in again.')
    });
  }

  state(t: any) {
    if (t.status === 'DONE') return 'done';
    const day = (offset: number) => new Date(Date.now() + offset * 86400000).toLocaleDateString('en-CA');
    return t.dueDate < day(0) ? 'late' : t.dueDate <= day(2) ? 'soon' : 'open';
  }

  count(kind: string) {
    return this.tasks().filter(t => kind === 'open' ? t.status !== 'DONE' : this.state(t) === kind).length;
  }

  lateMail() {
    const lines = this.tasks().filter(t => this.state(t) === 'late').map(t => `- ${t.title} (${t.assignee}, due ${t.dueDate})`);
    return `mailto:?subject=${encodeURIComponent('Late tasks')}&body=${encodeURIComponent(lines.join('\n'))}`;
  }

  add(title: HTMLInputElement, assignee: string, due: HTMLInputElement) {
    if (!title.value.trim() || !due.value) { this.error.set('Fill the task and the date.'); return; }
    this.run(this.http.post(this.url, { title: title.value.trim(), assignee, dueDate: due.value }), 'Could not save the task.');
    title.value = due.value = '';
  }

  setStatus(t: any, status: string) {
    this.run(this.http.put(`${this.url}/${t.id}`, { status }), 'Could not update the status.');
  }

  remove(t: any) {
    this.run(this.http.delete(`${this.url}/${t.id}`), 'Delete failed. Only admin can delete.');
  }

  private run(request: any, message: string) {
    this.error.set('');
    request.subscribe({ next: () => this.reload(), error: () => this.error.set(message) });
  }
}
