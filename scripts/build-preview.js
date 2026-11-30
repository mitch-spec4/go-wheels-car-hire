// Copies the plugin's CSS and JS into public/ so the preview and the WordPress
// plugin always use the same files.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const out = path.join(root, 'public');
fs.mkdirSync(out, { recursive: true });
for (const [src, name] of [
  ['gowheels-refine/assets/css/gowheels-refine.css', 'gowheels-refine.css'],
  ['gowheels-refine/assets/js/gowheels-refine.js', 'gowheels-refine.js'],
]) {
  fs.copyFileSync(path.join(root, src), path.join(out, name));
}
fs.writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
console.log('preview assets copied to public/');
