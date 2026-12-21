import { ApplicationConfig, inject, provideZonelessChangeDetection } from '@angular/core';
import { AuthService } from './auth/auth.service';
import { DemoInstanceRepository } from './data/demo-instance.repository';
import { LiveInstanceRepository } from './data/live-instance.repository';
import { InstanceRepository } from './services/instance.repository';

/** Development bundle supports demo data only on loopback; remote dev still uses live auth/data. */
export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    DemoInstanceRepository,
    LiveInstanceRepository,
    {
      provide: InstanceRepository,
      useFactory: () =>
        inject(AuthService).mode === 'demo'
          ? inject(DemoInstanceRepository)
          : inject(LiveInstanceRepository),
    },
  ],
};
