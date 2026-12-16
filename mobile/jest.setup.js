// Per Privy React Native installation docs: mock react-native-quick-crypto in Jest.
jest.mock('react-native-quick-crypto', () =>
  require('react-native-quick-crypto/jest')
);
