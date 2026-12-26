import fs from 'fs';
import path from 'path';

const manifestPath = path.resolve(
  'android/app/src/main/AndroidManifest.xml'
);

if (fs.existsSync(manifestPath)) {
  let xml = fs.readFileSync(manifestPath, 'utf-8');

  if (!xml.includes('android.permission.CAMERA')) {
    xml = xml.replace(
      '<uses-permission android:name="android.permission.INTERNET" />',
      '<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.CAMERA" />'
    );
  }

  if (!xml.includes('android:usesCleartextTraffic="true"')) {
    xml = xml.replace(
      '<application',
      '<application\n        android:usesCleartextTraffic="true"'
    );
  }

  fs.writeFileSync(manifestPath, xml, 'utf-8');
  console.log('Patched AndroidManifest.xml with CAMERA + usesCleartextTraffic.');
} else {
  console.log('AndroidManifest.xml not found yet — run npx cap add android first.');
}

// Replace ALL Android launcher icons (including Adaptive Icons on Android 8+) with the real Sanctuary logo
const sourceIcon = path.resolve('../build/icon.png');
const resRoot = path.resolve('android/app/src/main/res');

if (fs.existsSync(sourceIcon) && fs.existsSync(resRoot)) {
  // Remove mipmap-anydpi-v26 adaptive XMLs so Android renders our exact crisp Sanctuary rounded-square icon
  // instead of Capacitor's default blue/white vector foreground.
  const anydpiDir = path.join(resRoot, 'mipmap-anydpi-v26');
  if (fs.existsSync(anydpiDir)) {
    fs.rmSync(anydpiDir, { recursive: true, force: true });
    console.log('Removed default Capacitor adaptive icon XMLs (mipmap-anydpi-v26).');
  }

  const mipmapDirs = [
    'mipmap-mdpi',
    'mipmap-hdpi',
    'mipmap-xhdpi',
    'mipmap-xxhdpi',
    'mipmap-xxxhdpi',
  ];

  for (const dir of mipmapDirs) {
    const absDir = path.join(resRoot, dir);
    if (fs.existsSync(absDir)) {
      fs.copyFileSync(sourceIcon, path.join(absDir, 'ic_launcher.png'));
      fs.copyFileSync(sourceIcon, path.join(absDir, 'ic_launcher_round.png'));
      fs.copyFileSync(sourceIcon, path.join(absDir, 'ic_launcher_foreground.png'));
    }
  }
  console.log('Applied exact Sanctuary logo to all Android launcher mipmaps.');
}
