import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { ActivityEvent } from '../../models/instance.model';
import { instanceActionLabel } from '../../models/instance-presentation';

export type ActivityFeedMode = 'preview' | 'full';


@Component({
  selector: 'app-activity-feed',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './activity-feed.component.html',
  styleUrl: './activity-feed.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActivityFeedComponent {
  readonly events = input.required<ReadonlyArray<ActivityEvent>>();

  readonly mode = input<ActivityFeedMode>('full');

  readonly previewLimit = input(3);

  readonly viewAllRequested = output<void>();

  // Preserve incoming order; the store/repository owns ordering.
  readonly visibleEvents = computed(() =>
    this.mode() === 'preview'
      ? this.events().slice(0, Math.max(0, this.previewLimit()))
      : this.events(),
  );

  readonly actionLabel = instanceActionLabel;
}
