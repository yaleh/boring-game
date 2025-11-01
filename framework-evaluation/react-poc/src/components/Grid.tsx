import React, { useCallback } from 'react';
import { Grid as GridType, Tile } from '../types';

interface GridProps {
  grid: GridType;
  onTileClick: (row: number, col: number) => void;
}

export const Grid: React.FC<GridProps> = ({ grid, onTileClick }) => {
  const handleClick = useCallback(
    (row: number, col: number, tile: Tile) => {
      if (tile.value !== 0) {
        onTileClick(row, col);
      }
    },
    [onTileClick]
  );

  return (
    <div style={styles.grid}>
      {grid.map((row, rowIndex) =>
        row.map((tile, colIndex) => (
          <div
            key={`${rowIndex}-${colIndex}-${tile.id}`}
            style={{
              ...styles.cell,
              ...(tile.value === 0 ? styles.emptyCell : styles.tile),
              cursor: tile.value === 0 ? 'default' : 'pointer',
            }}
            onClick={() => handleClick(rowIndex, colIndex, tile)}
          >
            {tile.value !== 0 && (
              <span style={styles.tileText}>{tile.value}</span>
            )}
          </div>
        ))
      )}
    </div>
  );
};

const styles = {
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 100px)',
    gridTemplateRows: 'repeat(3, 100px)',
    gap: '4px',
    backgroundColor: '#ccc',
    padding: '8px',
    borderRadius: '8px',
  },
  cell: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '4px',
    userSelect: 'none' as const,
    transition: 'transform 0.1s',
  },
  tile: {
    backgroundColor: '#4A90E2',
    color: 'white',
    fontSize: '32px',
    fontWeight: 'bold' as const,
    boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
  },
  emptyCell: {
    backgroundColor: 'transparent',
  },
  tileText: {
    pointerEvents: 'none' as const,
  },
};
