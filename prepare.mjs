import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const save = (name, data) => writeFileSync(new URL(name, import.meta.url), data);
const data = JSON.stringify(JSON.parse(read('products.json')), null, 2).replaceAll('<', '\\u003c');
const embedded = '<script type="application/json" id="hl-products">\n' + data + '\n</script>';
const version = name => createHash('sha256').update(read(name)).digest('hex').slice(0,12);
const index = read('index.html')
  .replace(/<script type="application\/json" id="hl-products">[\s\S]*?<\/script>/, () => embedded)
  .replace(/\.\/(styles\.css|rack-model\.js|app\.js)(?:\?v=[a-f0-9]+)?(?=")/g, (_, name) => './' + name + '?v=' + version(name));
save('index.html', index);

if (process.argv.includes('--preview')) {
  const css = read('styles.css').replace(/^body[^\n]+\n/, '').replace('min-height:100vh;', '');
  const app = read('app.js')
    .replace("JSON.parse(document.getElementById('hl-products').textContent)", () => data);
  const body = index.split('<body>')[1].split(embedded)[0];
  save('../homelab-chat-vorschau.html', '<style>\n' + css + '\n</style>\n' + body.trim() + '\n<script>\n' + read('rack-model.js') + '\n' + app + '</script>\n');
}
