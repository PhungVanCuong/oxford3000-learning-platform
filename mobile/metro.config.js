const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Đảm bảo resolver xử lý ổn định đường dẫn Windows chứa khoảng trắng & dấu tiếng Việt
config.watchFolders = [path.resolve(__dirname)];
config.resolver.sourceExts = Array.from(
  new Set([...(config.resolver.sourceExts || []), 'js', 'jsx', 'json', 'cjs'])
);

module.exports = config;
