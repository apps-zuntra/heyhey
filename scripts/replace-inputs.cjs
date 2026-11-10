const fs = require('fs');
const path = require('path');

function walk(dir, filelist = []){
  const files = fs.readdirSync(dir);
  files.forEach(file =>{
    const filepath = path.join(dir, file);
    const stat = fs.statSync(filepath);
    if(stat.isDirectory()){
      if(file === 'node_modules' || file === '.git') return;
      walk(filepath, filelist);
    } else if(file.endsWith('.tsx')){
      filelist.push(filepath);
    }
  });
  return filelist;
}

const projectRoot = path.resolve(__dirname, '..');
const inputModulePath = path.join(projectRoot, 'src', 'components', 'common', 'Input');
const files = walk(path.join(projectRoot, 'src'));
let changed = 0;

files.forEach(file => {
  if (file.endsWith(path.join('components','common','Input.tsx'))) return; // skip the Input component itself
  let src = fs.readFileSync(file, 'utf8');
  if (!src.includes('<input') && !src.includes('<textarea') && !src.includes('<select')) return;

  // Replace simple <input ... /> occurrences with <Input ... />
  let newSrc = src
    .replace(/<input(\s+[^>]*)\/>/g, '<Input$1 />')
    .replace(/<textarea(\s+[^>]*)>([\s\S]*?)<\/textarea>/g, '<Input as="textarea"$1>$2</Input>')
    .replace(/<select(\s+[^>]*)>([\s\S]*?)<\/select>/g, '<Input as="select"$1>$2</Input>');

  if (newSrc === src) return;

  // Ensure import exists
  const importRegex = /import\s+Input\s+from\s+['\"](.+)['\"]/;
  if (!importRegex.test(newSrc)) {
    const dir = path.dirname(file);
    let rel = path.relative(dir, inputModulePath).replace(/\\/g, '/');
    if (!rel.startsWith('.')) rel = './' + rel;
    rel = rel.replace(/\.tsx?$/, '');

    const lines = newSrc.split('\n');
    let insertAt = -1;
    for (let i = 0; i < lines.length; i++){
      if (/^import\s.+from\s+['\"].+['\"]/.test(lines[i])) insertAt = i;
    }
    const importLine = `import Input from '${rel}';`;
    if (insertAt === -1) {
      src = importLine + '\n' + newSrc;
    } else {
      lines.splice(insertAt+1, 0, importLine);
      src = lines.join('\n');
    }
  } else {
    src = newSrc;
  }

  fs.writeFileSync(file, src, 'utf8');
  changed++;
});

console.log(`replace-inputs: processed ${files.length} .tsx files, updated ${changed} files.`);
process.exit(0);
