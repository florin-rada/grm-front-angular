import { User } from './user.model';

/**
 * Params received from GitLab after the user authorises the OAuth application.
 * These arrive as query parameters on the /auth/callback route.
 */
export interface OAuthCallbackParams {
  code: string;
  state?: string;
}

/**
 * Shape of the session payload returned by the backend's callback endpoint
 * once it has exchanged the authorisation code for a GitLab access token.
 */
export interface SessionResponse {
  user: User;
}
