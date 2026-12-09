import { HttpContextToken } from '@angular/common/http';

/** Do not redirect to the login page on a 401 for this request. */
export const SKIP_AUTH_REDIRECT = new HttpContextToken<boolean>(() => false);
/** Do not show a toast for this request's errors. */
export const SKIP_ERROR_TOAST = new HttpContextToken<boolean>(() => false);
