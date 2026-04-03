module.exports = {
  roots: ['<rootDir>/src/test'],
  testRegex: '(/src/test/a11y/.*|\\.(a11y))\\.(ts|js)$',
  moduleFileExtensions: ['ts', 'js', 'json'],
  testEnvironment: 'node',
  transform: {
    '^.+\\.ts?$': 'ts-jest',
  },
};
