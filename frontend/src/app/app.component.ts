import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Claim, ClaimDocument, ClaimNote, ClaimService, ClaimStatus } from './claim.service';
import { forkJoin, Observable } from 'rxjs';

interface ClaimTrendPoint { day: number; x: number; y: number; value: number; }
interface ClaimTrendSeries { label: string; color: string; path: string; points: ClaimTrendPoint[]; }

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
  get currentMonthLabel(): string {
    return new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(new Date());
  }

  get chartSeries(): ClaimTrendSeries[] {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth() + 1;
    const lastDay = today.getDate();
    const eventDays = { expired: [] as number[], inProgress: [] as number[], new: [] as number[] };

    for (const claim of this.claims) {
      const created = this.localDateParts(claim.createdAt);
      if (created && created.year === year && created.month === month) {
        if (claim.status === 'NEW') eventDays.new.push(created.day);
        if (claim.status === 'IN_PROGRESS') eventDays.inProgress.push(created.day);
      }

      const expiry = this.localDateParts(claim.expiresAt);
      if (expiry && expiry.year === year && expiry.month === month && expiry.day < lastDay) {
        eventDays.expired.push(expiry.day);
      }
    }

    const seriesDefinitions = [
      { key: 'expired' as const, label: 'Expired', color: '#c43838' },
      { key: 'inProgress' as const, label: 'In progress', color: '#3478bd' },
      { key: 'new' as const, label: 'New', color: '#28845e' },
    ];
    const cumulativeValues = seriesDefinitions.map((definition) => {
      let runningTotal = 0;
      return Array.from({ length: lastDay }, (_, index) => {
        const day = index + 1;
        runningTotal += eventDays[definition.key].filter((eventDay) => eventDay === day).length;
        return { day, value: runningTotal };
      });
    });
    const scaleMaximum = Math.max(1, ...cumulativeValues.flatMap((values) => values.map((point) => point.value)));

    return seriesDefinitions.map((definition, index) => {
      const points = cumulativeValues[index].map(({ day, value }) => ({
        day,
        value,
        x: this.chartX(day),
        y: 194 - (value / scaleMaximum) * 165,
      }));
      return {
        ...definition,
        points,
        path: points.map((point) => `${point.x},${point.y}`).join(' '),
      };
    });
  }

  get chartScaleMaximum(): number {
    return Math.max(1, ...this.chartSeries.flatMap((series) => series.points.map((point) => point.value)));
  }

  get chartTicks(): number[] {
    const maximum = this.chartScaleMaximum;
    return [...new Set([0, Math.ceil(maximum / 3), Math.ceil((maximum * 2) / 3), maximum])];
  }

  get chartDayLabels(): number[] {
    const todayDay = new Date().getDate();
    return [...new Set([1, 7, 14, 21, 28, todayDay].filter((day) => day <= todayDay))];
  }

  chartX(day: number): number {
    const todayDay = new Date().getDate();
    return todayDay <= 1 ? 52 : 52 + ((day - 1) / (todayDay - 1)) * 826;
  }

  chartY(value: number): number {
    return 194 - (value / this.chartScaleMaximum) * 165;
  }

  private localDateParts(value?: string): { year: number; month: number; day: number } | null {
    if (!value) return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (!match) return null;
    return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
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