const { getDefaultConfig } = require('expo/metro-config');
const c = getDefaultConfig(__dirname);
c.resolver.assetExts.push('html');
module.exports = c;
