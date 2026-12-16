// Install WebCrypto polyfills (crypto.getRandomValues, crypto.randomUUID, crypto.subtle)
// via react-native-quick-crypto before any other module loads.
import { install } from 'react-native-quick-crypto';

install();

// Then start Expo Router.
import 'expo-router/entry';
