import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Claim, ClaimDocument, ClaimNote, ClaimService } from './claim.service';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule],
  template: `
    <main class="page-shell">
      <header class="page-header">
        <div>
          <p class="eyebrow">CLAIMS MANAGEMENT</p>
          <h1>Claims</h1>
          <p class="subtitle">Review claim status and upcoming expiry dates.</p>
        </div>
        <button type="button" class="refresh-button" (click)="loadClaims()">Refresh</button>
      </header>

      <section class="summary" aria-label="Claim expiry summary">
        <div class="summary-card expired-card"><span>Expired</span><strong>{{ expiredCount }}</strong></div>
        <div class="summary-card soon-card"><span>Due within 5 days</span><strong>{{ dueSoonCount }}</strong></div>
        <div class="summary-card later-card"><span>Long term</span><strong>{{ longTermCount }}</strong></div>
      </section>

      <p *ngIf="loading" class="message">Loading claims…</p>
      <p *ngIf="error" class="message error-message">{{ error }}</p>
      <section *ngIf="!loading && !error" class="table-card">
        <div class="table-heading">
          <h2>All claims</h2>
          <span>{{ claims.length }} records</span>
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Claim number</th>
                <th>Claim</th>
                <th>Status</th>
                <th>Created</th>
                <th>Expiry</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let claim of claims" class="claim-row" tabindex="0" (click)="openClaim(claim)" (keydown.enter)="openClaim(claim)" [class.selected-row]="selectedClaim?.id === claim.id">
                <td class="claim-number">{{ claim.claimNumber }}</td>
                <td>
                  <strong>{{ claim.title }}</strong>
                  <span class="description">{{ claim.description }}</span>
                </td>
                <td><span class="status-pill">{{ claim.status.replace('_', ' ') }}</span></td>
                <td>{{ claim.createdAt ? (claim.createdAt | date:'mediumDate') : '—' }}</td>
                <td>
                  <strong>{{ claim.expiresAt ? (claim.expiresAt | date:'mediumDate') : '—' }}</strong>
                  <span class="expiry-pill" [ngClass]="expiryClass(claim.expiresAt)">{{ expiryLabel(claim.expiresAt) }}</span>
                </td>
              </tr>
              <tr *ngIf="claims.length === 0"><td colspan="5" class="empty-state">No claims found.</td></tr>
            </tbody>
          </table>
        </div>
      </section>
      <section *ngIf="selectedClaim as selected" class="details-card" id="claim-details">
        <header class="details-heading">
          <div>
            <p class="eyebrow">CLAIM DETAILS</p>
            <h2>{{ selected.claimNumber }} · {{ selected.title }}</h2>
          </div>
          <button type="button" class="close-button" (click)="closeDetails()">Close</button>
        </header>
        <div class="claim-overview">
          <div><span>Status</span><strong>{{ selected.status.replace('_', ' ') }}</strong></div>
          <div><span>Created</span><strong>{{ selected.createdAt ? (selected.createdAt | date:'medium') : '—' }}</strong></div>
          <div><span>Expires</span><strong>{{ selected.expiresAt ? (selected.expiresAt | date:'mediumDate') : '—' }}</strong></div>
          <div class="overview-description"><span>Description</span><strong>{{ selected.description || 'No description provided.' }}</strong></div>
        </div>
        <p *ngIf="detailsLoading" class="message">Loading claim notes and documents…</p>
        <p *ngIf="detailsError" class="message error-message">{{ detailsError }}</p>
        <div *ngIf="!detailsLoading && !detailsError" class="detail-grid">
          <section class="detail-section">
            <div class="section-heading"><h3>Claim notes</h3><span>{{ notes.length }}</span></div>
            <div class="table-scroll" *ngIf="notes.length; else noNotes">
              <table class="detail-table">
                <thead><tr><th>Date</th><th>Note</th><th>Author</th></tr></thead>
                <tbody>
                  <tr *ngFor="let note of notes">
                    <td class="date-cell">{{ note.createdAt | date:'medium' }}</td>
                    <td>{{ note.note }}</td>
                    <td>{{ note.createdBy ? ('User ' + note.createdBy) : 'System' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ng-template #noNotes><p class="empty-detail">No notes have been added to this claim.</p></ng-template>
          </section>
          <section class="detail-section">
            <div class="section-heading"><h3>Documents</h3><span>{{ documents.length }}</span></div>
            <div class="table-scroll" *ngIf="documents.length; else noDocuments">
              <table class="detail-table">
                <thead><tr><th>File name</th><th>Uploaded</th></tr></thead>
                <tbody>
                  <tr *ngFor="let document of documents">
                    <td class="document-name">{{ document.fileName }}</td>
                    <td>{{ document.uploadedAt | date:'medium' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ng-template #noDocuments><p class="empty-detail">No documents have been attached to this claim.</p></ng-template>
          </section>
        </div>
      </section>
    </main>
  `,
  styles: [`
    :host { display: block; min-height: 100vh; background: #f4f6fa; color: #182230; font-family: Arial, sans-serif; }
    .page-shell { max-width: 1180px; margin: 0 auto; padding: 42px 28px 60px; }
    .page-header { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin-bottom: 28px; }
    .eyebrow { margin: 0 0 8px; color: #53657c; font-size: 12px; font-weight: 700; letter-spacing: .12em; }
    h1 { margin: 0; font-size: 34px; letter-spacing: -.03em; }
    .subtitle { margin: 8px 0 0; color: #66758a; }
    .refresh-button { border: 0; border-radius: 8px; background: #173e6b; color: white; padding: 11px 18px; font-weight: 700; cursor: pointer; }
    .summary { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin-bottom: 24px; }
    .summary-card, .table-card { border: 1px solid #e1e7ef; border-radius: 12px; background: white; box-shadow: 0 2px 8px #172b4d0a; }
    .summary-card { display: flex; justify-content: space-between; align-items: center; padding: 18px 20px; color: #53657c; }
    .summary-card strong { color: #182230; font-size: 24px; }
    .expired-card { border-left: 4px solid #c43838; }
    .soon-card { border-left: 4px solid #e28a16; }
    .later-card { border-left: 4px solid #28845e; }
    .table-heading { display: flex; justify-content: space-between; align-items: center; padding: 20px 22px; border-bottom: 1px solid #e8edf3; }
    .table-heading h2 { margin: 0; font-size: 18px; }
    .table-heading span, .description { color: #728096; font-size: 13px; }
    .table-scroll { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th { padding: 12px 16px; background: #f8fafc; color: #65758b; font-size: 11px; letter-spacing: .06em; text-transform: uppercase; white-space: nowrap; }
    td { padding: 16px; border-top: 1px solid #edf0f4; font-size: 14px; vertical-align: middle; }
    td:nth-child(2) { min-width: 270px; }
    .claim-number { color: #24558a; font-weight: 700; white-space: nowrap; }
    .description { display: block; margin-top: 5px; }
    .status-pill, .expiry-pill { display: inline-block; border-radius: 999px; padding: 5px 9px; font-size: 12px; font-weight: 700; white-space: nowrap; }
    .status-pill { background: #edf2f8; color: #40546c; }
    .expiry-pill { display: block; width: fit-content; margin-top: 6px; }
    .expiry-expired { background: #fdecec; color: #ad2727; }
    .expiry-soon { background: #fff3dc; color: #9a5900; }
    .expiry-later { background: #e8f5ef; color: #1e704c; }
    .message { padding: 18px; color: #53657c; }
    .error-message { color: #ad2727; }
    .empty-state { padding: 36px; color: #728096; text-align: center; }
    .claim-row { cursor: pointer; }
    .claim-row:hover, .claim-row:focus { background: #f2f7fc; outline: none; }
    .selected-row { background: #edf5ff; }
    .details-card { margin-top: 24px; border: 1px solid #e1e7ef; border-radius: 12px; background: white; box-shadow: 0 2px 8px #172b4d0a; }
    .details-heading { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 20px 22px; border-bottom: 1px solid #e8edf3; }
    .details-heading h2 { margin: 0; font-size: 21px; }
    .close-button { border: 1px solid #d8e0e9; border-radius: 8px; background: white; padding: 9px 14px; color: #42536a; font-weight: 700; cursor: pointer; }
    .claim-overview { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; padding: 20px 22px; border-bottom: 1px solid #e8edf3; }
    .claim-overview div { display: flex; flex-direction: column; gap: 6px; }
    .claim-overview span { color: #728096; font-size: 12px; text-transform: uppercase; letter-spacing: .05em; }
    .claim-overview strong { font-size: 14px; font-weight: 600; }
    .overview-description { grid-column: 1 / -1; }
    .detail-grid { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 18px; padding: 18px; }
    .detail-section { min-width: 0; border: 1px solid #e8edf3; border-radius: 9px; overflow: hidden; }
    .section-heading { display: flex; align-items: center; justify-content: space-between; padding: 14px 16px; border-bottom: 1px solid #e8edf3; }
    .section-heading h3 { margin: 0; font-size: 15px; }
    .section-heading span { color: #728096; font-size: 13px; }
    .detail-table th, .detail-table td { padding: 12px; }
    .date-cell { min-width: 140px; white-space: nowrap; }
    .document-name { color: #24558a; font-weight: 600; }
    .empty-detail { padding: 18px 16px; margin: 0; color: #728096; font-size: 14px; }
    @media (max-width: 640px) { .page-shell { padding: 28px 14px; } .summary { grid-template-columns: 1fr; gap: 10px; } .page-header { align-items: flex-start; } .claim-overview, .detail-grid { grid-template-columns: 1fr; } h1 { font-size: 29px; } }
  `],
})
export class AppComponent implements OnInit {
  claims: Claim[] = [];
  loading = true;
  error = '';
  selectedClaim: Claim | null = null;
  notes: ClaimNote[] = [];
  documents: ClaimDocument[] = [];
  detailsLoading = false;
  detailsError = '';

  constructor(private readonly claimService: ClaimService) {}

  ngOnInit(): void {
    this.loadClaims();
  }

  loadClaims(): void {
    this.loading = true;
    this.error = '';
    this.claimService.getAllClaims().subscribe({
      next: (claims) => {
        this.claims = claims;
        this.loading = false;
      },
      error: () => {
        this.error = 'Could not load claims. Make sure the Spring Boot API is running on port 8080.';
        this.loading = false;
      },
    });
  }

  openClaim(claim: Claim): void {
    if (claim.id == null) return;
    this.selectedClaim = claim;
    this.notes = [];
    this.documents = [];
    this.detailsLoading = true;
    this.detailsError = '';
    forkJoin({
      notes: this.claimService.getNotes(claim.id),
      documents: this.claimService.getDocuments(claim.id),
    }).subscribe({
      next: ({ notes, documents }) => {
        this.notes = notes;
        this.documents = documents;
        this.detailsLoading = false;
      },
      error: () => {
        this.detailsError = 'Could not load the notes and documents for this claim.';
        this.detailsLoading = false;
      },
    });
  }

  closeDetails(): void {
    this.selectedClaim = null;
    this.notes = [];
    this.documents = [];
    this.detailsError = '';
  }
  get expiredCount(): number {
    return this.claims.filter((claim) => this.daysUntilExpiry(claim.expiresAt) < 0).length;
  }

  get dueSoonCount(): number {
    return this.claims.filter((claim) => {
      const days = this.daysUntilExpiry(claim.expiresAt);
      return days >= 0 && days <= 5;
    }).length;
  }

  get longTermCount(): number {
    return this.claims.filter((claim) => this.daysUntilExpiry(claim.expiresAt) > 300).length;
  }

  expiryLabel(value?: string): string {
    if (!value) return 'No expiry date';
    const days = this.daysUntilExpiry(value);
    if (days < 0) return `Expired ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} ago`;
    if (days === 0) return 'Expires today';
    if (days <= 5) return `Expires in ${days} day${days === 1 ? '' : 's'}`;
    if (days > 700) return 'About 2 years';
    return `In ${days} days`;
  }

  expiryClass(value?: string): string {
    const days = this.daysUntilExpiry(value);
    if (days < 0) return 'expiry-expired';
    if (days <= 5) return 'expiry-soon';
    return 'expiry-later';
  }

  private daysUntilExpiry(value?: string): number {
    if (!value) return Number.MAX_SAFE_INTEGER;
    const expiry = new Date(`${value}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((expiry.getTime() - today.getTime()) / 86400000);
  }
}