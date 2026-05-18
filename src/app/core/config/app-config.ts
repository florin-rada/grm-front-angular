import { environment } from '../../../environments/environment';
import { AppConfig } from '../tokens/app-config.token';

export const appConfig: AppConfig = {
  apiBaseUrl: environment.apiBaseUrl,
};
