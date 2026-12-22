const {
  withDangerousMod,
  withPodfileProperties,
  withXcodeProject,
} = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const TARGET_IOS = '16.0';
const PODFILE_MARKER = '# [with-ios-deployment-target]';

/**
 * Ensures iOS deployment target is at least 16.0 across Podfile, Xcode project,
 * and every CocoaPods target (required by NitroModules Swift CxxStdlib interop).
 */
module.exports = function withIosDeploymentTarget(config) {
  config = withPodfileProperties(config, (mod) => {
    mod.modResults['ios.deploymentTarget'] = TARGET_IOS;
    return mod;
  });

  config = withXcodeProject(config, (mod) => {
    const project = mod.modResults;
    const configs = project.pbxXCBuildConfigurationSection();
    for (const key of Object.keys(configs)) {
      const buildSettings = configs[key]?.buildSettings;
      if (buildSettings && buildSettings.IPHONEOS_DEPLOYMENT_TARGET) {
        buildSettings.IPHONEOS_DEPLOYMENT_TARGET = TARGET_IOS;
      }
    }
    return mod;
  });

  config = withDangerousMod(config, [
    'ios',
    async (mod) => {
      const podfilePath = path.join(mod.modRequest.platformProjectRoot, 'Podfile');
      let contents = fs.readFileSync(podfilePath, 'utf8');
      if (!contents.includes(PODFILE_MARKER)) {
        const snippet = `
    ${PODFILE_MARKER}
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |config|
        if config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'].to_f < ${TARGET_IOS}
          config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '${TARGET_IOS}'
        end
      end
    end

    # Disable fmt consteval for Apple Clang in Xcode 26/27.
    fmt_base_h = File.join(installer.sandbox.root, 'fmt', 'include', 'fmt', 'base.h')
    if File.exist?(fmt_base_h)
      File.chmod(0644, fmt_base_h)
      fmt_src = File.read(fmt_base_h)
      patched = fmt_src.gsub('#  define FMT_USE_CONSTEVAL 1', '#  define FMT_USE_CONSTEVAL 0')
      File.write(fmt_base_h, patched) if patched != fmt_src
    end
`;
        contents = contents.replace(
          'post_install do |installer|',
          `post_install do |installer|${snippet}`
        );
        fs.writeFileSync(podfilePath, contents, 'utf8');
      }
      return mod;
    },
  ]);

  return config;
};
