const fs = require('node:fs');
const manifestPath = 'android/app/src/main/AndroidManifest.xml';

if (!fs.existsSync(manifestPath)) {
  console.error('Android manifest not found. Run npx cap add android first.');
  process.exit(1);
}

let xml = fs.readFileSync(manifestPath, 'utf8');
const activityPattern = /<activity\\b[^>]*android:name="[^"]*MainActivity"[^>]*>/s;
const match = xml.match(activityPattern);

if (!match) {
  console.error('Could not find the Capacitor MainActivity in AndroidManifest.xml.');
  process.exit(1);
}

let activityTag = match[0];
if (/android:screenOrientation="[^"]*"/.test(activityTag)) {
  activityTag = activityTag.replace(/android:screenOrientation="[^"]*"/, 'android:screenOrientation="landscape"');
} else {
  activityTag = activityTag.replace(/>$/, ' android:screenOrientation="landscape">');
}

xml = xml.replace(activityPattern, activityTag);
fs.writeFileSync(manifestPath, xml);
if (!/android:screenOrientation="landscape"/.test(activityTag)) {
  console.error('Landscape orientation could not be enforced.');
  process.exit(1);
}
console.log('Landscape orientation enforced on MainActivity.');
