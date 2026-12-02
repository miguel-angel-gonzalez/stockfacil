/** Configuración de Jest: pruebas unitarias, de aceptación y de la API (e2e). */
// Las pruebas usan la hora de Colombia; los procesos de Jest heredan esta variable.
process.env.TZ = 'America/Bogota';

module.exports = {
  rootDir: '.',
  testEnvironment: 'node',
  testRegex: 'test/.*\\.(spec|e2e-spec)\\.ts$',
  moduleFileExtensions: ['ts', 'js', 'json'],
  transform: { '^.+\\.ts$': ['ts-jest', { tsconfig: 'tsconfig.json' }] },
  setupFiles: ['<rootDir>/test/configurar-entorno.ts'],
  verbose: true,
};
