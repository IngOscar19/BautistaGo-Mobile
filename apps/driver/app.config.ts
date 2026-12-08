import type { ConfigContext, ExpoConfig } from 'expo/config';
import { withAndroidManifest, withGradleProperties } from '@expo/config-plugins';
import appJson from './app.json';

function withSafeReleaseBuild(config: ExpoConfig): ExpoConfig {
  let nextConfig = withGradleProperties(config, (modConfig) => {
    const upsertProp = (key: string, value: string) => {
      const idx = modConfig.modResults.findIndex(
        (item) => item.type === 'property' && item.key === key
      );
      if (idx >= 0) {
        modConfig.modResults[idx] = { type: 'property', key, value };
      } else {
        modConfig.modResults.push({ type: 'property', key, value });
      }
    };

    // Prevent R8 from stripping reflection-loaded native classes (WorkManager/Room,
    // Expo Kotlin records, expo-sqlite, expo-secure-store, react-native-maps).
    // JS remains compiled to Hermes binary bytecode.
    upsertProp('android.enableMinifyInReleaseBuilds', 'false');
    upsertProp('android.enableShrinkResourcesInReleaseBuilds', 'false');
    return modConfig;
  });

  nextConfig = withAndroidManifest(nextConfig, (modConfig) => {
    const app = modConfig.modResults.manifest.application?.[0];
    if (app?.$) {
      app.$['android:usesCleartextTraffic'] = 'false';
      app.$['android:allowBackup'] = 'false';
    }
    return modConfig;
  });

  return nextConfig;
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const baseConfig = appJson.expo as ExpoConfig;
  const googleMapsApiKey =
    process.env.GOOGLE_MAPS_API_KEY || process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
  const easProjectId = process.env.EAS_PROJECT_ID;

  const mergedConfig: ExpoConfig = {
    ...config,
    ...baseConfig,
    android: {
      ...baseConfig.android,
      config: {
        ...baseConfig.android?.config,
        ...(googleMapsApiKey
          ? {
              googleMaps: {
                apiKey: googleMapsApiKey,
              },
            }
          : {}),
      },
    },
    ...(easProjectId
      ? {
          extra: {
            ...baseConfig.extra,
            eas: {
              projectId: easProjectId,
            },
          },
        }
      : {}),
  };

  return withSafeReleaseBuild(mergedConfig);
};
