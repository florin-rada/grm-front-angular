export const environment = {
  production: true,
  apiBaseUrl: '/api/v1',
  /** Set to false only for local testing — auth must be enabled in production. */
  authEnabled: true,
  gitlabOAuthUrl: 'https://gitlab.example.com/oauth/authorize?client_id=YOUR_APP_ID&redirect_uri=https://YOUR_DOMAIN/auth/callback&response_type=code&scope=read_user',
};
