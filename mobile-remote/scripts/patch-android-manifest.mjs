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

// Copy Sanctuary app icon into Android mipmap folders if present
const sourceIcon = path.resolve('../build/icon.png');
const mipmapDirs = [
  'android/app/src/main/res/mipmap-mdpi',
  'android/app/src/main/res/mipmap-hdpi',
  'android/app/src/main/res/mipmap-xhdpi',
  'android/app/src/main/res/mipmap-xxhdpi',
  'android/app/src/main/res/mipmap-xxxhdpi',
];
if (fs.existsSync(sourceIcon)) {
  for (const dir of mipmapDirs) {
    const absDir = path.resolve(dir);
    if (fs.existsSync(absDir)) {
      fs.copyFileSync(sourceIcon, path.join(absDir, 'ic_launcher.png'));
      fs.copyFileSync(sourceIcon, path.join(absDir, 'ic_launcher_round.png'));
    }
  }
  console.log('Applied Sanctuary icon to Android launcher mipmaps.');
}
