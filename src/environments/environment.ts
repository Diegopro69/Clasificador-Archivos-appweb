export const environment = {
  production: false,
  api: {
    gatewayBaseUrl: getApiUrl(),
    authBaseUrl: `${getApiUrl()}/auth`,
    documentBaseUrl: `${getApiUrl()}/documents`,
    classificationBaseUrl: `${getApiUrl()}/classification`,
  },
};

function getApiUrl(): string {
  if (typeof window === 'undefined') {
    return 'http://localhost:8080';
  }

  const { hostname, origin, port, protocol } = window.location;
  const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1';

  // In local Angular dev, use relative paths so the dev-server proxy can forward to the gateway.
  if (port === '4200') {
    return '';
  }

  if (port === '8080') {
    return origin;
  }

  if (isLocalHost) {
    return `${protocol}//${hostname}:8080`;
  }

  return `${protocol}//${hostname}:8080`;
}
