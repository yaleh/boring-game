# State Transition Diagrams - Puzzle Game

## Overview

This document provides comprehensive state transition diagrams for the puzzle game, showing how game state flows through various operations including tile movements, game lifecycle, undo/redo, and persistence.

---

## 1. Game Lifecycle State Machine

```
┌─────────────┐
│   INITIAL   │◄─────────────┐
│   STATE     │              │
└──────┬──────┘              │
       │                     │
       │ newGame()           │
       ▼                     │
┌─────────────┐              │
│   IDLE      │              │
│ (Not Playing│              │
│  - New Game │              │
│    Ready)   │              │
└──────┬──────┘              │
       │                     │
       │ startGame()         │
       ▼                     │
┌─────────────┐              │
│   PLAYING   │              │
│  (Active    │              │
│   Game)     │              │
└──────┬──────┘              │
       │                     │
       ├─ moveTile() ─────────┤
       │                     │
       │ pauseGame()         │
       ▼                     │
┌─────────────┐              │
│   PAUSED    │              │
│  (Game      │              │
│  Stopped)   │              │
└──────┬──────┘              │
       │                     │
       │ resumeGame()        │
       ├─ resetGame() ───────┤
       │                     │
       │ isSolved() == true  │
       ▼                     │
┌─────────────┐              │
│    WON      │              │
│ (Victory    │              │
│  Achieved)  │              │
└──────┬──────┘              │
       │                     │
       │ newGame()           │
       └─────────────────────┘
```

### Transition Details

| From | To | Trigger | Action |
|------|----|---------|--------|
| INITIAL | IDLE | newGame() | Initialize board, reset moves |
| IDLE | PLAYING | startGame() | Set start time, update status |
| PLAYING | PAUSED | pauseGame() | Store pause time, stop timer |
| PAUSED | PLAYING | resumeGame() | Resume from pause time |
| PLAYING | WON | isSolved() == true | Set win time, save best score |
| PLAYING | IDLE | resetGame() | Reset to initial state |
| PAUSED | IDLE | resetGame() | Reset to initial state |
| WON | IDLE | newGame() | Start new game |
| ANY | IDLE | loadGame() | Load from persistence |

---

## 2. Tile Movement State Flow

```
┌──────────────────────────────────────────────────────────────┐
│                     PLAYING STATE                            │
│  ┌───────────────────────────────────────────────────────┐  │
│  │ Current: Tile at (row, col)                            │  │
│  │ Empty: Position (emptyRow, emptyCol)                   │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────┬────────────────────────────────────────┘
                      │
                      │ User clicks tile at (row, col)
                      ▼
              ┌────────────────┐
              │  Validate Move │
              └────────┬───────┘
                       │
                       │ isAdjacent(empty, tile)?
                       │
            ┌──────────┴──────────┐
            ▼                     ▼
        YES (Valid)          NO (Invalid)
            │                     │
            ▼                     ▼
    ┌────────────────┐    ┌──────────────────┐
    │ Update History │    │ Reject Move      │
    │  - Push to     │    │  - No state      │
    │    past[]      │    │    change        │
    │  - Clear       │    │  - Show invalid  │
    │    future[]    │    │    move feedback │
    └────────┬───────┘    └──────────────────┘
             │
             ▼
    ┌────────────────┐
    │ Update State   │
    │  - Swap tiles  │
    │  - Increment   │
    │    moves       │
    │  - Update      │
    │    positions   │
    └────────┬───────┘
             │
             ▼
    ┌────────────────┐
    │ Check Victory  │
    └────────┬───────┘
             │
             ▼
      isSolved()?
             │
      ┌──────┴──────┐
      ▼             ▼
    YES           NO
      │             │
      ▼             ▼
┌──────────┐  ┌──────────────┐
│   WON    │  │   PLAYING    │
│  STATE   │  │   (Continue) │
└──────────┘  └──────────────┘
```

### Move Validation Rules

1. **Adjacency Check**: Tile must be adjacent (Manhattan distance = 1)
   ```
   |r1 - r2| + |c1 - c2| = 1
   ```

2. **Bounds Check**: Both positions must be within board

3. **Immutability Check**: New grid created, existing not mutated

4. **History Check**: Current state pushed to past[] before update

---

## 3. Undo/Redo State Machine

```
┌─────────────────────────────────────────────────────────────────┐
│                      History Management                         │
│                                                                  │
│  History State: {                                               │
│    past: [S₀, S₁, S₂, ..., Sₙ₋₁]  ◄─── Older (index 0)         │
│    present: Sₙ                       ◄─── Current              │
│    future: [Sₙ₊₁, Sₙ₊₂, ...]       ◄─── Newer (index 0)       │
│  }                                                             │
└─────────────────────────────────────────────────────────────────┘
                        │
                        │ Action: MOVE_TILE
                        ▼
                   ┌────────────┐
                   │ Undo Stack │
                   │   (past)   │
                   └──────┬─────┘
                          │ push(Sₙ)
                          │
                          ▼
                   ┌────────────┐
                   │   Present  │
                   │     Sₙ₊₁   │
                   └──────┬─────┘
                          │
                          ▼
                   ┌────────────┐
                   │  Future    │
                   │   Stack    │
                   │  (cleared) │
                   └────────────┘

                        │
                        │ Action: UNDO
                        ▼
        ┌──────────────────────────────────┐
        │ 1. Pop from past[]               │
        │ 2. Set present = popped state    │
        │ 3. Push old present to future[]  │
        └──────────┬───────────────────────┘
                   │
                   ▼
            ┌────────────┐
            │  Updated   │
            │  State     │
            └────────────┘

                        │
                        │ Action: REDO
                        ▼
        ┌──────────────────────────────────┐
        │ 1. Pop from future[]              │
        │ 2. Set present = popped state     │
        │ 3. Push old present to past[]     │
        └──────────┬────────────────────────┘
                   │
                   ▼
            ┌────────────┐
            │  Updated   │
            │  State     │
            └────────────┘
```

### Undo/Redo Constraints

```
┌─────────────────────────────────────────────────────────┐
│ Constraint Checks:                                      │
├─────────────────────────────────────────────────────────┤
│ • canUndo() → past.length > 0                          │
│ • canRedo() → future.length > 0                        │
│ • maxHistory → limit past/future size                  │
│ • snapshot integrity → verify checksums                │
└─────────────────────────────────────────────────────────┘
```

### State Diagram: Multiple Actions with Undo/Redo

```
Time →
S₀ ──▶ S₁ ──▶ S₂ ──▶ S₃ ──▶ S₄
                ↑       │
                │       ▼
                │    S₄ ◀─UNDO
                │       │
                │       ▼
                │    S₃ ◀─UNDO
                │       │
                │       ▼
                │    S₂ ◀─UNDO (Current)
                │       │
                │       ▼
                │    S₂ ──▶ S₃ ◀─REDO
                │             │
                │             ▼
                │          S₄ ◀─REDO
                │             │
                │             ▼
                └───────── S₄ (Current)
```

---

## 4. Persistence State Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    Persistence Lifecycle                        │
└─────────────────────┬───────────────────────────────────────────┘
                      │
                      ▼
              ┌───────────────┐
              │  State Change │
              │  (Any Action) │
              └───────┬───────┘
                      │
                      ▼
              ┌───────────────┐
              │ Mark as Dirty │
              │ (isDirty=true)│
              └───────┬───────┘
                      │
                      ▼
              ┌───────────────┐
              │ Debounce Save │
              │ (500ms delay) │
              └───────┬───────┘
                      │
                      ▼
        ┌─────────────────────────────┐
        │   Persist to localStorage   │
        │  - Serialize state          │
        │  - Calculate checksum       │
        │  - Store with timestamp     │
        └─────────┬───────────────────┘
                  │
                  ▼
        ┌─────────────────────────────┐
        │    Update Metadata          │
        │  - lastSaved = now          │
        │  - isDirty = false          │
        └─────────┬───────────────────┘
                  │
                  ▼
            ┌───────────────┐
            │     DONE      │
            └───────────────┘

    ┌──────────────────────────────────────────┐
    │          Load from Persistence            │
    └─────────────┬────────────────────────────┘
                  │
                  ▼
        ┌─────────────────────────────┐
        │ 1. Check localStorage       │
        │ 2. Verify checksum          │
        │ 3. Parse & validate         │
        │ 4. Restore state            │
        └─────────┬───────────────────┘
                  │
                  ▼
        ┌─────────────────────────────┐
        │ 5. Clear isDirty flag       │
        │ 6. Update metadata          │
        └─────────┬───────────────────┘
                  │
                  ▼
            ┌───────────────┐
            │ State Loaded  │
            └───────────────┘
```

### Persistence Error Handling

```
┌─────────────────────────────────────────┐
│         Persist Operation               │
└─────────────┬───────────────────────────┘
              │
              ▼
    ┌───────────────────┐
    │ Write to Storage  │
    └───────┬───────────┘
            │
            ▼
    ┌───────────────────┐
    │ Success?          │
    └───────┬─────┬─────┘
            │     │
          YES     NO
            │     │
            ▼     ▼
    ┌─────────┐ ┌──────────────┐
    │  DONE   │ │  Handle Error│
    └─────────┘ │              │
                │ 1. Log error │
                │ 2. Retry?    │
                │ 3. Fallback  │
                └──────┬───────┘
                       ▼
                ┌──────────────┐
                │ Show Warning │
                │ to User      │
                └──────────────┘
```

---

## 5. Time-Travel Debugging Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                Time-Travel Debugging System                     │
│                                                                 │
│  Development Mode Only: Redux DevTools Adapter                  │
└─────────────────────┬───────────────────────────────────────────┘
                      │
                      ▼
            ┌───────────────────┐
            │ Any State Change  │
            └───────┬───────────┘
                    │
                    ▼
            ┌───────────────────┐
            │ Record Snapshot   │
            │  - Action: {id,   │
            │    type, payload} │
            │  - State: Full    │
            │    GameState      │
            │  - Timestamp      │
            └───────┬───────────┘
                    │
                    ▼
            ┌───────────────────┐
            │ Send to DevTools  │
            │  - Action logged  │
            │  - State tree     │
            │  - Time diff      │
            └───────┬───────────┘
                    │
                    ▼
    ┌──────────────────────────────────────────┐
    │           Debugger Interface              │
    │                                           │
    │  ┌────────────────────────────────────┐  │
    │  │ Timeline:                           │  │
    │  │  S₀ ──a1── S₁ ──a2── S₂ ──a3── S₃  │  │
    │  │     ↑        ↑        ↑             │  │
    │  │  |____|   |____|   |____|          │  │
    │  │   Inspect actions & states           │  │
    │  └────────────────────────────────────┘  │
    │                                           │
    │  Available Operations:                    │
    │  • Jump to any state (S₀, S₁, S₂, S₃)    │
    │  • Replay sequence                        │
    │  • Inspect action payloads                │
    │  • Compare states (diff)                  │
    └───────────────────────────────────────────┘
```

### Debug Actions Logged

```
Action Type        Payload              Effect
─────────────────────────────────────────────────────────────
MOVE_TILE         {tileId, from, to}   Tile moved
UNDO              {}                   Moved to past state
REDO              {}                   Moved to future state
NEW_GAME          {seed, size}         New game initialized
RESET_GAME        {}                   Game reset
SET_PREFERENCE    {key, value}         Player preference changed
TOGGLE_HINTS      {enabled}            Hints toggle
```

---

## 6. Complete State Transition Summary

### State Transitions by Category

**Game Flow Transitions:**
- `INITIAL → IDLE → PLAYING → WON/IDLE`
- `PLAYING → PAUSED → PLAYING`
- `ANY → IDLE` (via reset/load)

**Tile Movement Transitions:**
- `PLAYING + VALID_MOVE → PLAYING`
- `PLAYING + INVALID_MOVE → PLAYING (no change)`
- `PLAYING + SOLVED_MOVE → WON`

**History Transitions:**
- `ANY_STATE + ACTION → HISTORY_UPDATED`
- `STATE + UNDO → PREVIOUS_STATE`
- `STATE + REDO → NEXT_STATE`

**Persistence Transitions:**
- `STATE_CHANGE → PERSIST_PENDING → PERSISTED/ERROR`
- `LOAD_REQUEST → VALIDATION → LOADED/ERROR`

**Debug Transitions:**
- `STATE_CHANGE → DEVTOOLS_RECORDED`
- `DEBUGGER_COMMAND → STATE_SELECTED`

---

## Implementation Notes

### State Transition Validation

```typescript
// Validate state transitions
function validateTransition(from: GameStatus, to: GameStatus, action: string): boolean {
  const validTransitions = {
    INITIAL: ['IDLE'],
    IDLE: ['PLAYING', 'IDLE'],
    PLAYING: ['PAUSED', 'WON', 'IDLE'],
    PAUSED: ['PLAYING', 'IDLE'],
    WON: ['IDLE']
  };

  return validTransitions[from]?.includes(to) || false;
}
```

### Atomic Operations

All state transitions must be atomic:
- Either fully complete or fully rollback
- No partial updates
- History maintained on success only

### Error Recovery

On transition failure:
1. Keep previous state
2. Log error with context
3. Notify user if necessary
4. Attempt recovery if possible

This comprehensive state diagram ensures predictable, testable, and debuggable state management throughout the game lifecycle.
