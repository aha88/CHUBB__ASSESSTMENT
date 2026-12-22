import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Claim, ClaimDocument, ClaimNote, ClaimService, ClaimStatus } from './claim.service';
import { forkJoin, Observable } from 'rxjs';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: 'app.component.html',
  styleUrl: 'app.component.scss',
})
export class AppComponent implements OnInit {
  claims: Claim[] = [];
  loading = true;
  error = '';
  searchClaimNumber = '';
  showAddModal = false;
  savingClaim = false;
  addError = '';
  submissionNotice = '';
  initialNote = '';
  selectedFiles: File[] = [];
  newClaim: Claim = this.emptyClaim();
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

  get filteredClaims(): Claim[] {
    const query = this.searchClaimNumber.trim().toLowerCase();
    if (!query) return this.claims;
    return this.claims.filter((claim) => claim.claimNumber.toLowerCase().includes(query));
  }

  openAddClaim(): void {
    this.newClaim = this.emptyClaim();
    this.addError = '';
    this.showAddModal = true;
  }

  closeAddClaim(): void {
    if (this.savingClaim) return;
    this.showAddModal = false;
    this.addError = '';
  }

  submitClaim(): void {
    this.savingClaim = true;
    this.addError = '';
    this.submissionNotice = '';
    const payload: Claim = {
      ...this.newClaim,
      expiresAt: this.newClaim.expiresAt || undefined,
    };
    this.claimService.createClaim(payload).subscribe({
      next: (claim) => {
        this.claims = [claim, ...this.claims];
        const relatedSaves: Observable<unknown>[] = [];
        const noteText = this.initialNote.trim();
        if (noteText) relatedSaves.push(this.claimService.addNote(claim.id!, noteText));
        for (const file of this.selectedFiles) {
          relatedSaves.push(this.claimService.uploadDocument(claim.id!, file));
        }
        if (relatedSaves.length === 0) {
          this.finishClaimSubmission();
          return;
        }
        forkJoin(relatedSaves).subscribe({
          next: () => this.finishClaimSubmission(),
          error: () => {
            this.finishClaimSubmission();
            this.submissionNotice = 'Claim saved, but the note or one or more documents could not be saved. Open the claim to check its details.';
          },
        });
      },
      error: () => {
        this.addError = 'Could not save this claim. Check the claim number and try again.';
        this.savingClaim = false;
      },
    });
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    const oversizedFile = files.find((file) => file.size > 10 * 1024 * 1024);
    if (oversizedFile) {
      this.selectedFiles = [];
      this.addError = `${oversizedFile.name} is larger than the 10 MB limit.`;
      input.value = '';
      return;
    }
    this.selectedFiles = files;
    this.addError = '';
  }

  get selectedFileNames(): string {
    return this.selectedFiles.map((file) => file.name).join(', ');
  }

  private finishClaimSubmission(): void {
    this.savingClaim = false;
    this.showAddModal = false;
    this.newClaim = this.emptyClaim();
    this.initialNote = '';
    this.selectedFiles = [];
  }
  private emptyClaim(): Claim {
    return { claimNumber: '', title: '', description: '', status: 'NEW', expiresAt: '' };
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

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.selectedClaim) this.closeDetails();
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