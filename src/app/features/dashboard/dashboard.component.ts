import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AuthApi } from '../../core/api/auth.api';
import { DocumentApi } from '../../core/api/document.api';
import { UserListEntry } from '../../core/models/auth.models';
import { DocumentIndexEntry } from '../../core/models/classification.models';
import { AuthService } from '../../core/services/auth.service';
import { ButtonComponent } from '../../shared/ui/button/button.component';

type DashboardTab = 'documents' | 'users';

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
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;
  private refreshAttempts = 0;

  readonly state$ = this.authService.state$;
  readonly documents = signal<DocumentIndexEntry[]>([]);
  readonly users = signal<UserListEntry[]>([]);
  readonly selectedUserEmail = signal('');
  readonly loadingDocuments = signal(false);
  readonly refreshingClassification = signal(false);
  readonly uploading = signal(false);
  readonly saving = signal(false);
  readonly message = signal('');
  readonly error = signal('');
  readonly activeTab = signal<DashboardTab>('documents');
  readonly selectedFiles = signal<File[]>([]);
  readonly editingDocument = signal<DocumentIndexEntry | null>(null);

  editFilename = '';
  editTema = '';

  readonly totalDocuments = computed(() => this.documents().length);
  readonly processedDocuments = computed(
    () => this.documents().filter((doc) => doc.status === 'processed').length
  );
  readonly pendingDocuments = computed(
    () => this.documents().filter((doc) => doc.status === 'pending' || doc.status === 'processing').length
  );
  readonly categories = computed(() => new Set(this.documents().map((doc) => doc.tema || 'General')).size);
  readonly selectedUser = computed(() =>
    this.users().find((user) => user.email === this.selectedUserEmail())
  );

  constructor() {
    this.destroyRef.onDestroy(() => this.clearDocumentRefresh());

    this.state$.pipe(takeUntilDestroyed()).subscribe((state) => {
      const email = state.user?.email;
      if (!email) {
        return;
      }

      if (!this.selectedUserEmail()) {
        this.initializeForUser(email, this.isAdmin(state.user?.userType));
      }
    });
  }

  async initializeForUser(email: string, isAdmin: boolean): Promise<void> {
    if (!this.selectedUserEmail()) {
      this.selectedUserEmail.set(email);
    }

    await Promise.all([
      this.loadDocuments(this.selectedUserEmail() || email),
      isAdmin ? this.loadUsers(email) : Promise.resolve(),
    ]);
  }

  async loadUsers(requesterEmail: string): Promise<void> {
    try {
      const users = await firstValueFrom(this.authApi.listUsers(requesterEmail));
      this.users.set(users);
      if (!this.selectedUserEmail() && users.length > 0) {
        this.selectedUserEmail.set(users[0].email);
      }
    } catch (err) {
      console.error('Error cargando usuarios:', err);
      this.error.set('No se pudieron cargar los usuarios.');
    }
  }

  async loadDocuments(userEmail = this.selectedUserEmail(), showLoading = true): Promise<void> {
    if (!userEmail) {
      return;
    }

    this.loadingDocuments.set(showLoading);
    this.error.set('');

    try {
      const response = await firstValueFrom(this.documentApi.listDocuments(userEmail));
      const documents = response.documents || [];
      this.documents.set(documents);

      if (this.hasPendingDocuments(documents)) {
        this.scheduleDocumentRefresh(userEmail);
      } else {
        this.clearDocumentRefresh();
      }
    } catch (err) {
      console.error('Error cargando documentos:', err);
      this.error.set('No se pudieron cargar los documentos.');
    } finally {
      this.loadingDocuments.set(false);
    }
  }

  async changeWorkspace(email: string): Promise<void> {
    this.clearDocumentRefresh();
    this.refreshAttempts = 0;
    this.selectedUserEmail.set(email);
    await this.loadDocuments(email);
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
    const userEmail = this.selectedUserEmail();

    if (!files.length || !userEmail) {
      return;
    }

    this.uploading.set(true);
    this.message.set('');
    this.error.set('');

    try {
      for (const file of files) {
        await firstValueFrom(this.documentApi.uploadDocument(file, userEmail));
      }

      this.selectedFiles.set([]);
      this.message.set(files.length === 1 ? 'Archivo subido correctamente.' : 'Archivos subidos correctamente.');
      this.refreshAttempts = 0;
      await this.loadDocuments(userEmail);
    } catch (err) {
      console.error('Error subiendo documentos:', err);
      this.error.set('No se pudieron subir todos los archivos.');
    } finally {
      this.uploading.set(false);
    }
  }

  startEdit(document: DocumentIndexEntry): void {
    this.editingDocument.set(document);
    this.editFilename = document.filename;
    this.editTema = document.tema || 'General';
  }

  closeEdit(): void {
    this.editingDocument.set(null);
    this.editFilename = '';
    this.editTema = '';
  }

  async saveDocument(): Promise<void> {
    const document = this.editingDocument();
    const userEmail = this.selectedUserEmail();

    if (!document || !userEmail) {
      return;
    }

    this.saving.set(true);
    this.error.set('');

    try {
      await firstValueFrom(
        this.documentApi.updateDocument(userEmail, document.id, {
          filename: this.editFilename.trim(),
          tema: this.editTema.trim() || 'General',
        })
      );
      this.message.set('Documento actualizado.');
      this.closeEdit();
      await this.loadDocuments(userEmail);
    } catch (err) {
      console.error('Error actualizando documento:', err);
      this.error.set('No se pudo actualizar el documento.');
    } finally {
      this.saving.set(false);
    }
  }

  async deleteDocument(document: DocumentIndexEntry): Promise<void> {
    const userEmail = this.selectedUserEmail();
    if (!userEmail) {
      return;
    }

    const confirmed = window.confirm(`Eliminar "${document.filename}"?`);
    if (!confirmed) {
      return;
    }

    this.saving.set(true);
    this.error.set('');

    try {
      await firstValueFrom(this.documentApi.deleteDocument(userEmail, document.id));
      this.message.set('Documento eliminado.');
      await this.loadDocuments(userEmail);
    } catch (err) {
      console.error('Error eliminando documento:', err);
      this.error.set('No se pudo eliminar el documento.');
    } finally {
      this.saving.set(false);
    }
  }

  async viewDocument(document: DocumentIndexEntry): Promise<void> {
    const userEmail = this.selectedUserEmail();
    if (!userEmail) {
      return;
    }

    const previewWindow = window.open('', '_blank');

    try {
      const response = await firstValueFrom(this.documentApi.downloadDocument(userEmail, document.id));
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
    const userEmail = this.selectedUserEmail();
    if (!userEmail) {
      return;
    }

    try {
      const response = await firstValueFrom(this.documentApi.downloadDocument(userEmail, document.id));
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

      if (this.selectedUserEmail() === user.email) {
        this.selectedUserEmail.set(requesterEmail);
        await this.loadDocuments(requesterEmail);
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

  private scheduleDocumentRefresh(userEmail: string): void {
    if (this.refreshTimer || this.refreshAttempts >= this.maxAutoRefreshes) {
      this.refreshingClassification.set(this.refreshAttempts < this.maxAutoRefreshes);
      return;
    }

    this.refreshingClassification.set(true);
    this.refreshTimer = window.setTimeout(async () => {
      this.refreshTimer = null;
      this.refreshAttempts += 1;
      await this.loadDocuments(userEmail, false);
    }, 2500);
  }

  private clearDocumentRefresh(): void {
    if (this.refreshTimer) {
      window.clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }

    this.refreshingClassification.set(false);
  }
}
