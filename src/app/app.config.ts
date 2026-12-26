import {
  inject,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
  type ApplicationConfig,
} from '@angular/core';
import {
  Router,
  provideRouter,
  withComponentInputBinding,
  withNavigationErrorHandler,
} from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      // The page was published again since it was opened, and the file of that world has another name now.
      withNavigationErrorHandler(({ url }) => {
        const router = inject(Router);
        if (router.navigated) location.assign(document.baseURI + url.replace(/^\//, ''));
      }),
    ),
  ],
};
