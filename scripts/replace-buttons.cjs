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
const buttonModulePath = path.join(projectRoot, 'src', 'components', 'common', 'Button');
const files = walk(path.join(projectRoot, 'src'));
let changed = 0;

files.forEach(file => {
  if (file.endsWith(path.join('components','common','Button.tsx'))) return; // skip the Button component itself
  let src = fs.readFileSync(file, 'utf8');
  if (!src.includes('<button')) return;

  // Quick heuristic replacements
  const newSrc = src
    .replace(/<button(\s|>)/g, '<Button$1')
    .replace(/<\/button>/g, '</Button>');

  if (newSrc === src) return;

  // Ensure import exists
  const importRegex = /import\s+Button\s+from\s+['\"](.+)['\"]/;
  if (!importRegex.test(newSrc)) {
    const dir = path.dirname(file);
    let rel = path.relative(dir, buttonModulePath).replace(/\\/g, '/');
    if (!rel.startsWith('.')) rel = './' + rel;
    // remove .tsx if present
    rel = rel.replace(/\.tsx?$/, '');

    // Find last import line to insert after
    const lines = newSrc.split('\n');
    let insertAt = -1;
    for (let i = 0; i < lines.length; i++){
      if (/^import\s.+from\s+['\"].+['\"]/.test(lines[i])) insertAt = i;
    }
    const importLine = `import Button from '${rel}';`;
    if (insertAt === -1) {
      // no imports, add at top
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

console.log(`replace-buttons: processed ${files.length} .tsx files, updated ${changed} files.`);
process.exit(0);
