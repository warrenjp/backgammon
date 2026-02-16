const VERSION_HISTORY = [
  {
    version: "v5.0",
    date: "2026-02-14",
    changes: [
      "Final polish release with warmer color scheme, larger dice, help modal, auto-move, and game over summary",
      "Larger 52x52px dice with CSS dot patterns instead of Unicode characters, 3D shadow effects",
      "Rules/Help modal accessible via '?' button: backgammon rules summary, app controls, keyboard shortcuts",
      "Improved version badge: larger, hover color change and underline, changelog tooltip on hover",
      "Auto-move: when only one legal move exists, it is automatically played after 300ms with a flash indicator",
      "Better checker count badges: prominent filled circle with contrasting background on stacked checkers (5+)",
      "Game over summary modal: winner, total turns, moves per player, hits per player, gammon/backgammon detection, Play Again button",
      "Warmer color scheme: page background changed from cold dark blue to warm dark brown, warmer header/footer bars, muted gold buttons",
      "Micro-interactions: button hover brighten/scale, board canvas glow on active turn, confirm button green flash, smooth CSS transitions on all interactive elements"
    ]
  },
  {
    version: "v4.0",
    date: "2026-02-14",
    changes: [
      "Fixed layout: board and game log are always side by side (no vertical stacking on narrow screens)",
      "Canvas scales down via max-width calc to always leave room for the 180px log panel",
      "Move animations fully reworked: intermediate frames render on canvas with glow effect during transit",
      "Player move animation duration 200ms, computer move animation 300ms",
      "Animating flag properly prevents input during animation",
      "Turn indicator is now larger and more prominent with colored backgrounds (green for player, amber pulse for computer)",
      "Computer thinking state shows animated ellipsis effect",
      "Dice roll animation: random faces cycle for 400ms before landing with CSS bounce/scale transform",
      "Board reduced from 900x560 to 860x520 with proportionally adjusted constants for better viewport fit",
      "Improved computer AI: blot penalty in opponent home board, 6-prime bonus, anchor bonus, bearing-off race detection, pip count comparison, context-aware hitting",
      "Game statistics panel in log area: turn number, moves made, hit counts, checker distribution",
      "Turn transition flash: header bar briefly changes color when switching to computer turn",
      "Updated all drawing constants proportionally for the smaller board size"
    ]
  },
  {
    version: "v3.0",
    date: "2026-02-14",
    changes: [
      "Fixed layout: board and game log now use flexbox side-by-side within ~1100px, no horizontal scrolling",
      "Board canvas is responsive - scales down on narrow viewports",
      "Improved move animations: checker slides are properly connected for both player and computer moves",
      "Animation disables click input during transition for stability",
      "Larger point number labels (13px) with lighter color and subtle text shadow",
      "Dice values shown on highlighted destination triangles so player knows which die applies",
      "Game log is now a fixed-height scrollable panel flush beside the board with left border separator",
      "Game log uses smaller 12px font with compact abbreviations",
      "Added keyboard shortcuts: Enter=Confirm, Z/Ctrl+Z=Undo, R=Roll, Escape=Deselect",
      "Keyboard shortcut help tooltip displayed below controls",
      "Added synthesized sound effects via Web Audio API: dice roll, checker move, checker hit, win melody",
      "Mute/unmute button for sound effects",
      "Polished board frame with inner shadow/bevel, rounded corners, and gradient wood border"
    ]
  },
  {
    version: "v2.0",
    date: "2026-02-14",
    changes: [
      "Major update with bug fixes, UI improvements, and animations",
      "Fixed critical bug: opening roll tie no longer breaks the game (firstRoll stays true until non-tie)",
      "Fixed click detection: clicking a different valid source now reselects properly",
      "Improved valid move highlighting with brighter colors, outlines, and pulsing glow",
      "Enlarged board from 780x500 to 900x560 for better playability",
      "Added smooth slide animation when checkers move (250ms)",
      "Added visible delay between computer moves (400ms) so player can follow",
      "Removed non-functional doubling cube display",
      "Larger, more visually appealing dice with dot faces drawn on canvas-style elements",
      "Used dice values are now visually dimmed"
    ]
  },
  {
    version: "v1.0",
    date: "2026-02-14",
    changes: [
      "Initial release",
      "Full backgammon game with computer opponent",
      "Click-based piece movement with valid move highlighting",
      "Basic computer AI with hit/point-making/advancement priorities",
      "Proper backgammon rules: bar, bearing off, doubles, forced moves",
      "Pip count display for both players",
      "Game log with move history",
      "Version history tracking"
    ]
  }
];
const CURRENT_VERSION = "v5.0";
