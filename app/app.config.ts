import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Builds on app.json. Release builds (EAS profiles "preview" and "production") block the network permission,
 * so the installed app cannot reach the internet at all. Development builds keep it, because the dev client
 * loads the app from the laptop over the network.
 * Backup is off so the encrypted database is not copied to Google Drive, and the storage permissions some
 * libraries ask for are removed because the app never touches shared storage.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const release = ['preview', 'production'].includes(process.env.EAS_BUILD_PROFILE ?? '');
  return {
    ...(config as ExpoConfig),
    android: {
      ...config.android,
      allowBackup: false,
      blockedPermissions: [
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.WRITE_EXTERNAL_STORAGE',
        ...(release ? ['android.permission.INTERNET'] : []),
      ],
    },
  };
};
