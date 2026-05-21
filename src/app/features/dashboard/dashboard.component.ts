import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AuthApi } from '../../core/api/auth.api';
import { DocumentApi } from '../../core/api/document.api';
import { UserListEntry } from '../../core/models/auth.models';
import { DocumentIndexEntry } from '../../core/models/classification.models';
import { AuthService, User } from '../../core/services/auth.service';
import { ButtonComponent } from '../../shared/ui/button/button.component';

type DashboardTab = 'documents' | 'users';
type WorkspaceUser = Pick<User, 'userId' | 'email' | 'userType'> & { name?: string };

@Component({
  selector: 'app-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, ButtonComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  private readonly authService = inject(AuthService);
  private readonly documentApi = inject(DocumentApi);
  private readonly authApi = inject(AuthApi);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly maxAutoRefreshes = 20;
  private readonly optimisticDocumentsByUser = new Map<string, DocumentIndexEntry[]>();
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;
  private refreshAttempts = 0;

  readonly state$ = this.authService.state$;
  readonly documents = signal<DocumentIndexEntry[]>([]);
  readonly users = signal<UserListEntry[]>([]);
  readonly selectedWorkspaceUser = signal<WorkspaceUser | null>(null);
  readonly loadingDocuments = signal(false);
  readonly refreshingClassification = signal(false);
  readonly uploading = signal(false);
  readonly saving = signal(false);
  readonly message = signal('');
  readonly error = signal('');
  readonly activeTab = signal<DashboardTab>('documents');
  readonly selectedFiles = signal<File[]>([]);

  readonly totalDocuments = computed(() => this.documents().length);
  readonly processedDocuments = computed(
    () => this.documents().filter((doc) => doc.status === 'processed').length
  );
  readonly pendingDocuments = computed(
    () => this.documents().filter((doc) => doc.status === 'pending' || doc.status === 'processing').length
  );
  readonly categories = computed(() => new Set(this.documents().map((doc) => doc.tema || 'General')).size);
  readonly selectedUser = computed(() => this.selectedWorkspaceUser());

  constructor() {
    this.destroyRef.onDestroy(() => this.clearDocumentRefresh());

    this.state$.pipe(takeUntilDestroyed()).subscribe((state) => {
      if (!state.user) {
        return;
      }

      if (!this.selectedWorkspaceUser()) {
        this.initializeForUser(state.user, this.isAdmin(state.user.userType));
      }
    });
  }

  async initializeForUser(user: User, isAdmin: boolean): Promise<void> {
    if (!this.selectedWorkspaceUser()) {
      this.selectedWorkspaceUser.set(user);
    }

    const workspace = this.selectedWorkspaceUser();
    await Promise.all([
      workspace ? this.loadDocuments(workspace.userId) : Promise.resolve(),
      isAdmin ? this.loadUsers(user.email) : Promise.resolve(),
    ]);
  }

  async loadUsers(requesterEmail: string): Promise<void> {
    try {
      const response = await firstValueFrom(this.authApi.listUsers(requesterEmail));
      const users = response.users || [];
      this.users.set(users);
    } catch (err) {
      console.error('Error cargando usuarios:', err);
      this.error.set('No se pudieron cargar los usuarios.');
    }
  }

  async loadDocuments(userId = this.selectedWorkspaceUser()?.userId || '', showLoading = true): Promise<void> {
    if (!userId) {
      return;
    }

    this.loadingDocuments.set(showLoading);
    this.error.set('');

    try {
      const response = await firstValueFrom(this.documentApi.listDocuments(userId));
      const serverDocuments = response.documents || [];
      this.removeResolvedOptimisticDocuments(userId, serverDocuments);
      const documents = this.mergeDocuments(serverDocuments, this.getOptimisticDocuments(userId));
      this.documents.set(documents);

      if (this.hasPendingDocuments(documents)) {
        this.scheduleDocumentRefresh(userId);
      } else {
        this.clearDocumentRefresh();
      }
    } catch (err) {
      if (this.isNotFoundError(err)) {
        const optimisticDocuments = this.getOptimisticDocuments(userId);
        this.documents.set(optimisticDocuments);

        if (this.hasPendingDocuments(optimisticDocuments)) {
          this.scheduleDocumentRefresh(userId);
        } else {
          this.clearDocumentRefresh();
        }
        return;
      }

      console.error('Error cargando documentos:', err);
      this.error.set('No se pudieron cargar los documentos.');
    } finally {
      this.loadingDocuments.set(false);
    }
  }

  async changeWorkspace(userId: string): Promise<void> {
    const authUser = this.authService.getState().user;
    const selectedUser =
      this.users().find((user) => user.userId === userId) ||
      (authUser && authUser.userId === userId ? authUser : null);

    if (!selectedUser) {
      return;
    }

    this.clearDocumentRefresh();
    this.refreshAttempts = 0;
    this.selectedWorkspaceUser.set(selectedUser);
    await this.loadDocuments(userId);
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFiles.set(Array.from(input.files || []));
    input.value = '';
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.selectedFiles.set(Array.from(event.dataTransfer?.files || []));
  }

  allowDrop(event: DragEvent): void {
    event.preventDefault();
  }

  removeSelectedFile(index: number): void {
    this.selectedFiles.update((files) => files.filter((_, fileIndex) => fileIndex !== index));
  }

  async uploadSelectedFiles(): Promise<void> {
    const files = this.selectedFiles();
    const userId = this.selectedWorkspaceUser()?.userId || '';

    if (!files.length || !userId) {
      return;
    }

    this.uploading.set(true);
    this.message.set('');
    this.error.set('');

    try {
      const optimisticDocuments: DocumentIndexEntry[] = [];

      for (const file of files) {
        const response = await firstValueFrom(this.documentApi.uploadDocument(file, userId));
        const optimisticDocument = this.buildOptimisticDocument(response, file);
        optimisticDocuments.push(optimisticDocument);
        this.upsertOptimisticDocument(userId, optimisticDocument);
      }

      if (optimisticDocuments.length > 0) {
        this.documents.set(this.mergeDocuments(this.documents(), this.getOptimisticDocuments(userId)));
        this.scheduleDocumentRefresh(userId);
      }

      this.selectedFiles.set([]);
      this.message.set(files.length === 1 ? 'Archivo subido correctamente.' : 'Archivos subidos correctamente.');
      this.refreshAttempts = 0;
      await this.loadDocuments(userId, false);
    } catch (err) {
      console.error('Error subiendo documentos:', err);
      this.error.set('No se pudieron subir todos los archivos.');
    } finally {
      this.uploading.set(false);
    }
  }

  async deleteDocument(document: DocumentIndexEntry): Promise<void> {
    const userId = this.selectedWorkspaceUser()?.userId || '';
    if (!userId) {
      return;
    }

    const confirmed = window.confirm(`Eliminar "${document.filename}"?`);
    if (!confirmed) {
      return;
    }

    this.saving.set(true);
    this.error.set('');
    const previousDocuments = [...this.documents()];
    const previousOptimisticDocuments = this.getOptimisticDocuments(userId);

    this.removeOptimisticDocument(userId, document.id);
    this.documents.set(previousDocuments.filter((item) => item.id !== document.id));

    try {
      await firstValueFrom(this.documentApi.deleteDocument(userId, document.id));
      this.message.set('Documento eliminado.');
      await this.loadDocuments(userId, false);
    } catch (err) {
      this.documents.set(previousDocuments);
      this.setOptimisticDocuments(userId, previousOptimisticDocuments);
      console.error('Error eliminando documento:', err);
      this.error.set('No se pudo eliminar el documento.');
    } finally {
      this.saving.set(false);
    }
  }

  async viewDocument(document: DocumentIndexEntry): Promise<void> {
    const userId = this.selectedWorkspaceUser()?.userId || '';
    if (!userId) {
      return;
    }

    const previewWindow = window.open('', '_blank');

    try {
      const response = await firstValueFrom(this.documentApi.downloadDocument(userId, document.id));
      const blob = response.body;
      if (!blob) {
        throw new Error('Vista vacia');
      }

      const url = URL.createObjectURL(blob);
      if (previewWindow) {
        previewWindow.location.href = url;
      } else {
        window.open(url, '_blank');
      }

      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      previewWindow?.close();
      console.error('Error visualizando documento:', err);
      this.error.set('No se pudo visualizar el documento.');
    }
  }

  async downloadDocument(document: DocumentIndexEntry): Promise<void> {
    const userId = this.selectedWorkspaceUser()?.userId || '';
    if (!userId) {
      return;
    }

    try {
      const response = await firstValueFrom(this.documentApi.downloadDocument(userId, document.id));
      const blob = response.body;
      if (!blob) {
        throw new Error('Descarga vacia');
      }

      const url = URL.createObjectURL(blob);
      const link = window.document.createElement('a');
      link.href = url;
      link.download = document.filename;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error descargando documento:', err);
      this.error.set('No se pudo descargar el documento.');
    }
  }

  formatDate(value?: string): string {
    if (!value) {
      return 'Sin fecha';
    }

    return new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value));
  }

  setTab(tab: DashboardTab): void {
    this.activeTab.set(tab);
  }

  async deleteUser(user: UserListEntry, requesterEmail?: string): Promise<void> {
    if (!requesterEmail) {
      return;
    }

    if (user.email === requesterEmail) {
      this.error.set('No puedes eliminar tu propia cuenta.');
      return;
    }

    const confirmed = window.confirm(`Eliminar usuario "${user.email}"?`);
    if (!confirmed) {
      return;
    }

    this.saving.set(true);
    this.error.set('');

    try {
      await firstValueFrom(this.authApi.deleteUser(user.userId, requesterEmail));
      this.message.set('Usuario eliminado.');
      await this.loadUsers(requesterEmail);

      if (this.selectedWorkspaceUser()?.userId === user.userId) {
        const requester = this.authService.getState().user;
        if (requester) {
          this.selectedWorkspaceUser.set(requester);
          await this.loadDocuments(requester.userId);
        }
        this.activeTab.set('documents');
      }
    } catch (err) {
      console.error('Error eliminando usuario:', err);
      this.error.set('No se pudo eliminar el usuario.');
    } finally {
      this.saving.set(false);
    }
  }

  isAdmin(userType?: string): boolean {
    return userType === 'admin' || userType === 'administrador';
  }

  trackById(_index: number, item: { id?: string; userId?: string }): string {
    return item.id || item.userId || String(_index);
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  private hasPendingDocuments(documents: DocumentIndexEntry[]): boolean {
    return documents.some((doc) => doc.status === 'pending' || doc.status === 'processing');
  }

  private scheduleDocumentRefresh(userId: string): void {
    if (this.refreshTimer || this.refreshAttempts >= this.maxAutoRefreshes) {
      this.refreshingClassification.set(this.refreshAttempts < this.maxAutoRefreshes);
      return;
    }

    this.refreshingClassification.set(true);
    this.refreshTimer = window.setTimeout(async () => {
      this.refreshTimer = null;
      this.refreshAttempts += 1;
      await this.loadDocuments(userId, false);
    }, 2500);
  }

  private clearDocumentRefresh(): void {
    if (this.refreshTimer) {
      window.clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }

    this.refreshingClassification.set(false);
  }

  private isNotFoundError(error: unknown): boolean {
    return error instanceof HttpErrorResponse && error.status === 404;
  }

  private buildOptimisticDocument(response: { id: string }, file: File): DocumentIndexEntry {
    return {
      id: response.id,
      filename: file.name,
      tema: 'General',
      keywords: [],
      status: 'pending',
      updatedAt: new Date().toISOString(),
      subtema: null,
      classification: null,
      esCientifico: true,
      razonRechazo: null,
    };
  }

  private getOptimisticDocuments(userId: string): DocumentIndexEntry[] {
    return [...(this.optimisticDocumentsByUser.get(userId) || [])];
  }

  private upsertOptimisticDocument(userId: string, document: DocumentIndexEntry): void {
    const documents = this.getOptimisticDocuments(userId).filter((item) => item.id !== document.id);
    documents.unshift(document);
    this.optimisticDocumentsByUser.set(userId, documents);
  }

  private removeOptimisticDocument(userId: string, documentId: string): void {
    const documents = this.getOptimisticDocuments(userId).filter((item) => item.id !== documentId);
    this.setOptimisticDocuments(userId, documents);
  }

  private setOptimisticDocuments(userId: string, documents: DocumentIndexEntry[]): void {
    if (documents.length > 0) {
      this.optimisticDocumentsByUser.set(userId, documents);
    } else {
      this.optimisticDocumentsByUser.delete(userId);
    }
  }

  private removeResolvedOptimisticDocuments(userId: string, serverDocuments: DocumentIndexEntry[]): void {
    const serverIds = new Set(serverDocuments.map((document) => document.id));
    const remaining = this.getOptimisticDocuments(userId).filter((document) => !serverIds.has(document.id));

    if (remaining.length > 0) {
      this.optimisticDocumentsByUser.set(userId, remaining);
    } else {
      this.optimisticDocumentsByUser.delete(userId);
    }
  }

  private mergeDocuments(
    serverDocuments: DocumentIndexEntry[],
    optimisticDocuments: DocumentIndexEntry[]
  ): DocumentIndexEntry[] {
    const merged = new Map<string, DocumentIndexEntry>();

    optimisticDocuments.forEach((document) => {
      merged.set(document.id, document);
    });

    serverDocuments.forEach((document) => {
      merged.set(document.id, document);
    });

    return [...merged.values()].sort((a, b) => this.compareDocumentDates(a.updatedAt, b.updatedAt));
  }

  private compareDocumentDates(left?: string, right?: string): number {
    const leftValue = left ? new Date(left).getTime() : 0;
    const rightValue = right ? new Date(right).getTime() : 0;
    return rightValue - leftValue;
  }
}
