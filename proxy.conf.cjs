const gatewayUrl = process.env.API_GATEWAY_URL || 'http://localhost:8080';

const proxyOptions = {
  target: gatewayUrl,
  secure: false,
  changeOrigin: true,
  logLevel: 'debug',
};

module.exports = {
  '/auth': proxyOptions,
  '/documents': proxyOptions,
  '/classification': proxyOptions,
  '/users': proxyOptions,
  '/citations': proxyOptions,
};
