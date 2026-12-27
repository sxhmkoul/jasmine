const { withProjectBuildGradle } = require('expo/config-plugins');

/**
 * Expo's Android libraries come inside their npm packages, each in a `local-maven-repo` folder. Gradle
 * still asks Maven Central for them first, and a refusal there ("429 Too Many Requests") stops the whole
 * build before it looks in those folders. So the online sites are never asked for these two families.
 *
 * If a later Expo package has no copy inside it, the build fails with "Could not find expo.modules…":
 * remove this plugin then.
 */
const RULE = `// Expo's own libraries come from the installed packages, never from the internet.
allprojects {
  repositories.withType(MavenArtifactRepository).configureEach { repo ->
    if (repo.url.scheme != "file") {
      repo.content {
        excludeGroup("host.exp.exponent")
        excludeGroupByRegex("expo\\\\.modules\\\\..*")
      }
    }
  }
}
`;

module.exports = function withBundledExpoLibraries(config) {
  return withProjectBuildGradle(config, (mod) => {
    const file = mod.modResults;
    if (file.language !== 'groovy') throw new Error('with-bundled-expo-libraries expects a Groovy build.gradle');
    if (file.contents.includes(RULE)) return mod;
    // Before the plugins, because React Native's one sets up :app as soon as it is applied.
    const at = file.contents.search(/^apply plugin:/m);
    if (at < 0) throw new Error('with-bundled-expo-libraries found no "apply plugin" line in build.gradle');
    file.contents = `${file.contents.slice(0, at)}${RULE}\n${file.contents.slice(at)}`;
    return mod;
  });
};
