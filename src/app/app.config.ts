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
  withViewTransitions,
  type ActivatedRouteSnapshot,
} from '@angular/router';
import { routes } from './app.routes';

const isStart = (route: ActivatedRouteSnapshot) => route.firstChild?.routeConfig?.path === '';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      // Going in and out of a world is drawn in styles.css. From one world to another there is nothing to draw.
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: ({ transition, from, to }) => {
          const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
          if (still || !(isStart(from) || isStart(to))) transition.skipTransition();
        },
      }),
      // The page was published again since it was opened, and the file of that world has another name now.
      withNavigationErrorHandler(({ url }) => {
        const router = inject(Router);
        if (router.navigated) location.assign(document.baseURI + url.replace(/^\//, ''));
      }),
    ),
  ],
};
