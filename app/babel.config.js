module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Bundle Drizzle's generated .sql migrations into the app.
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};
