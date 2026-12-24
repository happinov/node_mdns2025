const DEFAULT_BUILD_TYPE = 'Release';
const buildType = process.env.BUILDTYPE || DEFAULT_BUILD_TYPE;

function bindingsPath(type) {
  return type === 'Coverage'
    ? '../dns_sd_bindings'
    : `../build/${type}/dns_sd_bindings`;
}

try {
  module.exports = require(bindingsPath(buildType));
} catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND') {
    throw error;
  }
  module.exports = require(bindingsPath(DEFAULT_BUILD_TYPE));
  console.warn('dns_sd: failed to load requested ', buildType, 'build. using', DEFAULT_BUILD_TYPE, 'instead.');
}
