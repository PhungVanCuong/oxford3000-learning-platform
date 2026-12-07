const path = require('path');

const url = process.argv[2] || 'exp://127.0.0.1:8081';

try {
  const { toQR } = require(path.resolve(__dirname, '../node_modules/toqr'));
  const data = toQR(url);
  const extent = Math.sqrt(data.byteLength) | 0;

  // Render compact half-block QR with white background & black modules for instant phone scan
  const TOP_BOTTOM = '\x1b[30;107m';
  const RESET = '\x1b[0m';
  const BLOCK_FULL = '\u2588';
  const BLOCK_UPPER = '\u2580';
  const BLOCK_LOWER = '\u2584';
  const SPACE = ' ';

  const quiet = 2;
  const width = extent + quiet * 2;
  const getCell = (r, c) => {
    const rr = r - quiet;
    const cc = c - quiet;
    if (rr < 0 || cc < 0 || rr >= extent || cc >= extent) return 0; // quiet zone white (0)
    // toqr uses 1 for dark module, 0 for light module
    return data[rr * extent + cc] === 1 ? 1 : 0;
  };

  console.log('');
  console.log('  QUET MA QR BEN DUOI BANG EXPO GO (v58.0.5) HOAC CAMERA IPHONE:');
  console.log('');
  const totalH = extent + quiet * 2;
  for (let r = 0; r < totalH; r += 2) {
    let line = '  ' + TOP_BOTTOM;
    for (let c = 0; c < width; c += 1) {
      const top = getCell(r, c);
      const bot = r + 1 < totalH ? getCell(r + 1, c) : 0;
      if (top === 1 && bot === 1) line += BLOCK_FULL;
      else if (top === 1 && bot === 0) line += BLOCK_UPPER;
      else if (top === 0 && bot === 1) line += BLOCK_LOWER;
      else line += SPACE;
    }
    console.log(line + RESET);
  }
  console.log('');
  console.log(`  Expo Go URL : ${url}`);
  console.log('');
} catch (err) {
  console.log(`  Expo Go URL : ${url}`);
  console.log(`  (Khong render duoc QR du phong: ${err.message})`);
}
