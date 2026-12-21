const fs = require('node:fs');
const manifestPath = 'android/app/src/main/AndroidManifest.xml';

function lockLandscape(xml) {
  const activities = [...xml.matchAll(/<activity\b[^>]*>[\s\S]*?<\/activity>/g)].map(match => match[0]);
  const launcher = activities.find(block =>
    block.includes('android.intent.action.MAIN') &&
    block.includes('android.intent.category.LAUNCHER')
  );
  const selected = launcher || activities.find(block => /android:name="[^"]*MainActivity"/.test(block));
  if (!selected) throw new Error('Could not find the launcher activity in AndroidManifest.xml.');

  const openingTag = selected.match(/<activity\b[^>]*>/s)[0];
  const landscapeTag = /android:screenOrientation="[^"]*"/.test(openingTag)
    ? openingTag.replace(/android:screenOrientation="[^"]*"/, 'android:screenOrientation="landscape"')
    : openingTag.replace(/>$/, ' android:screenOrientation="landscape">');

  const updated = xml.replace(openingTag, landscapeTag);
  if (!updated.includes('android:screenOrientation="landscape"')) {
    throw new Error('Landscape orientation could not be enforced.');
  }
  return updated;
}

if (require.main === module) {
  if (!fs.existsSync(manifestPath)) {
    console.error('Android manifest not found. Run npx cap add android first.');
    process.exit(1);
  }
  const xml = fs.readFileSync(manifestPath, 'utf8');
  fs.writeFileSync(manifestPath, lockLandscape(xml));
  console.log('Landscape orientation enforced on the launcher activity.');
}

module.exports = { lockLandscape };
