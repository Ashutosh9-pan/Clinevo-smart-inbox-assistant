import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LiteratureScreeningService, LiteratureCase, LiteratureScreenResult } from './literature-screening.service';

import {
  InboxService,
  InboxItem,
  AuditLog
} from './inbox.service';

import { HospitalComponent } from './hospital.component';
import { HospitalItemComponent } from './hospital-item.component';
import { TasksComponent } from './tasks.component';
import { TimelineComponent } from './timeline.component';
import { BookingComponent } from './booking.component';
import { ReplyComponent } from './reply.component';

import { SmartToolsComponent } from './smart-tools.component';
import { HisComponent } from './his.component';
import { AutomationComponent } from './automation.component';
import { AiDeskComponent } from './ai-desk.component';
import { PendingResultsComponent } from './pending-results.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HospitalComponent,
    HospitalItemComponent,
    TasksComponent,
    TimelineComponent,
    BookingComponent,
    ReplyComponent,
    SmartToolsComponent,
    PendingResultsComponent,
    AiDeskComponent,
    HisComponent,
    AutomationComponent
  ],
  templateUrl: './app.component.html',
  styleUrls: ['./app.css']
})
export class AppComponent implements OnInit {

  tab = 'inbox';

  inboxItems: InboxItem[] = [];

  auditLogs: { [itemId: number]: AuditLog[] } = {};
  selectedAuditItemId: number | null = null;

  loading = true;
  error = '';

  attachmentFiles: { [itemId: number]: File } = {};

  // =========================================================
  // SEARCH & SELECTION
  // =========================================================

  searchTerm = '';

  classificationFilter = 'ALL';

  selectedItemIds: number[] = [];

  // =========================================================
  // BATCH PDF PROCESSING
  // =========================================================

  batchFiles: File[] = [];

  batchProcessing = false;

  batchError = '';

  batchSummary: any = null;

  // =========================================================
  // LITERATURE SCREENING BONUS
  // =========================================================

  literatureFiles: File[] = [];
  literatureProcessing = false;
  literatureError = '';
  literatureResult: LiteratureScreenResult | any = null;

  get filteredInboxItems(): InboxItem[] {

    const term =
      this.searchTerm.trim().toLowerCase();

    return this.inboxItems.filter((item) => {

      const searchableText = [
        item.subject,
        item.sender,
        item.classification,
        item.classifications,
        item.attachmentName,
        item.body
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const matchesSearch =
        !term || searchableText.includes(term);

      const matchesClassification =
        this.classificationFilter === 'ALL' ||
        item.classification === this.classificationFilter ||
        this.getClassifications(
          item.classifications,
          item.classification
        ).includes(this.classificationFilter);

      return matchesSearch && matchesClassification;
    });
  }

  get allVisibleSelected(): boolean {

    const visibleItems =
      this.filteredInboxItems;

    return (
      visibleItems.length > 0 &&
      visibleItems.every(
        item =>
          this.selectedItemIds.includes(item.id)
      )
    );
  }

  get selectedCount(): number {
    return this.selectedItemIds.length;
  }


  // =========================================================
  // DASHBOARD STATISTICS
  // =========================================================

  get totalItems(): number {
    return this.inboxItems.length;
  }

  get pendingItems(): number {
    return this.inboxItems.filter(
      item => !item.reviewerDecision || item.reviewerDecision === 'PENDING'
    ).length;
  }

  get safetyReports(): number {
    return this.inboxItems.filter(
      item => item.classification === 'SAFETY_REPORT'
    ).length;
  }

  get qualityComplaints(): number {
    return this.inboxItems.filter(
      item => item.classification === 'QUALITY_COMPLAINT'
    ).length;
  }

  get infoRequests(): number {
    return this.inboxItems.filter(
      item => item.classification === 'INFO_REQUEST'
    ).length;
  }

  get notRelevantItems(): number {
    return this.inboxItems.filter(
      item => item.classification === 'NOT_RELEVANT'
    ).length;
  }


  // =========================================================
  // CONSTRUCTOR
  // =========================================================

  constructor(
    private inboxService: InboxService,
    private literatureScreeningService: LiteratureScreeningService,
    private cdr: ChangeDetectorRef
  ) {}


  // =========================================================
  // INIT
  // =========================================================

  ngOnInit(): void {
    this.loadInbox();
  }


  // =========================================================
  // LOAD INBOX
  // =========================================================

  loadInbox(): void {

    this.loading = true;
    this.error = '';

    this.inboxService
      .getInboxItems()
      .subscribe({

        next: (items) => {

          console.log(
            'API DATA:',
            items
          );

          this.inboxItems = items;

          // Remove selections for deleted items
          const existingIds =
            new Set(
              items.map(
                item => item.id
              )
            );

          this.selectedItemIds =
            this.selectedItemIds.filter(
              id =>
                existingIds.has(id)
            );

          this.loading = false;

          this.cdr.detectChanges();
        },

        error: (err) => {

          console.error(
            'Failed to load inbox:',
            err
          );

          this.error =
            'Unable to load inbox items.';

          this.loading = false;

          this.cdr.detectChanges();
        }

      });
  }


  // =========================================================
  // UPLOAD PDF
  // =========================================================

  uploadPdf(file: File): void {

    if (!file) {
      return;
    }

    this.loading = true;
    this.error = '';

    this.inboxService
      .uploadPdf(file)
      .subscribe({

        next: (item) => {

          console.log(
            'PDF UPLOAD RESULT:',
            item
          );

          // Keep uploaded PDF available
          // for attachment preview.
          this.attachmentFiles[item.id] =
            file;

          this.inboxItems = [
            item,
            ...this.inboxItems
          ];

          this.loading = false;

          this.cdr.detectChanges();
        },

        error: (err) => {

          console.error(
            'PDF upload failed:',
            err
          );

          this.error =
            'Failed to upload and process PDF.';

          this.loading = false;

          this.cdr.detectChanges();
        }

      });
  }


  // =========================================================
  // OPEN SOURCE ATTACHMENT
  // =========================================================

  openAttachment(
    item: InboxItem
  ): void {

    const file =
      this.attachmentFiles[item.id];

    if (!file) {

      this.error =
        'This attachment was uploaded before attachment preview was enabled. Re-upload the PDF to open it.';

      this.cdr.detectChanges();

      return;
    }

    const url =
      URL.createObjectURL(file);

    window.open(
      url,
      '_blank',
      'noopener,noreferrer'
    );

    setTimeout(
      () =>
        URL.revokeObjectURL(url),
      60000
    );
  }


  // =========================================================
  // ACCEPT AI CLASSIFICATION
  // =========================================================

  acceptItem(
    item: InboxItem
  ): void {

    this.inboxService
      .acceptItem(item.id)
      .subscribe({

        next: (updatedItem) => {

          item.reviewerDecision =
            updatedItem.reviewerDecision;

          item.updatedAt =
            updatedItem.updatedAt;

          this.loadAuditLogs(
            item.id
          );

          this.cdr.detectChanges();
        },

        error: (err) => {

          console.error(
            'Accept failed:',
            err
          );

          this.error =
            'Unable to accept this item.';

          this.cdr.detectChanges();
        }

      });
  }


  // =========================================================
  // OVERRIDE CLASSIFICATION
  // =========================================================

  overrideItem(
    item: InboxItem,
    classification: string
  ): void {

    this.inboxService
      .overrideItem(
        item.id,
        classification
      )
      .subscribe({

        next: (updatedItem) => {

          item.classification =
            updatedItem.classification;

          item.reviewerDecision =
            updatedItem.reviewerDecision;

          item.updatedAt =
            updatedItem.updatedAt;

          item.classifications =
            updatedItem.classifications;

          this.loadAuditLogs(
            item.id
          );

          this.cdr.detectChanges();
        },

        error: (err) => {

          console.error(
            'Override failed:',
            err
          );

          this.error =
            'Unable to override this item.';

          this.cdr.detectChanges();
        }

      });
  }


  // =========================================================
  // LOAD AUDIT LOGS
  // =========================================================

  loadAuditLogs(
    itemId: number
  ): void {

    this.selectedAuditItemId =
      itemId;

    this.inboxService
      .getAuditLogs(itemId)
      .subscribe({

        next: (logs) => {

          this.auditLogs[itemId] =
            logs;

          this.cdr.detectChanges();
        },

        error: (err) => {

          console.error(
            'Failed to load audit logs:',
            err
          );

          this.error =
            'Unable to load audit logs.';

          this.cdr.detectChanges();
        }

      });
  }


  // =========================================================
  // SELECT / UNSELECT SINGLE ITEM
  // =========================================================

  toggleItemSelection(
    itemId: number
  ): void {

    const index =
      this.selectedItemIds.indexOf(
        itemId
      );

    if (index === -1) {

      this.selectedItemIds.push(
        itemId
      );

    } else {

      this.selectedItemIds.splice(
        index,
        1
      );
    }

    this.cdr.detectChanges();
  }


  // =========================================================
  // CHECK IF ITEM IS SELECTED
  // =========================================================

  isItemSelected(
    itemId: number
  ): boolean {

    return this.selectedItemIds.includes(
      itemId
    );
  }


  // =========================================================
  // SELECT / UNSELECT ALL VISIBLE ITEMS
  // =========================================================

  toggleSelectAll(): void {

    const visibleItems =
      this.filteredInboxItems;

    if (visibleItems.length === 0) {
      return;
    }

    if (this.allVisibleSelected) {

      // Remove only currently visible items
      const visibleIds =
        new Set(
          visibleItems.map(
            item => item.id
          )
        );

      this.selectedItemIds =
        this.selectedItemIds.filter(
          id =>
            !visibleIds.has(id)
        );

    } else {

      // Add all visible items
      const selected =
        new Set(
          this.selectedItemIds
        );

      visibleItems.forEach(
        item => {
          selected.add(
            item.id
          );
        }
      );

      this.selectedItemIds =
        Array.from(selected);
    }

    this.cdr.detectChanges();
  }


  // =========================================================
  // DELETE SELECTED ITEMS
  // =========================================================

  deleteSelected(): void {

    if (
      this.selectedItemIds.length === 0
    ) {

      this.error =
        'Please select at least one inbox item.';

      return;
    }

    const count =
      this.selectedItemIds.length;

    const confirmed =
      window.confirm(
        `Are you sure you want to delete ${count} selected inbox item${count > 1 ? 's' : ''}?`
      );

    if (!confirmed) {
      return;
    }

    this.loading = true;
    this.error = '';

    const idsToDelete =
      [...this.selectedItemIds];

    let completed = 0;
    let failed = false;

    idsToDelete.forEach(
      (id) => {

        this.inboxService
          .deleteItem(id)
          .subscribe({

            next: () => {

              completed++;

              if (
                completed ===
                idsToDelete.length
              ) {

                if (!failed) {

                  this.inboxItems =
                    this.inboxItems.filter(
                      item =>
                        !idsToDelete.includes(
                          item.id
                        )
                    );

                  idsToDelete.forEach(
                    id => {

                      delete this
                        .attachmentFiles[id];

                      delete this
                        .auditLogs[id];
                    }
                  );

                  this.selectedItemIds =
                    [];

                  this.loading = false;

                  this.cdr.detectChanges();
                }
              }
            },

            error: (err) => {

              console.error(
                `Failed to delete item ${id}:`,
                err
              );

              failed = true;

              completed++;

              if (
                completed ===
                idsToDelete.length
              ) {

                this.loading = false;

                this.error =
                  'Some selected items could not be deleted.';

                this.loadInbox();
              }
            }

          });
      }
    );
  }


  // =========================================================
  // CLEAR ALL ITEMS
  // =========================================================

  clearAll(): void {

    if (
      this.inboxItems.length === 0
    ) {

      this.error =
        'Inbox is already empty.';

      return;
    }

    const confirmed =
      window.confirm(
        `Are you sure you want to clear all ${this.inboxItems.length} inbox items? This action cannot be undone.`
      );

    if (!confirmed) {
      return;
    }

    this.loading = true;
    this.error = '';

    this.inboxService
      .clearAllItems()
      .subscribe({

        next: () => {

          this.inboxItems = [];

          this.selectedItemIds = [];

          this.auditLogs = {};

          this.selectedAuditItemId =
            null;

          this.attachmentFiles = {};

          this.loading = false;

          this.cdr.detectChanges();
        },

        error: (err) => {

          console.error(
            'Failed to clear inbox:',
            err
          );

          this.error =
            'Unable to clear inbox items.';

          this.loading = false;

          this.cdr.detectChanges();
        }

      });
  }


  // =========================================================
  // BATCH PDF PROCESSING
  // =========================================================

  selectBatchFiles(
    fileList: FileList | null
  ): void {

    this.batchError = '';

    if (!fileList || fileList.length === 0) {
      return;
    }

    const files =
      Array.from(fileList);

    const invalidFiles =
      files.filter(
        file =>
          file.type !== 'application/pdf' &&
          !file.name
            .toLowerCase()
            .endsWith('.pdf')
      );

    if (invalidFiles.length > 0) {

      this.batchFiles = [];

      this.batchError =
        'Only PDF files are allowed in a batch.';

      this.cdr.detectChanges();

      return;
    }

    if (files.length > 15) {

      this.batchFiles =
        files.slice(0, 15);

      this.batchError =
        'Maximum 15 PDFs can be selected per batch.';

      this.cdr.detectChanges();

      return;
    }

    this.batchFiles =
      files;

    this.batchSummary =
      null;

    this.cdr.detectChanges();
  }


  clearBatchFiles(): void {

    this.batchFiles = [];

    this.batchSummary = null;

    this.batchError = '';

    this.cdr.detectChanges();
  }


  async processBatch(): Promise<void> {

    if (
      this.batchFiles.length === 0 ||
      this.batchProcessing
    ) {
      return;
    }

    if (this.batchFiles.length > 15) {

      this.batchError =
        'Maximum 15 PDFs can be processed in one batch.';

      return;
    }

    this.batchProcessing = true;

    this.batchError = '';

    this.batchSummary = null;

    this.loading = true;

    try {

      const formData =
        new FormData();

      this.batchFiles.forEach(
        file => {
          formData.append(
            'files',
            file,
            file.name
          );
        }
      );

      const response =
        await fetch(
          (location.port === '4200' ? 'http://localhost:8080' : '') + '/api/batch/process-pdfs',
          {
            method: 'POST',
            body: formData
          }
        );

      const data =
        await response.json();

      if (!response.ok) {

        throw new Error(
          data?.error ||
          'Batch processing failed.'
        );
      }

      this.batchSummary =
        data;

      // Refresh the main inbox so successfully processed
      // batch documents immediately appear in the queue.
      this.loadInbox();

    } catch (error) {

      console.error(
        'Batch processing failed:',
        error
      );

      this.batchError =
        error instanceof Error
          ? error.message
          : 'Unable to process PDF batch.';

    } finally {

      this.batchProcessing = false;

      this.loading = false;

      this.cdr.detectChanges();
    }
  }


  formatBatchFileSize(
    bytes: number
  ): string {

    if (
      bytes === null ||
      bytes === undefined ||
      bytes <= 0
    ) {
      return '0 KB';
    }

    if (bytes < 1024) {
      return `${bytes} B`;
    }

    const kb =
      bytes / 1024;

    if (kb < 1024) {
      return `${kb.toFixed(1)} KB`;
    }

    const mb =
      kb / 1024;

    return `${mb.toFixed(1)} MB`;
  }


  formatBatchTime(
    milliseconds: number
  ): string {

    if (
      milliseconds === null ||
      milliseconds === undefined ||
      Number.isNaN(
        Number(milliseconds)
      )
    ) {
      return '—';
    }

    const ms =
      Number(milliseconds);

    if (ms < 1000) {
      return `${Math.round(ms)} ms`;
    }

    const seconds =
      ms / 1000;

    if (seconds < 60) {
      return `${seconds.toFixed(2)} s`;
    }

    const minutes =
      Math.floor(seconds / 60);

    const remainingSeconds =
      seconds % 60;

    return (
      `${minutes}m ` +
      `${remainingSeconds.toFixed(1)}s`
    );
  }


  getBatchStatusClass(
    status: string | null | undefined
  ): string {

    const normalized =
      String(status || '')
        .trim()
        .toUpperCase();

    switch (normalized) {

      case 'SUCCESS':
        return 'batch-success';

      case 'PARTIAL_SUCCESS':
        return 'batch-partial';

      case 'FAILED':
        return 'batch-failed';

      default:
        return 'batch-neutral';
    }
  }



  // =========================================================
  // LITERATURE SCREENING BONUS
  // =========================================================

  selectLiteratureFiles(fileList: FileList | null): void {

    this.literatureError = '';

    if (!fileList || fileList.length === 0) {
      return;
    }

    const files = Array.from(fileList);

    const invalidFiles = files.filter(
      file =>
        file.type !== 'application/pdf' &&
        !file.name.toLowerCase().endsWith('.pdf')
    );

    if (invalidFiles.length > 0) {
      this.literatureFiles = [];
      this.literatureError =
        'Only PDF article files are allowed.';
      return;
    }

    if (files.length > 10) {
      this.literatureFiles = files.slice(0, 10);
      this.literatureError =
        'Maximum 10 article PDFs can be screened at once.';
      return;
    }

    this.literatureFiles = files;
    this.literatureResult = null;
    this.cdr.detectChanges();
  }

  clearLiteratureFiles(): void {
    this.literatureFiles = [];
    this.literatureResult = null;
    this.literatureError = '';
    this.cdr.detectChanges();
  }

  screenLiterature(): void {

    if (
      this.literatureFiles.length === 0 ||
      this.literatureProcessing
    ) {
      return;
    }

    this.literatureProcessing = true;
    this.literatureError = '';
    this.literatureResult = null;
    this.cdr.detectChanges();

    if (this.literatureFiles.length === 1) {

      this.literatureScreeningService
        .screenArticle(this.literatureFiles[0])
        .subscribe({

          next: (result) => {
            this.literatureResult = result;
            this.literatureProcessing = false;
            this.cdr.detectChanges();
          },

          error: (err) => {
            console.error(
              'Literature screening failed:',
              err
            );

            this.literatureError =
              err?.error?.error ||
              'Unable to screen the article PDF.';

            this.literatureProcessing = false;
            this.cdr.detectChanges();
          }

        });

      return;
    }

    this.literatureScreeningService
      .screenBatch(this.literatureFiles)
      .subscribe({

        next: (result) => {
          this.literatureResult = result;
          this.literatureProcessing = false;
          this.cdr.detectChanges();
        },

        error: (err) => {
          console.error(
            'Literature batch screening failed:',
            err
          );

          this.literatureError =
            err?.error?.error ||
            'Unable to screen the article batch.';

          this.literatureProcessing = false;
          this.cdr.detectChanges();
        }

      });
  }

  get literatureIsBatchResult(): boolean {
    return !!(
      this.literatureResult &&
      Array.isArray(this.literatureResult.documents)
    );
  }

  get literatureTotalCases(): number {
    if (!this.literatureResult) {
      return 0;
    }

    if (this.literatureIsBatchResult) {
      return this.literatureResult.documents
        .reduce(
          (total: number, document: any) =>
            total +
            Number(document.identifiableCaseCount || 0),
          0
        );
    }

    return Number(
      this.literatureResult.identifiableCaseCount || 0
    );
  }

  get literatureRelevantCases(): number {
    if (!this.literatureResult) {
      return 0;
    }

    if (this.literatureIsBatchResult) {
      return this.literatureResult.documents
        .reduce(
          (total: number, document: any) =>
            total +
            (Array.isArray(document.cases)
              ? document.cases.filter(
                  (caseItem: LiteratureCase) =>
                    caseItem.identifiablePatientCase
                ).length
              : 0),
          0
        );
    }

    return Array.isArray(this.literatureResult.cases)
      ? this.literatureResult.cases.filter(
          (caseItem: LiteratureCase) =>
            caseItem.identifiablePatientCase
        ).length
      : 0;
  }

  get literatureRejectedCases(): number {
    return Math.max(
      0,
      this.literatureTotalCases -
      this.literatureRelevantCases
    );
  }

  getLiteratureDecisionClass(
    decision: string | null | undefined
  ): string {

    const normalized =
      String(decision || '')
        .trim()
        .toUpperCase();

    return normalized.includes('FOUND') ||
      normalized.includes('REPORTABLE') ||
      normalized.includes('REVIEW')
      ? 'literature-positive'
      : 'literature-neutral';
  }

  getLiteratureStatusClass(
    status: string | null | undefined
  ): string {

    const normalized =
      String(status || '')
        .trim()
        .toUpperCase();

    if (normalized === 'SUCCESS') {
      return 'literature-success';
    }

    if (normalized === 'FAILED') {
      return 'literature-failed';
    }

    if (normalized === 'PARTIAL_SUCCESS') {
      return 'literature-partial';
    }

    return 'literature-neutral';
  }

  // =========================================================
  // CLASSIFICATION HELPERS
  // =========================================================

  getClassifications(
    rawClassifications: string | null,
    primaryClassification: string
  ): string[] {

    if (!rawClassifications) {
      return [];
    }

    try {

      const parsed =
        JSON.parse(
          rawClassifications
        );

      if (
        Array.isArray(parsed)
      ) {

        return parsed.filter(
          value =>
            typeof value === 'string'
        );
      }

    } catch {
      // Fall back to comma-separated representation.
    }

    return rawClassifications
      .split(',')
      .map(
        value =>
          value.trim()
      )
      .filter(Boolean);
  }


  formatClassificationLabel(
    classification: string
  ): string {

    switch (classification) {

      case 'SAFETY_REPORT':
        return 'SAFETY REPORT';

      case 'QUALITY_COMPLAINT':
        return 'QUALITY COMPLAINT';

      case 'INFO_REQUEST':
        return 'INFO REQUEST';

      case 'NOT_RELEVANT':
        return 'NOT RELEVANT';

      default:
        return classification.replace(
          /_/g,
          ' '
        );
    }
  }


  getClassificationClass(
    classification: string
  ): string {

    switch (classification) {

      case 'SAFETY_REPORT':
        return 'safety';

      case 'QUALITY_COMPLAINT':
        return 'quality';

      case 'INFO_REQUEST':
        return 'info';

      case 'NOT_RELEVANT':
        return 'not-relevant';

      default:
        return 'not-relevant';
    }
  }


  // =========================================================
  // FORMAT EXTRACTED FACTS
  // =========================================================

  formatFacts(
    rawFacts: string | null
  ): string {

    if (!rawFacts) {

      return `
        <div class="fact-empty">
          No extracted facts available.
        </div>
      `;
    }

    try {

      const facts =
        JSON.parse(rawFacts);

      const parts: string[] = [];


      // =====================================================
      // ESCAPE HTML
      // =====================================================

      const escapeHtml = (
        value: unknown
      ): string => {

        return String(value)
          .replace(
            /&/g,
            '&amp;'
          )
          .replace(
            /</g,
            '&lt;'
          )
          .replace(
            />/g,
            '&gt;'
          )
          .replace(
            /"/g,
            '&quot;'
          )
          .replace(
            /'/g,
            '&#039;'
          );
      };


      // =====================================================
      // UNKNOWN CHECK
      // =====================================================

      const isUnknown = (
        value: unknown
      ): boolean => {

        if (
          value === null ||
          value === undefined
        ) {
          return true;
        }

        if (
          Array.isArray(value)
        ) {

          return value.length === 0;
        }

        const normalized =
          String(value)
            .trim()
            .toLowerCase();

        return [
          '',
          'not stated',
          'not stated.',
          'unknown',
          'unknown.'
        ].includes(
          normalized
        );
      };


      // =====================================================
      // LABEL FORMATTER
      // =====================================================

      const formatFieldLabel = (
        key: string
      ): string => {

        return key
          .replace(
            /([A-Z])/g,
            ' $1'
          )
          .replace(
            /^./,
            char =>
              char.toUpperCase()
          );
      };


      // =====================================================
      // ADD FACT SECTION
      // =====================================================

      const addSection = (
        title: string,
        values:
          Record<string, unknown>
          | null
          | undefined
      ): void => {

        if (!values) {
          return;
        }

        const entries =
          Object.entries(values);

        parts.push(`
          <section class="fact-section">

            <h4 class="fact-section-heading">
              ${escapeHtml(title)}
            </h4>

            <div class="fact-section-body">
        `);

        const visibleEntries =
          entries.filter(
            ([_, value]) =>
              !isUnknown(value)
          );

        if (
          visibleEntries.length === 0
        ) {

          parts.push(`
            <div class="fact-empty">
              No information stated
            </div>
          `);

        } else {

          for (
            const [key, value]
              of visibleEntries
          ) {

            const label =
              formatFieldLabel(key);

            const sourceKeyMap:
              Record<string, string> = {

              'Patient':
                'patient',

              'Reporter':
                'reporter',

              'Product':
                'product',

              'Reaction':
                'reaction',

              'Severity':
                'severity',

              'Quality Complaint':
                'qualityComplaint',

              'Information Request':
                'informationRequest'
            };

            const sourceGroup =
              facts.fieldSources &&
              typeof facts.fieldSources === 'object'
                ? facts.fieldSources[
                    sourceKeyMap[title]
                  ]
                : null;

            const source =
              sourceGroup &&
              typeof sourceGroup === 'object'
                ? sourceGroup[key]
                : null;

            const sourceHtml =
              source &&
              !isUnknown(source)
                ? `<span class="fact-source">${escapeHtml(String(source))}</span>`
                : '';

            parts.push(`
              <div class="fact-row">

                <span class="fact-label">
                  ${escapeHtml(label)}
                </span>

                <span class="fact-value">
                  ${escapeHtml(value)}
                  ${sourceHtml}
                </span>

              </div>
            `);
          }
        }

        parts.push(`
            </div>
          </section>
        `);
      };


      // =====================================================
      // CATEGORY
      // =====================================================

      if (facts.category) {

        parts.push(`
          <div class="fact-category">

            <span class="fact-category-label">
              Category
            </span>

            <span class="fact-category-value">
              ${escapeHtml(
                String(facts.category)
                  .replace(
                    /_/g,
                    ' '
                  )
                  .replace(
                    /\b\w/g,
                    char =>
                      char.toUpperCase()
                  )
              )}
            </span>

          </div>
        `);
      }


      // =====================================================
      // PATIENT
      // =====================================================

      addSection(
        'Patient',
        facts.patient
      );


      // =====================================================
      // REPORTER
      // =====================================================

      addSection(
        'Reporter',
        facts.reporter
      );


      // =====================================================
      // PRODUCT
      // =====================================================

      addSection(
        'Product',
        facts.product
      );


      // =====================================================
      // REACTION
      // =====================================================

      addSection(
        'Reaction',
        facts.reaction
      );


      // =====================================================
      // SEVERITY
      // =====================================================

      addSection(
        'Severity',
        facts.severity
      );


      // =====================================================
      // QUALITY COMPLAINT
      // =====================================================

      if (
        facts.qualityComplaint
      ) {

        const qualityEntries =
          Object.entries(
            facts.qualityComplaint
          ).filter(
            ([_, value]) =>
              !isUnknown(value)
          );

        if (
          qualityEntries.length > 0
        ) {

          addSection(
            'Quality Complaint',
            facts.qualityComplaint
          );
        }
      }


      // =====================================================
      // INFORMATION REQUEST
      // =====================================================

      if (
        facts.informationRequest
      ) {

        const information =
          facts.informationRequest;

        const questions =
          Array.isArray(
            information.questions
          )
            ? information.questions
            : [];

        const hasTopic =
          !isUnknown(
            information.topic
          );

        if (
          questions.length > 0 ||
          hasTopic
        ) {

          parts.push(`
            <section class="fact-section">

              <h4 class="fact-section-heading">
                Information Request
              </h4>

              <div class="fact-section-body">
          `);

          if (
            questions.length > 0
          ) {

            parts.push(`
              <div class="fact-question-title">
                Questions
              </div>
            `);

            for (
              const question
                of questions
            ) {

              const questionSource =
                facts.fieldSources
                  ?.informationRequest
                  ?.questions;

              const questionSourceHtml =
                questionSource &&
                !isUnknown(
                  questionSource
                )
                  ? `<span class="fact-source">${escapeHtml(String(questionSource))}</span>`
                  : '';

              parts.push(`
                <div class="fact-question">
                  ${escapeHtml(question)}
                  ${questionSourceHtml}
                </div>
              `);
            }
          }


          if (hasTopic) {

            parts.push(`
              <div class="fact-row">

                <span class="fact-label">
                  Topic
                </span>

                <span class="fact-value">
                  ${escapeHtml(
                    information.topic
                  )}

                  ${
                    facts.fieldSources
                      ?.informationRequest
                      ?.topic &&
                    !isUnknown(
                      facts.fieldSources
                        .informationRequest
                        .topic
                    )
                      ? `<span class="fact-source">${escapeHtml(
                          String(
                            facts.fieldSources
                              .informationRequest
                              .topic
                          )
                        )}</span>`
                      : ''
                  }

                </span>

              </div>
            `);
          }


          parts.push(`
              </div>
            </section>
          `);
        }
      }

            // =====================================================
      // TABLES
      // =====================================================

      if (
        Array.isArray(facts.tables) &&
        facts.tables.length > 0
      ) {

        for (
          const table of facts.tables
        ) {

          if (
            !table ||
            !Array.isArray(table.columns) ||
            !Array.isArray(table.rows) ||
            table.columns.length === 0
          ) {
            continue;
          }

          const columns =
            table.columns as unknown[];

          const rows =
            table.rows as unknown[][];

          const source =
            table.source;

          parts.push(`
            <section class="fact-section table-section">

              <h4 class="fact-section-heading">
                Table
              </h4>

              <div class="fact-table-wrapper">

                <table class="fact-table">

                  <thead>
                    <tr>
          `);

          for (
            const column of columns
          ) {

            parts.push(`
                      <th>
                        ${escapeHtml(column)}
                      </th>
            `);
          }

          parts.push(`
                    </tr>
                  </thead>

                  <tbody>
          `);

          for (
            const row of rows
          ) {

            parts.push(`
                    <tr>
            `);

            for (
              let columnIndex = 0;
              columnIndex < columns.length;
              columnIndex++
            ) {

              const value =
                columnIndex < row.length
                  ? row[columnIndex]
                  : 'Not stated';

              parts.push(`
                      <td>
                        ${escapeHtml(value)}
                      </td>
              `);
            }

            parts.push(`
                    </tr>
            `);
          }

          parts.push(`
                  </tbody>

                </table>

                ${
                  source &&
                  !isUnknown(source)
                    ? `
                      <div class="fact-table-source">
                        Source: ${escapeHtml(source)}
                      </div>
                    `
                    : ''
                }

              </div>

            </section>
          `);
        }
      }

            // =====================================================
      // IMAGES
      // =====================================================

      if (
        Array.isArray(facts.images) &&
        facts.images.length > 0
      ) {

        parts.push(`
          <section class="fact-section image-review-section">

            <h4 class="fact-section-heading">
              Images
            </h4>

            <div class="image-review-list">
        `);

        for (
          const image of facts.images
        ) {

          if (!image) {
            continue;
          }

          const page =
            image.page ?? 'Not stated';

          const description =
            image.description ??
            'Embedded image detected in the PDF.';

          const reviewRequired =
            image.humanReviewRequired === true;

          const reviewReason =
            image.reviewReason ??
            'Human review is required.';

          parts.push(`
            <div class="image-review-card">

              <div class="image-review-top">

                <div class="image-review-title">
                  <span class="image-icon">
                    IMG
                  </span>

                  <span>
                    PDF Page ${escapeHtml(page)}
                  </span>
                </div>

                ${
                  reviewRequired
                    ? `
                      <span class="human-review-badge">
                        HUMAN REVIEW REQUIRED
                      </span>
                    `
                    : ''
                }

              </div>

              <div class="fact-row">
                <span class="fact-label">
                  Description
                </span>

                <span class="fact-value">
                  ${escapeHtml(description)}
                </span>
              </div>

              <div class="fact-row">
                <span class="fact-label">
                  Dimensions
                </span>

                <span class="fact-value">
                  ${escapeHtml(
                    `${image.width ?? 'Not stated'} × ${image.height ?? 'Not stated'}`
                  )}
                </span>
              </div>

              ${
                reviewRequired
                  ? `
                    <div class="image-review-reason">
                      ${escapeHtml(reviewReason)}
                    </div>
                  `
                  : ''
              }

              ${
                image.source &&
                !isUnknown(image.source)
                  ? `
                    <div class="fact-table-source">
                      Source: ${escapeHtml(
                        String(image.source)
                      )}
                    </div>
                  `
                  : ''
              }

            </div>
          `);
        }

        parts.push(`
            </div>
          </section>
        `);
      }

      // =====================================================
      // NARRATIVE
      // =====================================================

      if (
        !isUnknown(
          facts.narrative
        )
      ) {

        parts.push(`
          <section class="fact-section">

            <h4 class="fact-section-heading">
              Narrative
            </h4>

            <div class="fact-section-body">

              <div class="fact-narrative">
                ${escapeHtml(
                  facts.narrative
                )}

                ${
                  facts.fieldSources
                    ?.narrative &&
                  !isUnknown(
                    facts.fieldSources
                      .narrative
                  )
                    ? `<span class="fact-source">${escapeHtml(
                        String(
                          facts.fieldSources
                            .narrative
                        )
                      )}</span>`
                    : ''
                }

              </div>

            </div>

          </section>
        `);
      }


      // =====================================================
      // FINAL HTML
      // =====================================================

      return parts.join('');


    } catch (error) {

      console.warn(
        'Unable to parse extractedFacts JSON:',
        error
      );

      return `
        <div class="fact-fallback">
          ${this.escapeText(rawFacts)}
        </div>
      `;
    }
  }


  // =========================================================
  // SAFE TEXT ESCAPE
  // =========================================================

  private escapeText(
    value: string
  ): string {

    return value
      .replace(
        /&/g,
        '&amp;'
      )
      .replace(
        /</g,
        '&lt;'
      )
      .replace(
        />/g,
        '&gt;'
      )
      .replace(
        /"/g,
        '&quot;'
      )
      .replace(
        /'/g,
        '&#039;'
      );
  }

}