// scrypt (RFC 7914) pour le navigateur : PBKDF2-HMAC-SHA256 par WebCrypto, mélange Salsa20/8 en JavaScript.
// Même résultat que crypto.scryptSync de Node : les fichiers chiffrés restent compatibles avec la version ordinateur.

async function pbkdf2(motDePasse, sel, longueur) {
  const cle = await crypto.subtle.importKey('raw', motDePasse, 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: sel, iterations: 1, hash: 'SHA-256' }, cle, longueur * 8));
}

function salsa208(B, x) {
  for (let i = 0; i < 16; i++) x[i] = B[i];
  for (let i = 0; i < 8; i += 2) {
    let t;
    t = x[0] + x[12]; x[4] ^= (t << 7) | (t >>> 25); t = x[4] + x[0]; x[8] ^= (t << 9) | (t >>> 23);
    t = x[8] + x[4]; x[12] ^= (t << 13) | (t >>> 19); t = x[12] + x[8]; x[0] ^= (t << 18) | (t >>> 14);
    t = x[5] + x[1]; x[9] ^= (t << 7) | (t >>> 25); t = x[9] + x[5]; x[13] ^= (t << 9) | (t >>> 23);
    t = x[13] + x[9]; x[1] ^= (t << 13) | (t >>> 19); t = x[1] + x[13]; x[5] ^= (t << 18) | (t >>> 14);
    t = x[10] + x[6]; x[14] ^= (t << 7) | (t >>> 25); t = x[14] + x[10]; x[2] ^= (t << 9) | (t >>> 23);
    t = x[2] + x[14]; x[6] ^= (t << 13) | (t >>> 19); t = x[6] + x[2]; x[10] ^= (t << 18) | (t >>> 14);
    t = x[15] + x[11]; x[3] ^= (t << 7) | (t >>> 25); t = x[3] + x[15]; x[7] ^= (t << 9) | (t >>> 23);
    t = x[7] + x[3]; x[11] ^= (t << 13) | (t >>> 19); t = x[11] + x[7]; x[15] ^= (t << 18) | (t >>> 14);
    t = x[0] + x[3]; x[1] ^= (t << 7) | (t >>> 25); t = x[1] + x[0]; x[2] ^= (t << 9) | (t >>> 23);
    t = x[2] + x[1]; x[3] ^= (t << 13) | (t >>> 19); t = x[3] + x[2]; x[0] ^= (t << 18) | (t >>> 14);
    t = x[5] + x[4]; x[6] ^= (t << 7) | (t >>> 25); t = x[6] + x[5]; x[7] ^= (t << 9) | (t >>> 23);
    t = x[7] + x[6]; x[4] ^= (t << 13) | (t >>> 19); t = x[4] + x[7]; x[5] ^= (t << 18) | (t >>> 14);
    t = x[10] + x[9]; x[11] ^= (t << 7) | (t >>> 25); t = x[11] + x[10]; x[8] ^= (t << 9) | (t >>> 23);
    t = x[8] + x[11]; x[9] ^= (t << 13) | (t >>> 19); t = x[9] + x[8]; x[10] ^= (t << 18) | (t >>> 14);
    t = x[15] + x[14]; x[12] ^= (t << 7) | (t >>> 25); t = x[12] + x[15]; x[13] ^= (t << 9) | (t >>> 23);
    t = x[13] + x[12]; x[14] ^= (t << 13) | (t >>> 19); t = x[14] + x[13]; x[15] ^= (t << 18) | (t >>> 14);
  }
  for (let i = 0; i < 16; i++) B[i] = (B[i] + x[i]) | 0;
}

// BlockMix : X (2r blocs de 16 mots) -> Y, puis Y réordonné dans X.
function blockMix(X, Y, r, tmp, x) {
  const n = 32 * r;
  for (let i = 0; i < 16; i++) tmp[i] = X[n - 16 + i];
  for (let b = 0; b < 2 * r; b++) {
    for (let i = 0; i < 16; i++) tmp[i] ^= X[b * 16 + i];
    salsa208(tmp, x);
    const dest = (b % 2 === 0 ? b / 2 : r + (b - 1) / 2) * 16;
    for (let i = 0; i < 16; i++) Y[dest + i] = tmp[i];
  }
  X.set(Y);
}

function roMix(octets, N, r) {
  const n = 32 * r;
  const X = new Int32Array(n), Y = new Int32Array(n), V = new Int32Array(n * N);
  const tmp = new Int32Array(16), x = new Int32Array(16);
  const vue = new DataView(octets.buffer, octets.byteOffset, octets.byteLength);
  for (let i = 0; i < n; i++) X[i] = vue.getInt32(i * 4, true);
  for (let i = 0; i < N; i++) { V.set(X, i * n); blockMix(X, Y, r, tmp, x); }
  for (let i = 0; i < N; i++) {
    const j = X[n - 16] & (N - 1);
    for (let k = 0; k < n; k++) X[k] ^= V[j * n + k];
    blockMix(X, Y, r, tmp, x);
  }
  for (let i = 0; i < n; i++) vue.setInt32(i * 4, X[i], true);
}

export async function scrypt(motDePasse, sel, longueur, { N = 16384, r = 8, p = 1 } = {}) {
  if (N < 2 || (N & (N - 1)) !== 0) throw new Error('scrypt : N doit être une puissance de 2');
  const B = await pbkdf2(motDePasse, sel, p * 128 * r);
  for (let i = 0; i < p; i++) roMix(B.subarray(i * 128 * r, (i + 1) * 128 * r), N, r);
  return pbkdf2(motDePasse, B, longueur);
}
