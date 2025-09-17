const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://facebook.github.io/metro/docs/configuration
 *
 * @type {import('metro-config').MetroConfig}
 */
const config = {
  resolver: {
    blockList: [
      // Exclude Android build directories
      /android\/app\/build\/.*/,
      /android\/build\/.*/,
      /android\/\.gradle\/.*/,
      // Exclude iOS build directories
      /ios\/build\/.*/,
      /ios\/Pods\/.*/,
      // Exclude other common build artifacts
      /\.buckd\/.*/,
      /\.expo\/.*/,
      /node_modules\/react-native\/android\/.*/,
    ],
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);