import * as SecureStore from 'expo-secure-store';
import {
  TokenStorageAdapter,
  getItem as getFallbackItem,
  removeItem as removeFallbackItem,
  setItem as setFallbackItem,
} from './authStorage';

const KEY_PREFIX = 'bautistago_driver_';

let availabilityPromise: Promise<boolean> | null = null;

function isSecureStoreAvailable(): Promise<boolean> {
  if (!availabilityPromise) {
    availabilityPromise = SecureStore.isAvailableAsync().catch(() => false);
  }
  return availabilityPromise;
}

export const secureTokenStorage: TokenStorageAdapter = {
  async setItem(key: string, value: string): Promise<void> {
    const available = await isSecureStoreAvailable();
    if (!available) {
      await setFallbackItem(key, value);
      return;
    }
    try {
      await SecureStore.setItemAsync(`${KEY_PREFIX}${key}`, value);
    } catch (error) {
      console.warn('[secureTokenStorage] Fallback setItem:', error);
      await setFallbackItem(key, value);
    }
  },

  async getItem(key: string): Promise<string | null> {
    const available = await isSecureStoreAvailable();
    if (!available) {
      return await getFallbackItem(key);
    }
    try {
      const secureValue = await SecureStore.getItemAsync(`${KEY_PREFIX}${key}`);
      if (secureValue !== null) {
        return secureValue;
      }
      // One-time migration fallback for tokens stored before expo-secure-store was enabled
      const legacyValue = await getFallbackItem(key);
      if (legacyValue !== null) {
        await SecureStore.setItemAsync(`${KEY_PREFIX}${key}`, legacyValue);
        await removeFallbackItem(key);
      }
      return legacyValue;
    } catch (error) {
      console.warn('[secureTokenStorage] Fallback getItem:', error);
      return await getFallbackItem(key);
    }
  },

  async deleteItem(key: string): Promise<void> {
    const available = await isSecureStoreAvailable();
    if (available) {
      try {
        await SecureStore.deleteItemAsync(`${KEY_PREFIX}${key}`);
      } catch (error) {
        console.warn('[secureTokenStorage] deleteItem error:', error);
      }
    }
    await removeFallbackItem(key);
  },
};
