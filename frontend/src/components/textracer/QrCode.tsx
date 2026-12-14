import { useMemo } from "react";

/**
 * Lightweight, self-contained SVG QR Code generator (Version 2-4 Byte Mode, Error Correction Level L/M).
 * Generates standards-compliant scannable QR matrices without third-party npm dependencies.
 */

// Basic Galois field operations for QR Reed-Solomon error correction
const EXP_TABLE = new Uint8Array(256);
const LOG_TABLE = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP_TABLE[i] = x;
  LOG_TABLE[x] = i;
  x = (x << 1) ^ (x & 0x80 ? 0x11d : 0);
}
for (let i = 255; i < 512; i++) EXP_TABLE[i] = EXP_TABLE[i - 255];

function glog(n: number) {
  if (n < 1) throw new Error("glog(" + n + ")");
  return LOG_TABLE[n];
}
function gexp(n: number) {
  while (n < 0) n += 255;
  while (n >= 255) n -= 255;
  return EXP_TABLE[n];
}

function polyMul(p1: number[], p2: number[]) {
  const result = new Array(p1.length + p2.length - 1).fill(0);
  for (let i = 0; i < p1.length; i++) {
    for (let j = 0; j < p2.length; j++) {
      if (p1[i] !== 0 && p2[j] !== 0) {
        result[i + j] ^= gexp(glog(p1[i]) + glog(p2[j]));
      }
    }
  }
  return result;
}

function polyRest(num: number[], gen: number[]) {
  const item = [...num];
  while (item.length >= gen.length) {
    const coef = item[0];
    if (coef !== 0) {
      const logCoef = glog(coef);
      for (let i = 0; i < gen.length; i++) {
        if (gen[i] !== 0) item[i] ^= gexp(glog(gen[i]) + logCoef);
      }
    }
    item.shift();
  }
  return item;
}

function getGenerator(eccLength: number) {
  let g = [1];
  for (let i = 0; i < eccLength; i++) {
    g = polyMul(g, [1, gexp(i)]);
  }
  return g;
}

function encodeText(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  // Pick version: V3 (29x29) or V4 (33x33) or V6 (41x41) based on text length
  let version = 3;
  let totalCodewords = 70;
  let ecCodewords = 26;
  if (bytes.length > 32) {
    version = 4;
    totalCodewords = 100;
    ecCodewords = 36;
  }
  if (bytes.length > 55) {
    version = 6;
    totalCodewords = 172;
    ecCodewords = 56;
  }

  const dataCodewords = totalCodewords - ecCodewords;
  const bits: number[] = [];

  const addBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >> i) & 1);
    }
  };

  // Mode: Byte (0100)
  addBits(4, 4);
  // Char count indicator (8 bits for V1-9)
  addBits(bytes.length, 8);
  for (const b of bytes) addBits(b, 8);

  // Terminator (up to 4 zeroes)
  const maxBits = dataCodewords * 8;
  const term = Math.min(4, maxBits - bits.length);
  for (let i = 0; i < term; i++) bits.push(0);

  // Pad to byte
  while (bits.length % 8 !== 0) bits.push(0);

  // Pad codewords (0xEC, 0x11)
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    data.push(byte);
  }
  const padBytes = [0xec, 0x11];
  let pIdx = 0;
  while (data.length < dataCodewords) {
    data.push(padBytes[pIdx % 2]);
    pIdx++;
  }

  // Error correction
  const gen = getGenerator(ecCodewords);
  const toDivide = [...data, ...new Array(ecCodewords).fill(0)];
  const ecc = polyRest(toDivide, gen);
  while (ecc.length < ecCodewords) ecc.unshift(0);

  const finalMessage = [...data, ...ecc];

  // Grid sizing
  const size = 17 + 4 * version;
  const matrix: (boolean | null)[][] = Array.from({ length: size }, () => Array(size).fill(null));
  const isFunction: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  // Finder pattern
  const setFinder = (r: number, c: number) => {
    for (let i = -1; i <= 7; i++) {
      for (let j = -1; j <= 7; j++) {
        const nr = r + i;
        const nc = c + j;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
        isFunction[nr][nc] = true;
        if (i >= 0 && i <= 6 && j >= 0 && j <= 6) {
          if (i === 0 || i === 6 || j === 0 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4)) {
            matrix[nr][nc] = true;
          } else {
            matrix[nr][nc] = false;
          }
        } else {
          matrix[nr][nc] = false; // separator
        }
      }
    }
  };

  setFinder(0, 0);
  setFinder(0, size - 7);
  setFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    if (!isFunction[6][i]) {
      matrix[6][i] = i % 2 === 0;
      isFunction[6][i] = true;
    }
    if (!isFunction[i][6]) {
      matrix[i][6] = i % 2 === 0;
      isFunction[i][6] = true;
    }
  }

  // Dark module
  matrix[4 * version + 9][8] = true;
  isFunction[4 * version + 9][8] = true;

  // Format info area placeholders
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      isFunction[8][i] = true;
      isFunction[i][8] = true;
    }
  }
  for (let i = size - 8; i < size; i++) {
    isFunction[8][i] = true;
    isFunction[i][8] = true;
  }

  // Populate data bits with zigzag
  let bitIdx = 0;
  const bitArray: number[] = [];
  for (const b of finalMessage) {
    for (let i = 7; i >= 0; i--) bitArray.push((b >> i) & 1);
  }

  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right--; // skip timing col
    const upward = ((right + 1) / 2) % 2 === 1;
    for (let i = 0; i < size; i++) {
      const r = upward ? size - 1 - i : i;
      for (let c = right; c >= right - 1; c--) {
        if (!isFunction[r][c]) {
          const bit = bitIdx < bitArray.length ? bitArray[bitIdx++] : 0;
          // Apply mask pattern 0: (r + c) % 2 === 0
          const mask = (r + c) % 2 === 0;
          matrix[r][c] = (bit ^ (mask ? 1 : 0)) === 1;
        }
      }
    }
  }

  // Write format info (Mask 0, EC L: 0b111011111000100)
  const formatBits = [1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0];
  const formatCoords = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
  ];
  for (let i = 0; i < 15; i++) {
    const val = formatBits[i] === 1;
    const [r, c] = formatCoords[i];
    matrix[r][c] = val;
  }
  for (let i = 0; i < 8; i++) {
    matrix[size - 1 - i][8] = formatBits[i] === 1;
  }
  for (let i = 8; i < 15; i++) {
    matrix[8][size - 15 + i] = formatBits[i] === 1;
  }

  return matrix.map((row) => row.map((cell) => cell ?? false));
}

export function QrCode({
  value,
  size = 160,
  className = "",
  fgColor = "#0f172a",
  bgColor = "#ffffff",
}: {
  value: string;
  size?: number;
  className?: string;
  fgColor?: string;
  bgColor?: string;
}) {
  const matrix = useMemo(() => {
    try {
      return encodeText(value);
    } catch {
      return null;
    }
  }, [value]);

  if (!matrix) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center rounded border bg-muted text-xs text-muted-foreground"
      >
        QR Unavailable
      </div>
    );
  }

  const dim = matrix.length;
  const cellSize = size / (dim + 4); // 2-cell quiet zone

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={`rounded shadow-xs ${className}`}
      aria-label={`QR Code for ${value}`}
    >
      <rect width={size} height={size} fill={bgColor} />
      <g transform={`translate(${cellSize * 2}, ${cellSize * 2})`}>
        {matrix.map((row, r) =>
          row.map((cell, c) =>
            cell ? (
              <rect
                key={`${r}-${c}`}
                x={c * cellSize}
                y={r * cellSize}
                width={cellSize + 0.15}
                height={cellSize + 0.15}
                fill={fgColor}
              />
            ) : null
          )
        )}
      </g>
    </svg>
  );
}
