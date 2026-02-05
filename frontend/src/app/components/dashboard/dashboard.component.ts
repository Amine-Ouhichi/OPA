import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { DocumentService } from '../../services/document.service';
import { EditRequestService } from '../../services/edit-request.service';
import { Document, CreateDocumentRequest, EditRequest, CreateEditRequest } from '../../models/document.model';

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
                  <li>✅ <strong>Approve or reject edit requests</strong> from editors</li>
                }
                @if (authService.isEditor()) {
                  <li>✅ Read all accessible documents</li>
                  <li>✅ Create new documents</li>
                  <li>✅ Update your own documents only</li>
                  <li>✅ <strong>Request edits</strong> on other users' documents (requires admin approval)</li>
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

          <!-- Approval Queue for Admins -->
          @if (authService.isAdmin() && pendingRequests().length > 0) {
            <div class="approval-section fade-in">
              <div class="section-header">
                <h2>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                  </svg>
                  Approval Queue
                </h2>
                <span class="count-badge">{{ pendingRequests().length }}</span>
              </div>
              <div class="requests-grid">
                @for (request of pendingRequests(); track request.id) {
                  <div class="request-card pending">
                    <div class="request-header">
                      <span class="status-badge pending">⏳ Pending</span>
                      <span class="requester">by {{ request.requestedBy }}</span>
                    </div>
                    <h4>Edit: {{ request.originalDocumentTitle }}</h4>
                    <div class="proposed-changes">
                      <p><strong>Proposed Title:</strong> {{ request.proposedTitle }}</p>
                      <p><strong>Proposed Content:</strong> {{ request.proposedContent | slice:0:100 }}...</p>
                      <p><strong>Classification:</strong> {{ request.proposedClassification }}</p>
                    </div>
                    <div class="request-meta">
                      Requested {{ formatDate(request.createdAt) }}
                    </div>
                    <div class="request-actions">
                      <button class="btn btn-sm btn-success" (click)="approveRequest(request)">
                        ✓ Approve
                      </button>
                      <button class="btn btn-sm btn-danger" (click)="openRejectModal(request)">
                        ✗ Reject
                      </button>
                    </div>
                  </div>
                }
              </div>
            </div>
          }

          <!-- My Edit Requests for Editors -->
          @if (authService.isEditor() && myRequests().length > 0) {
            <div class="my-requests-section fade-in">
              <div class="section-header">
                <h2>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                    <line x1="12" y1="18" x2="12" y2="12"/>
                    <line x1="9" y1="15" x2="15" y2="15"/>
                  </svg>
                  My Edit Requests
                </h2>
              </div>
              <div class="requests-list">
                @for (request of myRequests(); track request.id) {
                  <div class="request-item" [class]="'status-' + request.status.toLowerCase()">
                    <div class="request-info">
                      <span class="status-badge" [class]="request.status.toLowerCase()">
                        @if (request.status === 'PENDING') { ⏳ Pending }
                        @else if (request.status === 'APPROVED') { ✓ Approved }
                        @else { ✗ Rejected }
                      </span>
                      <span class="request-title">{{ request.originalDocumentTitle }}</span>
                      <span class="request-date">{{ formatDate(request.createdAt) }}</span>
                    </div>
                    @if (request.status === 'REJECTED' && request.reviewComment) {
                      <div class="reject-comment">
                        <strong>Reason:</strong> {{ request.reviewComment }}
                      </div>
                    }
                    @if (request.status === 'PENDING') {
                      <button class="btn btn-sm btn-outline" (click)="cancelRequest(request)">
                        Cancel
                      </button>
                    }
                  </div>
                }
              </div>
            </div>
          }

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
                    @if (doc.canRequestEdit) {
                      <span class="perm escalate">
                        📝 Request Edit
                      </span>
                    }
                  </div>

                  <!-- Actions -->
                  <div class="card-actions">
                    @if (doc.canUpdate) {
                      <button class="btn btn-sm btn-outline" (click)="editDocument(doc)">
                        Edit
                      </button>
                    }
                    @if (doc.canRequestEdit) {
                      <button class="btn btn-sm btn-warning" (click)="requestEdit(doc)">
                        📝 Request Edit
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

      <!-- Request Edit Modal -->
      @if (showRequestEditModal()) {
        <div class="modal-overlay" (click)="closeRequestEditModal()">
          <div class="modal fade-in" (click)="$event.stopPropagation()">
            <div class="modal-header escalation">
              <h3>📝 Request Edit</h3>
              <button class="btn-close" (click)="closeRequestEditModal()">×</button>
            </div>
            <div class="modal-info">
              <p>You're requesting to edit <strong>{{ requestEditDoc?.title }}</strong> (owned by {{ requestEditDoc?.owner }})</p>
              <p class="info-text">Your changes will be submitted for admin approval.</p>
            </div>
            <form class="modal-body" (ngSubmit)="submitEditRequest()">
              <div class="form-group">
                <label class="form-label">Proposed Title</label>
                <input type="text" class="form-input" [(ngModel)]="editRequestData.proposedTitle" name="proposedTitle" required>
              </div>
              <div class="form-group">
                <label class="form-label">Proposed Content</label>
                <textarea class="form-input" [(ngModel)]="editRequestData.proposedContent" name="proposedContent" rows="4" required></textarea>
              </div>
              <div class="form-group">
                <label class="form-label">Classification</label>
                <select class="form-select" [(ngModel)]="editRequestData.proposedClassification" name="proposedClassification">
                  <option value="public">Public</option>
                  <option value="internal">Internal</option>
                  <option value="confidential">Confidential</option>
                </select>
              </div>
              <div class="modal-actions">
                <button type="button" class="btn btn-outline" (click)="closeRequestEditModal()">Cancel</button>
                <button type="submit" class="btn btn-warning">
                  Submit for Approval
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Reject Modal -->
      @if (showRejectModal()) {
        <div class="modal-overlay" (click)="closeRejectModal()">
          <div class="modal fade-in" (click)="$event.stopPropagation()">
            <div class="modal-header reject">
              <h3>✗ Reject Edit Request</h3>
              <button class="btn-close" (click)="closeRejectModal()">×</button>
            </div>
            <form class="modal-body" (ngSubmit)="submitReject()">
              <div class="form-group">
                <label class="form-label">Reason for rejection (optional)</label>
                <textarea class="form-input" [(ngModel)]="rejectComment" name="rejectComment" rows="3" 
                  placeholder="Provide feedback to the editor..."></textarea>
              </div>
              <div class="modal-actions">
                <button type="button" class="btn btn-outline" (click)="closeRejectModal()">Cancel</button>
                <button type="submit" class="btn btn-danger">
                  Reject Request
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

    /* Approval Section */
    .approval-section, .my-requests-section {
      background: var(--bg-dark-card);
      border: 1px solid var(--border-dark);
      border-radius: var(--radius-lg);
      padding: var(--space-lg);
      margin-bottom: var(--space-xl);
    }

    .approval-section {
      border-color: rgba(245, 158, 11, 0.3);
      background: rgba(245, 158, 11, 0.05);
    }

    .section-header {
      display: flex;
      align-items: center;
      gap: var(--space-md);
      margin-bottom: var(--space-lg);
    }

    .section-header h2 {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
      font-size: 1.25rem;
      margin: 0;
    }

    .count-badge {
      background: var(--warning-500);
      color: var(--bg-dark);
      font-size: 0.75rem;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: var(--radius-full);
    }

    .requests-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: var(--space-md);
    }

    .request-card {
      background: var(--bg-dark);
      border: 1px solid var(--border-dark);
      border-radius: var(--radius-md);
      padding: var(--space-md);
    }

    .request-card.pending {
      border-color: rgba(245, 158, 11, 0.5);
    }

    .request-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: var(--space-sm);
    }

    .status-badge {
      font-size: 0.75rem;
      padding: 2px 8px;
      border-radius: var(--radius-full);
      font-weight: 500;
    }

    .status-badge.pending {
      background: rgba(245, 158, 11, 0.2);
      color: var(--warning-500);
    }

    .status-badge.approved {
      background: rgba(16, 185, 129, 0.2);
      color: var(--success-500);
    }

    .status-badge.rejected {
      background: rgba(239, 68, 68, 0.2);
      color: var(--danger-500);
    }

    .requester {
      font-size: 0.75rem;
      color: var(--gray-500);
    }

    .request-card h4 {
      font-size: 1rem;
      margin-bottom: var(--space-sm);
    }

    .proposed-changes {
      background: var(--bg-dark-card);
      border-radius: var(--radius-sm);
      padding: var(--space-sm);
      margin-bottom: var(--space-sm);
      font-size: 0.75rem;
    }

    .proposed-changes p {
      margin: var(--space-xs) 0;
      color: var(--gray-400);
    }

    .request-meta {
      font-size: 0.75rem;
      color: var(--gray-500);
      margin-bottom: var(--space-md);
    }

    .request-actions {
      display: flex;
      gap: var(--space-sm);
    }

    /* My Requests Section */
    .requests-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-sm);
    }

    .request-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: var(--bg-dark);
      border: 1px solid var(--border-dark);
      border-radius: var(--radius-md);
      padding: var(--space-md);
    }

    .request-item.status-approved {
      border-color: rgba(16, 185, 129, 0.3);
    }

    .request-item.status-rejected {
      border-color: rgba(239, 68, 68, 0.3);
    }

    .request-info {
      display: flex;
      align-items: center;
      gap: var(--space-md);
    }

    .request-title {
      font-weight: 500;
    }

    .request-date {
      font-size: 0.75rem;
      color: var(--gray-500);
    }

    .reject-comment {
      font-size: 0.875rem;
      color: var(--danger-400);
      margin-left: var(--space-md);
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

    .perm.escalate {
      background: rgba(245, 158, 11, 0.2);
      color: var(--warning-500);
      font-weight: 500;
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

    .modal-header.escalation {
      background: rgba(245, 158, 11, 0.1);
      border-bottom-color: rgba(245, 158, 11, 0.3);
    }

    .modal-header.reject {
      background: rgba(239, 68, 68, 0.1);
      border-bottom-color: rgba(239, 68, 68, 0.3);
    }

    .modal-header h3 {
      margin: 0;
    }

    .modal-info {
      padding: var(--space-md) var(--space-lg);
      background: var(--bg-dark);
      border-bottom: 1px solid var(--border-dark);
    }

    .modal-info p {
      margin: 0;
      font-size: 0.875rem;
    }

    .modal-info .info-text {
      color: var(--warning-500);
      margin-top: var(--space-xs);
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

    /* Button variants */
    .btn-success {
      background: var(--success-500);
      color: white;
    }

    .btn-success:hover {
      background: var(--success-600);
    }

    .btn-warning {
      background: var(--warning-500);
      color: var(--bg-dark);
    }

    .btn-warning:hover {
      background: rgba(245, 158, 11, 0.8);
    }
  `]
})
export class DashboardComponent implements OnInit {
  documents = signal<Document[]>([]);
  isLoading = signal(true);
  showCreateModal = signal(false);
  showEditModal = signal(false);
  showRequestEditModal = signal(false);
  showRejectModal = signal(false);
  selectedDocument = signal<Document | null>(null);
  opaDecision = signal<any>(null);

  // Edit requests
  pendingRequests = signal<EditRequest[]>([]);
  myRequests = signal<EditRequest[]>([]);
  requestEditDoc: Document | null = null;
  rejectingRequest: EditRequest | null = null;
  rejectComment = '';

  formData: CreateDocumentRequest = {
    title: '',
    content: '',
    classification: 'public'
  };

  editRequestData: Omit<CreateEditRequest, 'documentId'> = {
    proposedTitle: '',
    proposedContent: '',
    proposedClassification: 'public'
  };

  editingId: string | null = null;

  constructor(
    public authService: AuthService,
    private documentService: DocumentService,
    private editRequestService: EditRequestService
  ) { }

  ngOnInit(): void {
    this.loadDocuments();
    this.loadEditRequests();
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

  loadEditRequests(): void {
    // Load pending requests for admin
    if (this.authService.isAdmin()) {
      this.editRequestService.getAllPending().subscribe({
        next: (requests) => this.pendingRequests.set(requests),
        error: (err) => console.error('Failed to load pending requests:', err)
      });
    }

    // Load my requests for editor
    if (this.authService.isEditor()) {
      this.editRequestService.getMyRequests().subscribe({
        next: (requests) => this.myRequests.set(requests),
        error: (err) => console.error('Failed to load my requests:', err)
      });
    }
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

  // ============================================================
  // ESCALATION WORKFLOW METHODS
  // ============================================================

  requestEdit(doc: Document): void {
    this.requestEditDoc = doc;
    this.editRequestData = {
      proposedTitle: doc.title,
      proposedContent: doc.content,
      proposedClassification: doc.classification
    };
    this.showRequestEditModal.set(true);
  }

  closeRequestEditModal(): void {
    this.showRequestEditModal.set(false);
    this.requestEditDoc = null;
    this.editRequestData = { proposedTitle: '', proposedContent: '', proposedClassification: 'public' };
  }

  submitEditRequest(): void {
    if (!this.requestEditDoc) return;

    const request: CreateEditRequest = {
      documentId: this.requestEditDoc.id,
      ...this.editRequestData
    };

    this.editRequestService.create(request).subscribe({
      next: () => {
        this.closeRequestEditModal();
        this.loadEditRequests();
        alert('Edit request submitted! Waiting for admin approval.');
      },
      error: (err) => {
        alert(err.error?.error || 'Failed to submit edit request');
      }
    });
  }

  approveRequest(request: EditRequest): void {
    if (confirm(`Approve changes to "${request.originalDocumentTitle}"?`)) {
      this.editRequestService.approve(request.id).subscribe({
        next: () => {
          this.loadEditRequests();
          this.loadDocuments();
          alert('Edit request approved! Document has been updated.');
        },
        error: (err) => {
          alert(err.error?.error || 'Failed to approve edit request');
        }
      });
    }
  }

  openRejectModal(request: EditRequest): void {
    this.rejectingRequest = request;
    this.rejectComment = '';
    this.showRejectModal.set(true);
  }

  closeRejectModal(): void {
    this.showRejectModal.set(false);
    this.rejectingRequest = null;
    this.rejectComment = '';
  }

  submitReject(): void {
    if (!this.rejectingRequest) return;

    this.editRequestService.reject(this.rejectingRequest.id, this.rejectComment).subscribe({
      next: () => {
        this.closeRejectModal();
        this.loadEditRequests();
        alert('Edit request rejected.');
      },
      error: (err) => {
        alert(err.error?.error || 'Failed to reject edit request');
      }
    });
  }

  cancelRequest(request: EditRequest): void {
    if (confirm('Cancel this edit request?')) {
      this.editRequestService.cancel(request.id).subscribe({
        next: () => {
          this.loadEditRequests();
        },
        error: (err) => {
          alert(err.error?.error || 'Failed to cancel edit request');
        }
      });
    }
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}
