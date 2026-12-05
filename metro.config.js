const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// macOS drops AppleDouble resource files next to real files on some drives.
config.resolver.blockList = [/\/\._/];

module.exports = config;
