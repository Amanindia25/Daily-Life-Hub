import type { ConfigContext, ExpoConfig } from 'expo/config';

// Extends app.json. Google Sign-In's config plugin is only needed on iOS (it
// adds the URL scheme) and refuses to run without one, so it is added only
// when GOOGLE_IOS_URL_SCHEME is set (the iOS OAuth client's "reversed client
// id", com.googleusercontent.apps.xxx). Android needs no plugin.
export default ({ config }: ConfigContext): Partial<ExpoConfig> => {
  const iosUrlScheme = process.env.GOOGLE_IOS_URL_SCHEME;
  if (!iosUrlScheme) return config;
  return {
    ...config,
    plugins: [...(config.plugins ?? []), ['@react-native-google-signin/google-signin', { iosUrlScheme }]],
  };
};
