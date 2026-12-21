import { ApplicationConfig, provideZonelessChangeDetection } from '@angular/core';
import { LiveInstanceRepository } from './data/live-instance.repository';
import { InstanceRepository } from './services/instance.repository';

/** Production uses only the authenticated live repository; demo fixtures are not imported. */
export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    { provide: InstanceRepository, useClass: LiveInstanceRepository },
  ],
};
