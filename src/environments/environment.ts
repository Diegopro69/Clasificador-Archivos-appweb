export const environment = {
  production: false,
  api: {
    authBaseUrl: getApiUrl(),
    documentBaseUrl: getApiUrl(),
    classificationBaseUrl: getApiUrl(),
  },
};

function getApiUrl(): string {
  if (typeof window === 'undefined') {
    return 'http://localhost:8080';
  }

  const { hostname, origin, port, protocol } = window.location;
  const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1';

  if (port === '8080') {
    return origin;
  }

  if (isLocalHost) {
    return `${protocol}//${hostname}:8080`;
  }

  return `${protocol}//${hostname}:8080`;
}
