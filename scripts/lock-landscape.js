const fs = require('node:fs');
const manifestPath = 'android/app/src/main/AndroidManifest.xml';

if (!fs.existsSync(manifestPath)) {
  console.error('Android manifest not found. Run npx cap add android first.');
  process.exit(1);
}

let xml = fs.readFileSync(manifestPath, 'utf8');
const activities = [...xml.matchAll(/<activity\\b[^>]*>[\\s\\S]*?<\\/activity>/g)].map(match => match[0]);
const launcher = activities.find(block =>
  block.includes('android.intent.action.MAIN') &&
  block.includes('android.intent.category.LAUNCHER')
);
const selected = launcher || activities.find(block => /android:name="[^"]*MainActivity"/.test(block));

if (!selected) {
  console.error('Could not find the launcher activity in AndroidManifest.xml.');
  process.exit(1);
}

const openingTag = selected.match(/<activity\\b[^>]*>/s)[0];
let landscapeTag;
if (/android:screenOrientation="[^"]*"/.test(openingTag)) {
  landscapeTag = openingTag.replace(/android:screenOrientation="[^"]*"/, 'android:screenOrientation="landscape"');
} else {
  landscapeTag = openingTag.replace(/>$/, ' android:screenOrientation="landscape">');
}

xml = xml.replace(openingTag, landscapeTag);
fs.writeFileSync(manifestPath, xml);

if (!xml.includes('android:screenOrientation="landscape"')) {
  console.error('Landscape orientation could not be enforced.');
  process.exit(1);
}
console.log('Landscape orientation enforced on the launcher activity.');
