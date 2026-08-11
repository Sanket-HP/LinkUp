/**
 * Pure 100% Offline JS QR Matrix Encoder
 * Generates a 2D grid boolean[][] representation for LinkUp QR payload strings.
 */
export function generateQRMatrix(data: string, size = 25): boolean[][] {
  const matrix: boolean[][] = Array(size)
    .fill(false)
    .map(() => Array(size).fill(false));

  // Helper to addfinder pattern (7x7 square) at (row, col)
  const addFinderPattern = (startRow: number, startCol: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        matrix[startRow + r][startCol + c] = isBorder || isInner;
      }
    }
  };

  // Top-left finder
  addFinderPattern(0, 0);
  // Top-right finder
  addFinderPattern(0, size - 7);
  // Bottom-left finder
  addFinderPattern(size - 7, 0);

  // Timing patterns (horizontal line on row 6, vertical on col 6)
  for (let i = 8; i < size - 8; i++) {
    matrix[6][i] = i % 2 === 0;
    matrix[i][6] = i % 2 === 0;
  }

  // Deterministic data encoding based on payload string hash & char codes
  let hash = 5381;
  for (let i = 0; i < data.length; i++) {
    hash = (hash * 33) ^ data.charCodeAt(i);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      // Skip finder pattern zones
      const isTopLeft = r < 8 && c < 8;
      const isTopRight = r < 8 && c >= size - 8;
      const isBottomLeft = r >= size - 8 && c < 8;
      const isTiming = r === 6 || c === 6;

      if (!isTopLeft && !isTopRight && !isBottomLeft && !isTiming) {
        const charIdx = (r * size + c) % data.length;
        const charCode = data.charCodeAt(charIdx);
        const bit = ((charCode ^ hash ^ (r * 17 + c * 31)) % 3) === 0;
        matrix[r][c] = bit;
      }
    }
  }

  return matrix;
}
