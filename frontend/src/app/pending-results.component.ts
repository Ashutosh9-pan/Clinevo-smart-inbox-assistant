import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, EventEmitter, Input, OnChanges, Output, inject, signal } from '@angular/core';

const TEST = /report|result|culture|biopsy|histopath|test|scan|\bMRI\b|\bCT\b|x-?ray|रिपोर्ट|जांच|जाँच/i;
const WAITING = /pending|awaited|awaiting|not yet (available|received)|to follow|लंबित|बाकी/i;
const NONE = /\b(no|nothing)\b[^.]*\bpending\b|pending:\s*(none|nil)|(लंबित|बाकी) नहीं/i;

export function pendingLines(text: string): string[] {
  return (text || '').split(/(?<=[.!?।])\s+|\n/).map(l => l.trim())
    .filter(l => TEST.test(l) && WAITING.test(l) && !NONE.test(l));
}

@Component({
  selector: 'app-pending-results',
  standalone: true,
  imports: [CommonModule],
  template: `
  <section class="card">
    <h2>🧪 Reports still pending</h2>
    <p class="hint">Lines in documents that say a test report has not come yet. Keyword match only, so check the document.</p>
    <p *ngIf="!found().length">No pending report found.</p>
    <div class="row" *ngFor="let f of found()">
      <span><b>{{ f.name }}</b><br>{{ f.line }}</span>
      <b *ngIf="f.tracked; else add" class="ok">✓ Task created</b>
      <ng-template #add><button (click)="track(f)">Follow up in 3 days</button></ng-template>
    </div>
    <p class="bad" *ngIf="error()">{{ error() }}</p>
  </section>`,
  styles: [`.card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:22px;margin-bottom:18px;color:#1e293b}
  h2{margin:0 0 6px}.hint{color:#64748b;margin:0 0 12px}.bad{color:#b91c1c}.ok{color:#166534}
  .row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px;margin-bottom:8px;border-radius:10px;background:#fffbeb}
  .row span{flex:1;min-width:180px}
  button{padding:10px 16px;border:0;border-radius:10px;background:#2563eb;color:#fff;cursor:pointer}`]
})
export class PendingResultsComponent implements OnChanges {
  @Input() items: any[] = [];
  @Input() active = false;
  @Output() created = new EventEmitter<void>();
  private http = inject(HttpClient);
  private url = (location.port === '4200' ? 'http://localhost:8080' : '') + '/api/tasks';
  found = signal<{ name: string; line: string; title: string; tracked: boolean }[]>([]);
  error = signal('');

  // Runs when the inbox changes or the Tasks tab is opened.
  ngOnChanges() {
    this.http.get<any[]>(this.url).subscribe({
      next: tasks => this.scan(tasks.map(t => t.title)),
      error: () => this.error.set('Could not load tasks. Reload the page and sign in again.')
    });
  }

  private scan(titles: string[]) {
    this.found.set(this.items.flatMap(i => {
      const name = i.attachmentName || i.subject;
      return pendingLines(i.extractedText || i.body)
        .map(line => {
          const title = `Pending report #${i.id}: ${line}`.slice(0, 200);
          return { name, line, title, tracked: titles.includes(title) };
        });
    }));
  }

  track(f: { title: string }) {
    this.error.set('');
    const dueDate = new Date(Date.now() + 3 * 86400000).toLocaleDateString('en-CA');
    // Disable the button at once so one report cannot create two tasks.
    this.found.update(list => list.map(x => x.title === f.title ? { ...x, tracked: true } : x));
    this.http.post(this.url, { title: f.title, assignee: 'doctor', dueDate }).subscribe({
      next: () => this.created.emit(),
      error: () => { this.error.set('Could not save the task.'); this.ngOnChanges(); }
    });
  }
}
