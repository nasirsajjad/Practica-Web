module.exports = {
  testMatch: ["**/*.ui.test.cjs"],
  testTimeout: 30000,
  transform: { "^.+[.]tsx?$": "<rootDir>/tests/transform.cjs" },
  modulePathIgnorePatterns: ["<rootDir>/frontend/.next"],
};
