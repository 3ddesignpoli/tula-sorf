// Assemble the portable build using Node's standard library only.
const fs = require('node:fs');
const path = require('node:path');
const read = p => fs.readFileSync(path.join(__dirname, p), 'utf8');
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, p) =>
    '<style>\n' + read(p) + '\n</style>')
  .replace(/<script src="([^"]+)"><\/script>/g, (_, p) => {
    const license = p.startsWith('vendor/') ? '/*\n' + read('vendor/THREE-LICENSE.txt') + '\n*/\n' : '';
    const script = read(p).replace(/<\/script/gi, '<\\/script');
    return '<script>\n' + license + script + '\n</script>';
  });
const portable = html.replaceAll('tula.png', 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'tula.png')).toString('base64'));
const out = path.join(__dirname, '..', 'Tula Sörf.html');
fs.writeFileSync(out, portable);
console.log('Created', out);
