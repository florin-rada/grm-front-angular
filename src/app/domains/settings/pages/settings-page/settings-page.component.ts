import { NgClass, NgFor, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PageContainerComponent } from '../../../../layout/page-container/page-container.component';
import { PageSpinnerComponent } from '../../../../shared/ui/loaders/page-spinner.component';
import { ErrorStateComponent } from '../../../../shared/ui/states/error-state.component';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import {
  AsyncData,
  asyncIdle,
  asyncLoading,
  asyncSuccess,
  asyncError,
} from '../../../../shared/models/loading-state.model';
import { NotificationService } from '../../../../core/services/notification.service';
import { CostConfig, CostThreshold, OwnershipRule } from '../../models/settings.model';
import { SettingsService } from '../../services/settings.service';
import { CostConfigTableComponent } from '../../components/cost-config-table/cost-config-table.component';
import { ThresholdsFormComponent } from '../../components/thresholds-form/thresholds-form.component';
import { OwnershipSettingsComponent } from '../../components/ownership-settings/ownership-settings.component';

type ActiveTab = 'config' | 'thresholds' | 'ownership';

@Component({
  selector: 'app-settings-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIf,
    NgFor,
    NgClass,
    PageContainerComponent,
    PageSpinnerComponent,
    ErrorStateComponent,
    ButtonComponent,
    CostConfigTableComponent,
    ThresholdsFormComponent,
    OwnershipSettingsComponent,
  ],
  template: `
    <app-page-container pageTitle="Settings">
      <!-- Tab navigation -->
      <div class="flex border-b border-gray-200 mb-6 gap-0">
        <button
          *ngFor="let tab of tabs; trackBy: trackByTab"
          class="px-5 py-2.5 text-sm font-medium transition-colors focus:outline-none"
          [ngClass]="activeTab === tab.key
            ? 'border-b-2 border-blue-600 text-blue-600'
            : 'text-gray-600 hover:text-gray-900'"
          (click)="setTab(tab.key)"
        >
          {{ tab.label }}
        </button>
      </div>

      <!-- Cost Config tab -->
      <ng-container *ngIf="activeTab === 'config'">
        <app-page-spinner *ngIf="configsData.state === 'loading'"></app-page-spinner>
        <app-error-state
          *ngIf="configsData.state === 'error'"
          [message]="configsData.error ?? 'Failed to load configurations'"
          (retry)="loadConfigs()"
        ></app-error-state>
        <app-cost-config-table
          *ngIf="configsData.state !== 'error'"
          [configs]="configsData.data"
          [loading]="configsData.state === 'loading'"
          (configUpdated)="onConfigUpdated($event)"
        ></app-cost-config-table>
      </ng-container>

      <!-- Thresholds tab -->
      <ng-container *ngIf="activeTab === 'thresholds'">
        <app-page-spinner *ngIf="thresholdsData.state === 'loading'"></app-page-spinner>
        <app-error-state
          *ngIf="thresholdsData.state === 'error'"
          [message]="thresholdsData.error ?? 'Failed to load thresholds'"
          (retry)="loadThresholds()"
        ></app-error-state>
        <app-thresholds-form
          *ngIf="thresholdsData.state !== 'error'"
          [thresholds]="thresholdsData.data"
          (thresholdSaved)="onThresholdSaved($event)"
        ></app-thresholds-form>
      </ng-container>

      <!-- Ownership tab -->
      <ng-container *ngIf="activeTab === 'ownership'">
        <app-page-spinner *ngIf="rulesData.state === 'loading'"></app-page-spinner>
        <app-error-state
          *ngIf="rulesData.state === 'error'"
          [message]="rulesData.error ?? 'Failed to load ownership rules'"
          (retry)="loadRules()"
        ></app-error-state>
        <app-ownership-settings
          *ngIf="rulesData.state !== 'error'"
          [rules]="rulesData.data"
          (ruleUpdated)="onRuleUpdated($event)"
          (ruleDeleted)="onRuleDeleted($event)"
          (ruleAdded)="onRuleAdded($event)"
        ></app-ownership-settings>
      </ng-container>
    </app-page-container>
  `,
})
export class SettingsPageComponent {
  private readonly settingsService = inject(SettingsService);
  private readonly notificationService = inject(NotificationService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  activeTab: ActiveTab = 'config';

  configsData: AsyncData<CostConfig[]> = asyncIdle();
  thresholdsData: AsyncData<CostThreshold[]> = asyncIdle();
  rulesData: AsyncData<OwnershipRule[]> = asyncIdle();

  readonly tabs: Array<{ key: ActiveTab; label: string }> = [
    { key: 'config', label: 'Runner Cost Config' },
    { key: 'thresholds', label: 'Alert Thresholds' },
    { key: 'ownership', label: 'Ownership Rules' },
  ];

  trackByTab = (_: number, t: { key: string }) => t.key;

  constructor() {
    this.loadConfigs();
  }

  setTab(tab: ActiveTab): void {
    this.activeTab = tab;
    if (tab === 'config' && this.configsData.state === 'idle') this.loadConfigs();
    if (tab === 'thresholds' && this.thresholdsData.state === 'idle') this.loadThresholds();
    if (tab === 'ownership' && this.rulesData.state === 'idle') this.loadRules();
  }

  loadConfigs(): void {
    this.configsData = asyncLoading();
    this.settingsService.getCostConfigs()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data: CostConfig[]) => { this.configsData = asyncSuccess(data); this.cdr.markForCheck(); },
        error: (err: unknown) => {
          this.configsData = asyncError(err instanceof Error ? err.message : 'Error');
          this.cdr.markForCheck();
        },
      });
  }

  loadThresholds(): void {
    this.thresholdsData = asyncLoading();
    this.settingsService.getCostThresholds()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data: CostThreshold[]) => { this.thresholdsData = asyncSuccess(data); this.cdr.markForCheck(); },
        error: (err: unknown) => {
          this.thresholdsData = asyncError(err instanceof Error ? err.message : 'Error');
          this.cdr.markForCheck();
        },
      });
  }

  loadRules(): void {
    this.rulesData = asyncLoading();
    this.settingsService.getOwnershipRules()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data: OwnershipRule[]) => { this.rulesData = asyncSuccess(data); this.cdr.markForCheck(); },
        error: (err: unknown) => {
          this.rulesData = asyncError(err instanceof Error ? err.message : 'Error');
          this.cdr.markForCheck();
        },
      });
  }

  onConfigUpdated(config: CostConfig): void {
    this.settingsService.updateCostConfig(config)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.notificationService.success(`Updated rate for ${config.runnerName}`);
          this.configsData = asyncIdle();
          this.loadConfigs();
        },
        error: () => this.notificationService.error('Failed to update configuration'),
      });
  }

  onThresholdSaved(threshold: CostThreshold): void {
    this.settingsService.updateThreshold(threshold)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.notificationService.success(`Threshold "${threshold.metric}" saved`);
          this.thresholdsData = asyncIdle();
          this.loadThresholds();
        },
        error: () => this.notificationService.error('Failed to save threshold'),
      });
  }

  onRuleUpdated(rule: OwnershipRule): void {
    this.settingsService.updateOwnershipRule(rule)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.notificationService.success('Ownership rule updated');
          this.rulesData = asyncIdle();
          this.loadRules();
        },
        error: () => this.notificationService.error('Failed to update rule'),
      });
  }

  onRuleDeleted(id: string): void {
    this.settingsService.deleteOwnershipRule(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.notificationService.success('Ownership rule deleted');
          this.rulesData = asyncIdle();
          this.loadRules();
        },
        error: () => this.notificationService.error('Failed to delete rule'),
      });
  }

  onRuleAdded(rule: Omit<OwnershipRule, 'id'>): void {
    const newRule: OwnershipRule = { ...rule, id: `or-${crypto.randomUUID()}` };
    this.settingsService.updateOwnershipRule(newRule)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.notificationService.success('Ownership rule added');
          this.rulesData = asyncIdle();
          this.loadRules();
        },
        error: () => this.notificationService.error('Failed to add rule'),
      });
  }
}
