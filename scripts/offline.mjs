// Copies the single-file build to jogar/DOCE-DEFESA.html (play offline by opening the file).
import { copyFileSync, mkdirSync, statSync } from 'node:fs';
mkdirSync('jogar', { recursive: true });
copyFileSync('dist/index.html', 'jogar/DOCE-DEFESA.html');
console.log(`jogar/DOCE-DEFESA.html ${(statSync('jogar/DOCE-DEFESA.html').size / 1e6).toFixed(2)} MB`);
