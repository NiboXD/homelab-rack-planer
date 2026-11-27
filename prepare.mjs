import { readFileSync, writeFileSync } from 'node:fs';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const save = (name, data) => writeFileSync(new URL(name, import.meta.url), data);
const data = JSON.stringify(JSON.parse(read('products.json')), null, 2).replaceAll('<', '\\u003c');
const embedded = '<script type="application/json" id="hl-products">\n' + data + '\n</script>';
const index = read('index.html').replace(/<script type="application\/json" id="hl-products">[\s\S]*?<\/script>/, () => embedded);
save('index.html', index);

if (process.argv.includes('--preview')) {
  const css = read('styles.css').replace(/^body[^\n]+\n/, '');
  const app = read('app.js')
    .replace("JSON.parse(document.getElementById('hl-products').textContent)", () => data)
    .replace(/  \/\/ The inline version[\s\S]+?\}\)\(\);\s*$/, '})();\n');
  const body = index.split('<body>')[1].split(embedded)[0].replace(' data-prices', '');
  save('../homelab-chat-vorschau.html', '<style>\n' + css + '\n</style>\n' + body.trim() + '\n<script>\n' + app + '</script>\n');
}
