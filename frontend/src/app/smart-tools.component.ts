import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, Input, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InboxItem } from './inbox.service';

@Component({
  selector: 'app-smart-tools',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <section class="box">
    <h3>📊 Analytics</h3>
    <p>Total {{ items.length }} · Pending {{ pending }} · Overridden {{ overridden }}</p>
    <div *ngFor="let c of categories">{{ c }}: {{ count(c) }}
      <progress [value]="count(c)" [max]="items.length || 1"></progress></div>
  </section>

  <section class="box">
    <h3>🔎 Search and priority</h3>
    <input [(ngModel)]="query" placeholder="Search patient, product, subject, sender">
    <select [(ngModel)]="category"><option value="">All categories</option>
      <option *ngFor="let c of categories" [value]="c">{{ c }}</option></select>
    <select [(ngModel)]="status"><option value="">All status</option>
      <option value="pending">Pending</option><option value="reviewed">Reviewed</option></select>
    <button type="button" (click)="exportCsv()">⬇ Export CSV</button>
    <div class="row" *ngFor="let i of filtered">
      <strong>#{{ i.id }} {{ i.subject }}</strong> · {{ i.classification }}
      <span *ngIf="urgent(i)">🔴 URGENT · {{ daysLeft(i) }} days left</span>
      <span *ngIf="duplicate(i)">⚠️ Possible duplicate</span>
      <button type="button" (click)="check(i)">AI second opinion</button>
      <div *ngIf="opinions[i.id]">{{ opinions[i.id] }}</div>
    </div>
  </section>

  <section class="box">
    <h3>🤖 Ask AI (English / हिंदी / Hinglish)</h3>
    <p><small>Do not type real patient details.</small></p>
    <p class="msg" *ngFor="let m of chat"><b>{{ m.role === 'ai' ? 'AI' : 'You' }}:</b> {{ m.text }}</p>
    <p *ngIf="busy">Thinking…</p>
    <input [(ngModel)]="question" (keyup.enter)="ask()" placeholder="Kuch bhi puchho…">
    <button type="button" (click)="ask()" [disabled]="busy">Send</button>
  </section>`,
  styles: [`.box{margin:16px 0;padding:16px;border:1px solid #8884;border-radius:12px}
    .row{padding:8px 0;border-top:1px solid #8883}.msg{white-space:pre-wrap}
    input,select,button{margin:4px;padding:8px}`]
})
export class SmartToolsComponent {
  @Input() items: InboxItem[] = [];
  private http = inject(HttpClient);
  private api = (location.port === '4200' ? 'http://localhost:8080' : '') + '/api/assistant';

  categories = ['SAFETY_REPORT', 'QUALITY_COMPLAINT', 'INFO_REQUEST', 'NOT_RELEVANT'];
  query = ''; category = ''; status = ''; question = ''; busy = false;
  opinions: Record<number, string> = {};
  chat: { role: string; text: string }[] = [];

  reviewed(i: InboxItem) { return ['ACCEPTED', 'OVERRIDDEN'].includes(i.reviewerDecision); }
  get pending() { return this.items.filter(i => !this.reviewed(i)).length; }
  get overridden() { return this.items.filter(i => i.reviewerDecision === 'OVERRIDDEN').length; }
  count(c: string) { return this.items.filter(i => i.classification === c).length; }
  private text(i: InboxItem) { return i.extractedText || i.body || ''; }

  // Demo rule: serious wording in a safety report, with a 15 day review window.
  urgent(i: InboxItem) {
    return i.classification === 'SAFETY_REPORT' && !this.reviewed(i) &&
      /hospitali[sz]|death|died|life.threatening|anaphyla|seizure/i.test(this.text(i));
  }
  daysLeft(i: InboxItem) {
    return 15 - Math.floor((Date.now() - new Date(i.createdAt).getTime()) / 86400000);
  }
  duplicate(i: InboxItem) {
    const t = this.text(i).trim();
    return !!t && this.items.some(o => o.id !== i.id && this.text(o).trim() === t);
  }
  get filtered() {
    const q = this.query.toLowerCase();
    return this.items.filter(i =>
      (!this.category || i.classification === this.category) &&
      (!this.status || this.reviewed(i) === (this.status === 'reviewed')) &&
      [i.subject, i.sender, this.text(i), i.extractedFacts].join(' ').toLowerCase().includes(q))
      .sort((a, b) => Number(this.urgent(b)) - Number(this.urgent(a)));
  }

  exportCsv() {
    const cell = (v: unknown) => '"' + String(v ?? '').replace(/^[=+@-]/, "'$&").replace(/"/g, '""') + '"';
    const rows = [['ID', 'Sender', 'Subject', 'Category', 'Decision', 'Created'],
      ...this.filtered.map(i => [i.id, i.sender, i.subject, i.classification, i.reviewerDecision, i.createdAt])];
    const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\n')], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url; link.download = 'inbox.csv'; link.click();
    URL.revokeObjectURL(url);
  }

  check(i: InboxItem) {
    this.opinions[i.id] = 'Checking…';
    this.http.post<any>(this.api + '/second-opinion', { text: this.text(i) }).subscribe({
      next: r => this.opinions[i.id] = r.error || (r.category === i.classification
        ? '✅ AI agrees: ' : '🚩 Human review: AI says ' + r.category + '. ') + r.reason,
      error: () => this.opinions[i.id] = 'Request failed.'
    });
  }

  ask() {
    const q = this.question.trim();
    if (!q || this.busy) return;
    this.chat.push({ role: 'user', text: q });
    this.question = ''; this.busy = true;
    this.http.post<any>(this.api + '/chat', { messages: this.chat }).subscribe({
      next: r => { this.chat.push({ role: 'ai', text: r.reply || r.error }); this.busy = false; },
      error: () => { this.chat.push({ role: 'ai', text: 'Request failed.' }); this.busy = false; }
    });
  }
}
