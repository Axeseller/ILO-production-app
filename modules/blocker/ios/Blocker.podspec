Pod::Spec.new do |s|
  s.name           = 'Blocker'
  s.version        = '1.0.0'
  s.summary        = 'ProjectNow blocking: Focus Device link and Screen Time shields'
  s.author         = 'ProjectNow'
  s.homepage       = 'https://github.com/Axeseller/ILO-production-app'
  s.license        = 'UNLICENSED'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true
  s.swift_version  = '5.9'

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'CoreBluetooth', 'FamilyControls', 'ManagedSettings', 'DeviceActivity', 'SwiftUI'

  # Package.swift and Tests are only for `npm run test:ios`.
  s.source_files = '*.swift', 'Core/**/*.swift', 'Shared/**/*.swift'
  s.exclude_files = 'Package.swift'
end
