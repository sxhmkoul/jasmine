const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

/**
 * Gives the app two entries in Android's launcher, one for each flower, with only the pink one on. An icon cannot change on its own,
 * so modules/ring (Flower.kt) turns one entry on and the other off. They both open the same app.
 */
const ENTRIES = [
  { name: '.PinkFlower', icon: '@mipmap/ic_launcher', on: true },
  { name: '.WhiteFlower', icon: '@mipmap/jasmine_white', on: false },
];
const has = (list, name) => (list ?? []).some((e) => e.$['android:name'] === name);

module.exports = (config) =>
  withAndroidManifest(config, (c) => {
    const main = AndroidConfig.Manifest.getMainActivityOrThrow(c.modResults);
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
    const launches = (f) => has(f.action, 'android.intent.action.MAIN') && has(f.category, 'android.intent.category.LAUNCHER');
    // Left on the app itself, it would be a third icon that never goes away.
    main['intent-filter'] = (main['intent-filter'] ?? []).filter((f) => !launches(f));
    const others = (app['activity-alias'] ?? []).filter((a) => !ENTRIES.some((e) => e.name === a.$['android:name']));
    app['activity-alias'] = [
      ...others,
      ...ENTRIES.map(({ name, icon, on }) => ({
        $: { 'android:name': name, 'android:targetActivity': '.MainActivity', 'android:icon': icon, 'android:enabled': String(on), 'android:exported': 'true' },
        'intent-filter': [{ action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }], category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }] }],
      })),
    ];
    return c;
  });
