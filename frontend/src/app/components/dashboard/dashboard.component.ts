import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { DocumentService } from '../../services/document.service';
import { Document, CreateDocumentRequest } from '../../models/document.model';

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [CommonModule, FormsModule],
    template: `
    <div class="dashboard">
      <!-- Header -->
      <header class="header">
        <div class="container">
          <div class="header-content">
            <div class="header-left">
              <div class="logo-sm">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" stroke-width="2"/>
                  <path d="M2 17L12 22L22 17" stroke="currentColor" stroke-width="2"/>
                  <path d="M2 12L12 17L22 12" stroke="currentColor" stroke-width="2"/>
                </svg>
              </div>
              <div>
                <h1>Document Management</h1>
                <p class="text-muted">OPA Authorization Demo</p>
              </div>
            </div>
            
            <div class="header-right">
              <div class="user-info">
                <span class="badge" [class]="'badge-' + authService.user()?.role">
                  {{ authService.user()?.role | uppercase }}
                </span>
                <span class="username">{{ authService.user()?.username }}</span>
              </div>
              <button class="btn btn-outline" (click)="logout()">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16 17 21 12 16 7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <!-- Main Content -->
      <main class="main-content">
        <div class="container">
          <!-- Info Banner -->
          <div class="info-banner fade-in">
            <div class="info-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="16" x2="12" y2="12"/>
                <line x1="12" y1="8" x2="12.01" y2="8"/>
              </svg>
            </div>
            <div class="info-content">
              <h4>How OPA Authorization Works</h4>
              <p>Each action you take is authorized by Open Policy Agent. Your role ({{ authService.user()?.role }}) determines what you can do:</p>
              <ul>
                @if (authService.isAdmin()) {
                  <li>✅ Create, Read, Update, Delete all documents</li>
                  <li>✅ Access all classification levels (public, internal, confidential)</li>
                }
                @if (authService.isEditor()) {
                  <li>✅ Read all accessible documents</li>
                  <li>✅ Create new documents</li>
                  <li>✅ Update your own documents only</li>
                  <li>❌ Cannot delete documents</li>
                  <li>⚠️ Cannot access confidential documents</li>
                }
                @if (authService.isViewer()) {
                  <li>✅ Read public documents only</li>
                  <li>❌ Cannot create, update, or delete</li>
                }
              </ul>
            </div>
          </div>

          <!-- Actions Bar -->
          <div class="actions-bar">
            <h2>Documents</h2>
            @if (authService.canCreate()) {
              <button class="btn btn-primary" (click)="showCreateModal.set(true)">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="12" y1="5" x2="12" y2="19"/>
                  <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                New Document
              </button>
            }
          </div>

          <!-- Documents Grid -->
          @if (isLoading()) {
            <div class="loading-state">
              <div class="spinner"></div>
              <p>Loading documents...</p>
            </div>
          } @else if (documents().length === 0) {
            <div class="empty-state">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
              </svg>
              <h3>No Documents Found</h3>
              <p>You don't have access to any documents, or none exist yet.</p>
            </div>
          } @else {
            <div class="documents-grid">
              @for (doc of documents(); track doc.id) {
                <div class="document-card fade-in" [class.is-owner]="doc.owner === authService.user()?.username">
                  <div class="card-header">
                    <span class="badge" [class]="'badge-' + doc.classification">
                      {{ doc.classification }}
                    </span>
                    @if (doc.owner === authService.user()?.username) {
                      <span class="owner-badge">Owner</span>
                    }
                  </div>
                  
                  <h3 class="card-title">{{ doc.title }}</h3>
                  <p class="card-content">{{ doc.content }}</p>
                  
                  <div class="card-meta">
                    <span class="meta-item">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                        <circle cx="12" cy="7" r="4"/>
                      </svg>
                      {{ doc.owner }}
                    </span>
                  </div>

                  <!-- Permission Indicators -->
                  <div class="permissions">
                    <span class="perm" [class.allowed]="doc.canRead" [class.denied]="!doc.canRead">
                      👁️ Read
                    </span>
                    <span class="perm" [class.allowed]="doc.canUpdate" [class.denied]="!doc.canUpdate">
                      ✏️ Edit
                    </span>
                    <span class="perm" [class.allowed]="doc.canDelete" [class.denied]="!doc.canDelete">
                      🗑️ Delete
                    </span>
                  </div>

                  <!-- Actions -->
                  <div class="card-actions">
                    @if (doc.canUpdate) {
                      <button class="btn btn-sm btn-outline" (click)="editDocument(doc)">
                        Edit
                      </button>
                    }
                    @if (doc.canDelete) {
                      <button class="btn btn-sm btn-danger" (click)="deleteDocument(doc)">
                        Delete
                      </button>
                    }
                    <button class="btn btn-sm btn-outline" (click)="showOpaDecision(doc)">
                      View Policy
                    </button>
                  </div>
                </div>
              }
            </div>
          }

          <!-- OPA Decision Panel -->
          @if (selectedDocument()) {
            <div class="policy-panel fade-in">
              <div class="panel-header">
                <h3>OPA Policy Decision</h3>
                <button class="btn-close" (click)="selectedDocument.set(null)">×</button>
              </div>
              <div class="panel-content">
                <pre><code>{{ opaDecision() | json }}</code></pre>
              </div>
            </div>
          }
        </div>
      </main>

      <!-- Create/Edit Modal -->
      @if (showCreateModal() || showEditModal()) {
        <div class="modal-overlay" (click)="closeModal()">
          <div class="modal fade-in" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>{{ showEditModal() ? 'Edit' : 'Create' }} Document</h3>
              <button class="btn-close" (click)="closeModal()">×</button>
            </div>
            <form class="modal-body" (ngSubmit)="saveDocument()">
              <div class="form-group">
                <label class="form-label">Title</label>
                <input type="text" class="form-input" [(ngModel)]="formData.title" name="title" required>
              </div>
              <div class="form-group">
                <label class="form-label">Content</label>
                <textarea class="form-input" [(ngModel)]="formData.content" name="content" rows="4" required></textarea>
              </div>
              <div class="form-group">
                <label class="form-label">Classification</label>
                <select class="form-select" [(ngModel)]="formData.classification" name="classification">
                  <option value="public">Public</option>
                  <option value="internal">Internal</option>
                  <option value="confidential">Confidential</option>
                </select>
              </div>
              <div class="modal-actions">
                <button type="button" class="btn btn-outline" (click)="closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">
                  {{ showEditModal() ? 'Update' : 'Create' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
    styles: [`
    .dashboard {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }

    /* Header */
    .header {
      background: rgba(15, 23, 42, 0.95);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--border-dark);
      padding: var(--space-md) 0;
      position: sticky;
      top: 0;
      z-index: 100;
    }

    .header-content {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: var(--space-md);
    }

    .logo-sm {
      width: 40px;
      height: 40px;
      background: linear-gradient(135deg, var(--primary-500), var(--primary-600));
      border-radius: var(--radius-md);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
    }

    .logo-sm svg {
      width: 20px;
      height: 20px;
    }

    .header-left h1 {
      font-size: 1.25rem;
      margin: 0;
    }

    .header-left p {
      font-size: 0.75rem;
      margin: 0;
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: var(--space-lg);
    }

    .user-info {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
    }

    .username {
      color: var(--gray-300);
      font-weight: 500;
    }

    /* Main Content */
    .main-content {
      flex: 1;
      padding: var(--space-xl) 0;
    }

    /* Info Banner */
    .info-banner {
      display: flex;
      gap: var(--space-lg);
      background: rgba(59, 130, 246, 0.1);
      border: 1px solid rgba(59, 130, 246, 0.3);
      border-radius: var(--radius-lg);
      padding: var(--space-lg);
      margin-bottom: var(--space-xl);
    }

    .info-icon {
      color: var(--primary-400);
      flex-shrink: 0;
    }

    .info-content h4 {
      font-size: 1rem;
      margin-bottom: var(--space-sm);
    }

    .info-content p {
      color: var(--gray-400);
      font-size: 0.875rem;
      margin-bottom: var(--space-sm);
    }

    .info-content ul {
      list-style: none;
      padding: 0;
      margin: 0;
      font-size: 0.875rem;
      color: var(--gray-300);
    }

    .info-content li {
      padding: var(--space-xs) 0;
    }

    /* Actions Bar */
    .actions-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: var(--space-lg);
    }

    .actions-bar h2 {
      font-size: 1.5rem;
      margin: 0;
    }

    /* Documents Grid */
    .documents-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: var(--space-lg);
    }

    .document-card {
      background: var(--bg-dark-card);
      border: 1px solid var(--border-dark);
      border-radius: var(--radius-lg);
      padding: var(--space-lg);
      transition: all var(--transition-normal);
    }

    .document-card:hover {
      border-color: var(--primary-600);
      transform: translateY(-2px);
      box-shadow: var(--shadow-lg);
    }

    .document-card.is-owner {
      border-color: rgba(16, 185, 129, 0.3);
    }

    .card-header {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
      margin-bottom: var(--space-md);
    }

    .owner-badge {
      font-size: 0.625rem;
      padding: 2px 8px;
      background: rgba(16, 185, 129, 0.2);
      color: var(--success-500);
      border-radius: var(--radius-full);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .card-title {
      font-size: 1.125rem;
      margin-bottom: var(--space-sm);
    }

    .card-content {
      color: var(--gray-400);
      font-size: 0.875rem;
      line-height: 1.5;
      margin-bottom: var(--space-md);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .card-meta {
      display: flex;
      gap: var(--space-md);
      margin-bottom: var(--space-md);
      font-size: 0.75rem;
      color: var(--gray-500);
    }

    .meta-item {
      display: flex;
      align-items: center;
      gap: var(--space-xs);
    }

    /* Permissions */
    .permissions {
      display: flex;
      gap: var(--space-sm);
      margin-bottom: var(--space-md);
      flex-wrap: wrap;
    }

    .perm {
      font-size: 0.75rem;
      padding: 4px 8px;
      border-radius: var(--radius-sm);
      background: var(--bg-dark);
    }

    .perm.allowed {
      background: rgba(16, 185, 129, 0.1);
      color: var(--success-500);
    }

    .perm.denied {
      background: rgba(239, 68, 68, 0.1);
      color: var(--danger-500);
      text-decoration: line-through;
      opacity: 0.6;
    }

    /* Card Actions */
    .card-actions {
      display: flex;
      gap: var(--space-sm);
      flex-wrap: wrap;
    }

    /* Loading & Empty States */
    .loading-state, .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: var(--space-2xl);
      color: var(--gray-500);
    }

    .empty-state svg {
      margin-bottom: var(--space-lg);
      opacity: 0.5;
    }

    .empty-state h3 {
      margin-bottom: var(--space-sm);
    }

    /* Policy Panel */
    .policy-panel {
      margin-top: var(--space-xl);
      background: var(--bg-dark-card);
      border: 1px solid var(--border-dark);
      border-radius: var(--radius-lg);
      overflow: hidden;
    }

    .panel-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--space-md) var(--space-lg);
      background: var(--bg-dark);
      border-bottom: 1px solid var(--border-dark);
    }

    .panel-header h3 {
      font-size: 1rem;
      margin: 0;
    }

    .btn-close {
      background: none;
      border: none;
      color: var(--gray-400);
      font-size: 1.5rem;
      cursor: pointer;
      padding: 0;
      line-height: 1;
    }

    .btn-close:hover {
      color: white;
    }

    .panel-content {
      padding: var(--space-lg);
    }

    .panel-content pre {
      background: var(--bg-dark);
      padding: var(--space-md);
      border-radius: var(--radius-md);
      overflow-x: auto;
      font-size: 0.75rem;
      color: var(--gray-300);
    }

    /* Modal */
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.7);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: var(--space-lg);
    }

    .modal {
      background: var(--bg-dark-card);
      border: 1px solid var(--border-dark);
      border-radius: var(--radius-xl);
      width: 100%;
      max-width: 500px;
      box-shadow: var(--shadow-xl);
    }

    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--space-lg);
      border-bottom: 1px solid var(--border-dark);
    }

    .modal-header h3 {
      margin: 0;
    }

    .modal-body {
      padding: var(--space-lg);
    }

    .modal-actions {
      display: flex;
      gap: var(--space-md);
      justify-content: flex-end;
      margin-top: var(--space-lg);
    }
  `]
})
export class DashboardComponent implements OnInit {
    documents = signal<Document[]>([]);
    isLoading = signal(true);
    showCreateModal = signal(false);
    showEditModal = signal(false);
    selectedDocument = signal<Document | null>(null);
    opaDecision = signal<any>(null);

    formData: CreateDocumentRequest = {
        title: '',
        content: '',
        classification: 'public'
    };

    editingId: string | null = null;

    constructor(
        public authService: AuthService,
        private documentService: DocumentService
    ) { }

    ngOnInit(): void {
        this.loadDocuments();
    }

    loadDocuments(): void {
        this.isLoading.set(true);
        this.documentService.getAll().subscribe({
            next: (docs) => {
                this.documents.set(docs);
                this.isLoading.set(false);
            },
            error: (err) => {
                console.error('Failed to load documents:', err);
                this.isLoading.set(false);
            }
        });
    }

    logout(): void {
        this.authService.logout();
    }

    editDocument(doc: Document): void {
        this.editingId = doc.id;
        this.formData = {
            title: doc.title,
            content: doc.content,
            classification: doc.classification
        };
        this.showEditModal.set(true);
    }

    deleteDocument(doc: Document): void {
        if (confirm(`Are you sure you want to delete "${doc.title}"?`)) {
            this.documentService.delete(doc.id).subscribe({
                next: () => {
                    this.loadDocuments();
                },
                error: (err) => {
                    alert(err.error?.error || 'Failed to delete document');
                }
            });
        }
    }

    showOpaDecision(doc: Document): void {
        this.selectedDocument.set(doc);
        this.documentService.getPermissions(doc.id).subscribe({
            next: (decision) => {
                this.opaDecision.set(decision);
            },
            error: (err) => {
                this.opaDecision.set({ error: 'Failed to fetch OPA decision' });
            }
        });
    }

    saveDocument(): void {
        if (this.showEditModal() && this.editingId) {
            this.documentService.update(this.editingId, this.formData).subscribe({
                next: () => {
                    this.closeModal();
                    this.loadDocuments();
                },
                error: (err) => {
                    alert(err.error?.error || 'Failed to update document');
                }
            });
        } else {
            this.documentService.create(this.formData).subscribe({
                next: () => {
                    this.closeModal();
                    this.loadDocuments();
                },
                error: (err) => {
                    alert(err.error?.error || 'Failed to create document');
                }
            });
        }
    }

    closeModal(): void {
        this.showCreateModal.set(false);
        this.showEditModal.set(false);
        this.editingId = null;
        this.formData = { title: '', content: '', classification: 'public' };
    }
}
