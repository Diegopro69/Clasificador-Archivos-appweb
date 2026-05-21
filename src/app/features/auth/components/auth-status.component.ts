import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-auth-status',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div *ngIf="error || loading" class="auth-status">
      <div *ngIf="error" class="auth-status__message auth-status__message--error">
        {{ error }}
      </div>
      <div *ngIf="loading" class="auth-status__message auth-status__message--loading">
        {{ loadingText }}
      </div>
    </div>
  `,
  styleUrl: './auth-status.component.scss',
})
export class AuthStatusComponent {
  @Input() error: string | null = null;
  @Input() loading = false;
  @Input() loadingText = 'Procesando...';
}
