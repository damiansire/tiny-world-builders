import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { appConfig } from './app/app.config';
import { LANGUAGE } from './app/kit/language';

document.documentElement.lang = LANGUAGE;
bootstrapApplication(App, appConfig).catch((err) => console.error(err));
