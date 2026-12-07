import fs from 'node:fs';

const files = [
  'src/app/index.tsx',
  'src/app/business.tsx',
  'src/components/themed-text.tsx',
  'src/constants/theme.ts',
  'src/components/animated-icon.tsx',
  'src/components/animated-icon.module.css',
];

let failures = 0;
for (const file of files) {
  if (!fs.existsSync(file)) {
    console.error(`[FAIL] Fichier absent : ${file}`);
    failures++;
    continue;
  }

  const source = fs.readFileSync(file, 'utf8');
  const colors = [...source.matchAll(/#[0-9a-f]{3,8}\b/gi)].map((match) => match[0]);
  const nonMonochrome = colors.filter((color) => {
    let hex = color.slice(1);
    if (hex.length === 3 || hex.length === 4) hex = [...hex.slice(0, 3)].map((part) => part + part).join('');
    if (hex.length !== 6 && hex.length !== 8) return true;
    return !(hex.slice(0, 2) === hex.slice(2, 4) && hex.slice(2, 4) === hex.slice(4, 6));
  });

  if (nonMonochrome.length) {
    console.error(`[FAIL] ${file} contient des couleurs non monochromes : ${[...new Set(nonMonochrome)].join(', ')}`);
    failures++;
  } else {
    console.log(`[OK] ${file} : ${colors.length} couleurs hex vérifiées, toutes en niveaux de gris.`);
  }
}

if (failures) process.exit(1);
console.log('Contrôle SHOFT monochrome blanc / gris / graphite réussi.');
