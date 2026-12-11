// Calculation positions from the Lichess puzzle database (CC0).
// The stored reference line is validated with chess.js; live engine confirmation is optional.

export const CALCULATION_SOURCE = {
  name: 'Lichess puzzle database',
  url: 'https://database.lichess.org/#puzzles',
  licence: 'CC0 1.0'
};

export const CALCULATIONS = [
  {
    "id": "calc-0SDMv",
    "title": "Calculate the winning continuation",
    "fen": "2r1kb1r/p2p2pp/1p3B2/7q/2P1Nn2/PP2KPR1/2Q2P2/6R1 b k - 2 23",
    "side": "b",
    "rating": 2030,
    "solutionUci": [
      "f4d5",
      "e3e2",
      "d5f6"
    ],
    "solutionSan": [
      "Nd5+",
      "Ke2",
      "Nxf6"
    ],
    "themes": [
      "advantage",
      "middlegame",
      "short"
    ],
    "hint": "Calculate forcing moves first: checks, captures and threats.",
    "explanation": "The reference line is Nd5+ Ke2 Nxf6. Compare your move with the engine answer before you judge it.",
    "source": "Lichess puzzle 0SDMv (CC0)",
    "url": "https://lichess.org/TYPRUSVu#45"
  },
  {
    "id": "calc-0ygbI",
    "title": "Calculate the winning continuation",
    "fen": "8/pp2Q2p/6pk/8/8/2P5/3q1rPP/4R1K1 w - - 7 26",
    "side": "w",
    "rating": 1819,
    "solutionUci": [
      "e7h4",
      "h6g7",
      "h4f2",
      "d2f2",
      "g1f2"
    ],
    "solutionSan": [
      "Qh4+",
      "Kg7",
      "Qxf2",
      "Qxf2+",
      "Kxf2"
    ],
    "themes": [
      "crushing",
      "endgame",
      "long"
    ],
    "hint": "Calculate forcing moves first: checks, captures and threats.",
    "explanation": "The reference line is Qh4+ Kg7 Qxf2 Qxf2+ Kxf2. Compare your move with the engine answer before you judge it.",
    "source": "Lichess puzzle 0ygbI (CC0)",
    "url": "https://lichess.org/vPOALI7x/black#50"
  },
  {
    "id": "calc-0Eul3",
    "title": "Calculate the winning continuation",
    "fen": "6rk/6rp/1p1n4/p1pN1p2/2PNpP2/PP5P/2Q1BqP1/3R2RK b - - 0 30",
    "side": "b",
    "rating": 1968,
    "solutionUci": [
      "g7g2",
      "d4f3",
      "e4f3"
    ],
    "solutionSan": [
      "Rxg2",
      "Nf3",
      "exf3"
    ],
    "themes": [
      "crushing",
      "middlegame",
      "short"
    ],
    "hint": "Calculate forcing moves first: checks, captures and threats.",
    "explanation": "The reference line is Rxg2 Nf3 exf3. Compare your move with the engine answer before you judge it.",
    "source": "Lichess puzzle 0Eul3 (CC0)",
    "url": "https://lichess.org/7LUpPymY#59"
  },
  {
    "id": "calc-0NlWG",
    "title": "Calculate the winning continuation",
    "fen": "3R4/5k1p/4b1p1/2BP4/4n1PP/7K/5P2/r7 w - - 1 39",
    "side": "w",
    "rating": 1812,
    "solutionUci": [
      "d8f8",
      "f7g7",
      "d5e6"
    ],
    "solutionSan": [
      "Rf8+",
      "Kg7",
      "dxe6"
    ],
    "themes": [
      "crushing",
      "endgame",
      "short"
    ],
    "hint": "Calculate forcing moves first: checks, captures and threats.",
    "explanation": "The reference line is Rf8+ Kg7 dxe6. Compare your move with the engine answer before you judge it.",
    "source": "Lichess puzzle 0NlWG (CC0)",
    "url": "https://lichess.org/t6Qj7EEh/black#76"
  },
  {
    "id": "calc-0vKzS",
    "title": "Calculate the winning continuation",
    "fen": "rn4rk/pp2q3/2p1pbQ1/3p4/2PP1N2/1P3P2/P4PPP/R3K2R w KQ - 3 16",
    "side": "w",
    "rating": 1686,
    "solutionUci": [
      "g6h6",
      "e7h7",
      "h6f6"
    ],
    "solutionSan": [
      "Qh6+",
      "Qh7",
      "Qxf6+"
    ],
    "themes": [
      "crushing",
      "deflection",
      "kingsideAttack",
      "middlegame",
      "short"
    ],
    "hint": "Calculate forcing moves first: checks, captures and threats.",
    "explanation": "The reference line is Qh6+ Qh7 Qxf6+. Compare your move with the engine answer before you judge it.",
    "source": "Lichess puzzle 0vKzS (CC0)",
    "url": "https://lichess.org/pLAEa6nF/black#30"
  },
  {
    "id": "calc-0000D",
    "title": "Calculate the winning continuation",
    "fen": "5rk1/1p3ppp/pq1Q1b2/8/8/1P3N2/P4PPP/3R2K1 b - - 3 27",
    "side": "b",
    "rating": 1640,
    "solutionUci": [
      "f8d8",
      "d6d8",
      "f6d8"
    ],
    "solutionSan": [
      "Rd8",
      "Qxd8+",
      "Bxd8"
    ],
    "themes": [
      "advantage",
      "endgame",
      "short"
    ],
    "hint": "Calculate forcing moves first: checks, captures and threats.",
    "explanation": "The reference line is Rd8 Qxd8+ Bxd8. Compare your move with the engine answer before you judge it.",
    "source": "Lichess puzzle 0000D (CC0)",
    "url": "https://lichess.org/F8M8OS71#53"
  },
  {
    "id": "calc-0j0TV",
    "title": "Calculate the winning continuation",
    "fen": "8/1p4p1/p1b1R2p/P1N2kp1/1r6/5P2/6PP/6K1 w - - 1 32",
    "side": "w",
    "rating": 1668,
    "solutionUci": [
      "g2g4",
      "f5f4",
      "c5d3",
      "f4f3",
      "d3b4"
    ],
    "solutionSan": [
      "g4+",
      "Kf4",
      "Nd3+",
      "Kxf3",
      "Nxb4"
    ],
    "themes": [
      "crushing",
      "endgame",
      "fork",
      "long"
    ],
    "hint": "Calculate forcing moves first: checks, captures and threats.",
    "explanation": "The reference line is g4+ Kf4 Nd3+ Kxf3 Nxb4. Compare your move with the engine answer before you judge it.",
    "source": "Lichess puzzle 0j0TV (CC0)",
    "url": "https://lichess.org/70KCNzjS/black#62"
  },
  {
    "id": "calc-0zwNg",
    "title": "Calculate the winning continuation",
    "fen": "4nk2/p2pR1p1/1p1P3p/4Q1q1/5n2/5P1P/PB3P2/5K2 b - - 6 27",
    "side": "b",
    "rating": 1618,
    "solutionUci": [
      "g5g2",
      "f1e1",
      "f4d3",
      "e1e2",
      "d3e5"
    ],
    "solutionSan": [
      "Qg2+",
      "Ke1",
      "Nd3+",
      "Ke2",
      "Nxe5"
    ],
    "themes": [
      "crushing",
      "endgame",
      "fork",
      "long"
    ],
    "hint": "Calculate forcing moves first: checks, captures and threats.",
    "explanation": "The reference line is Qg2+ Ke1 Nd3+ Ke2 Nxe5. Compare your move with the engine answer before you judge it.",
    "source": "Lichess puzzle 0zwNg (CC0)",
    "url": "https://lichess.org/LWwDgJxt#53"
  }
];
