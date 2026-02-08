# Tokimeki Campus Story Mode

## Project Overview
This project is a browser-based romance simulation game called "Tokimeki Campus Story Mode".
The player selects one of three heroines and plays through a 30-day story, making choices that affect their relationship.

## Technical Architecture
- **Type**: Static Web Application (HTML/CSS/JS)
- **Framework**: Vanilla JavaScript (ES6+)
- **State Management**: `localStorage` (`tokimeki-story-route-v3`)
- **Styling**: Standard CSS (`style.css`)
- **Dependencies**: None (Zero-dependency)

## Project Structure
```
/
├── index.html       # Main application entry point
├── script.js        # Game logic, state management, event handling
├── style.css        # Application styling
├── README.md        # User instructions (Japanese)
├── GEMINI.md        # AI/Developer documentation
├── assets/
│   ├── characters/  # Heroine face icons (minami-face.png, etc.)
│   └── scenes/      # Daily event illustrations
│       ├── minami/  # Minami's scene images (day-01.png to day-30.png)
│       ├── aoi/     # Aoi's scene images
│       └── sakura/  # Sakura's scene images
└── sound01.mp3      # Background music
```

## Game Mechanics

### Heroines
1.  **Minami Tachibana** (`minami`): Sporty, energetic. Focus: "Full Power".
2.  **Aoi Shiraishi** (`aoi`): Smart, quiet honor student. Focus: "Inquiry".
3.  **Sakura Kurokawa** (`sakura`): Artistic, sensitive creator. Focus: "Expression".

### Progression system
- **Duration**: 30 Days.
- **Daily Cycle**:
    -   Scenario display.
    -   User makes a choice (2 options).
    -   **Parameters Update**:
        -   `Affection` (Intimacy)
        -   `Tension` (Nervousness/Distance)
    -   Feedback reaction text.
    -   Proceed to next day.

### Endings
Endings are determined by a score calculated as: `Score = Affection - (Tension * 0.35)`

| Ending Type | Condition |
| :--- | :--- |
| **Lover End** | Score ≥ 72 AND Affection ≥ 84 |
| **Promise End** | Score ≥ 58 |
| **Friendship End** | Score ≥ 44 |
| **Missed End** | Score < 44 |

## Key Functions (script.js)
- `init()`: entry point.
- `renderAll()`: Renders the entire UI based on current state.
- `startStory()`: Begins the main game loop.
- `applyChoice(index)`: Handles player choice, updates stats, checks for ending.
- `buildScene(heroine, day)`: Constructs the daily scene data (merges generic scenes with heroine-specific overrides).

## Asset Naming Conventions
- **Scene Images**: `assets/scenes/{heroineId}/day-{DD}.png` (e.g., `day-01.png`).
- **Faces**: `assets/characters/{heroineId}-face.png`.
