// Tactical puzzles generated from the Lichess puzzle database.
// Source: https://database.lichess.org/#puzzles (CC0 1.0 public domain dedication).
// Every FEN and solution line is validated with chess.js by scripts/verify-training.mjs.
// Puzzle ratings are Lichess puzzle ratings, not human Elo ratings.

export const PUZZLE_SOURCE = {
  name: 'Lichess puzzle database',
  url: 'https://database.lichess.org/#puzzles',
  licence: 'CC0 1.0',
  note: 'Puzzle ratings are Lichess puzzle ratings, not an Elo rating for the player.'
};

export const PUZZLES = [
  {
    "id": "lichess-0BqNv",
    "title": "Deflection",
    "motif": "deflection",
    "motifLabel": "Deflection",
    "difficulty": 1,
    "rating": 975,
    "fen": "4Rbk1/p7/5PK1/1ppr4/8/8/P1P5/8 w - - 0 45",
    "side": "w",
    "setupSan": "Rxd5",
    "setupUci": "d6d5",
    "solutionUci": [
      "f6f7",
      "g8h8",
      "e8f8"
    ],
    "solutionSan": [
      "f7+",
      "Kh8",
      "Rxf8#"
    ],
    "objective": "checkmate",
    "teaching": "Deflection draws a defender away from the square or piece it must protect.",
    "hint": "Find a way to pull a defender away from its duty. Your key piece is the pawn on f6.",
    "explanation": "Deflection draws a defender away from the square or piece it must protect. The reference winning line is f7+ Kh8 Rxf8#. It ends in checkmate.",
    "source": "Lichess puzzle 0BqNv (CC0)",
    "url": "https://lichess.org/xVSsNMZC/black#88",
    "themes": [
      "advancedPawn",
      "deflection",
      "endgame",
      "mate",
      "mateIn2",
      "short"
    ]
  },
  {
    "id": "lichess-0bW2A",
    "title": "Discovered attack",
    "motif": "discoveredAttack",
    "motifLabel": "Discovered attack",
    "difficulty": 1,
    "rating": 703,
    "fen": "r5k1/4pp1p/p5p1/Rrp1P3/8/4PK2/2P3PP/R7 w - - 5 29",
    "side": "w",
    "setupSan": "Rb5",
    "setupUci": "b8b5",
    "solutionUci": [
      "a5b5",
      "a6b5",
      "a1a8"
    ],
    "solutionSan": [
      "Rxb5",
      "axb5",
      "Rxa8+"
    ],
    "objective": "win material",
    "teaching": "A discovered attack moves one piece out of the way so the piece behind it attacks a target.",
    "hint": "Move a piece and unleash the line piece behind it. Your key piece is the rook on a5.",
    "explanation": "A discovered attack moves one piece out of the way so the piece behind it attacks a target. The reference winning line is Rxb5 axb5 Rxa8+.",
    "source": "Lichess puzzle 0bW2A (CC0)",
    "url": "https://lichess.org/ndJSRTXl/black#56",
    "themes": [
      "crushing",
      "discoveredAttack",
      "endgame",
      "rookEndgame",
      "short"
    ]
  },
  {
    "id": "lichess-0vFAg",
    "title": "Double attack on king and pawn",
    "motif": "doubleAttack",
    "motifLabel": "Double attack",
    "difficulty": 1,
    "rating": 960,
    "fen": "5r2/pp3pk1/3pp1p1/8/b3P3/5P2/PP3QP1/2qBK2R w K - 2 23",
    "side": "w",
    "setupSan": "Ba4",
    "setupUci": "d7a4",
    "solutionUci": [
      "f2d4",
      "e6e5",
      "d4a4"
    ],
    "solutionSan": [
      "Qd4+",
      "e5",
      "Qxa4"
    ],
    "objective": "win material",
    "teaching": "A double attack creates two threats at the same time. Your opponent cannot answer both.",
    "hint": "Find a move that creates two threats at once. Your key piece is the queen on f2.",
    "explanation": "A double attack creates two threats at the same time. Your opponent cannot answer both. The reference winning line is Qd4+ e5 Qxa4.",
    "source": "Lichess puzzle 0vFAg (CC0)",
    "url": "https://lichess.org/cHkrUAAj/black#44",
    "themes": [
      "advantage",
      "endgame",
      "fork",
      "short"
    ]
  },
  {
    "id": "lichess-04ntl",
    "title": "Knight fork on king and queen",
    "motif": "fork",
    "motifLabel": "Fork",
    "difficulty": 1,
    "rating": 825,
    "fen": "5q2/3Q3p/3p1k2/p3b1N1/1p2P3/3K4/6rP/8 w - - 10 39",
    "side": "w",
    "setupSan": "Kf6",
    "setupUci": "g7f6",
    "solutionUci": [
      "g5h7",
      "f6g6",
      "h7f8"
    ],
    "solutionSan": [
      "Nxh7+",
      "Kg6",
      "Nxf8+"
    ],
    "objective": "win material",
    "teaching": "A fork attacks two targets with one piece. The opponent can save only one of them.",
    "hint": "Look for a move that attacks two targets at once. Your key piece is the knight on g5.",
    "explanation": "A fork attacks two targets with one piece. The opponent can save only one of them. The reference winning line is Nxh7+ Kg6 Nxf8+.",
    "source": "Lichess puzzle 04ntl (CC0)",
    "url": "https://lichess.org/kkEYRX9X/black#76",
    "themes": [
      "crushing",
      "endgame",
      "fork",
      "short"
    ]
  },
  {
    "id": "lichess-0KHJe",
    "title": "Forced checkmate",
    "motif": "mate",
    "motifLabel": "Checkmate pattern",
    "difficulty": 1,
    "rating": 852,
    "fen": "5bk1/3R3p/4n1p1/5p2/6N1/7P/5KP1/2r5 w - - 0 43",
    "side": "w",
    "setupSan": "f5",
    "setupUci": "f6f5",
    "solutionUci": [
      "g4f6",
      "g8h8",
      "d7h7"
    ],
    "solutionSan": [
      "Nf6+",
      "Kh8",
      "Rxh7#"
    ],
    "objective": "checkmate",
    "teaching": "A mating pattern covers every escape square. Check every king move and every capture.",
    "hint": "Find a forcing check. Cover every escape square. Your key piece is the knight on g4.",
    "explanation": "A mating pattern covers every escape square. Check every king move and every capture. The reference winning line is Nf6+ Kh8 Rxh7#. It ends in checkmate.",
    "source": "Lichess puzzle 0KHJe (CC0)",
    "url": "https://lichess.org/LrDzsdut/black#84",
    "themes": [
      "arabianMate",
      "endgame",
      "mate",
      "mateIn2",
      "short"
    ]
  },
  {
    "id": "lichess-03vnS",
    "title": "Pin the defender",
    "motif": "pin",
    "motifLabel": "Pin",
    "difficulty": 1,
    "rating": 918,
    "fen": "r1b3k1/2p1r1p1/p1p1qp1P/8/3Pp3/2P1BPQ1/P1P3P1/R3K2R b KQ - 1 21",
    "side": "b",
    "setupSan": "Be3",
    "setupUci": "d2e3",
    "solutionUci": [
      "e4f3",
      "g3f3",
      "e6e3",
      "f3e3",
      "e7e3"
    ],
    "solutionSan": [
      "exf3",
      "Qxf3",
      "Qxe3+",
      "Qxe3",
      "Rxe3+"
    ],
    "objective": "win material",
    "teaching": "A pin freezes a piece because moving it would expose a more valuable piece behind it.",
    "hint": "Look for a line piece that can pin a defender to the king or queen. Your key piece is the pawn on e4.",
    "explanation": "A pin freezes a piece because moving it would expose a more valuable piece behind it. The reference winning line is exf3 Qxf3 Qxe3+ Qxe3 Rxe3+.",
    "source": "Lichess puzzle 03vnS (CC0)",
    "url": "https://lichess.org/xSKLmCKs#41",
    "themes": [
      "advantage",
      "discoveredAttack",
      "exposedKing",
      "long",
      "middlegame",
      "pin"
    ]
  },
  {
    "id": "lichess-0qE8z",
    "title": "Remove the defender",
    "motif": "removingTheDefender",
    "motifLabel": "Remove the defender",
    "difficulty": 1,
    "rating": 943,
    "fen": "r4rk1/1p1qbppp/p3pn2/4p1B1/3Q4/2N5/PPP2PPP/R3R1K1 w - - 0 14",
    "side": "w",
    "setupSan": "dxe5",
    "setupUci": "d6e5",
    "solutionUci": [
      "d4d7",
      "f6d7",
      "g5e7"
    ],
    "solutionSan": [
      "Qxd7",
      "Nxd7",
      "Bxe7"
    ],
    "objective": "win material",
    "teaching": "Remove the defender and the target becomes vulnerable. The defender can be captured, blocked or driven away.",
    "hint": "Find the piece that guards the target, then take it out. Your key piece is the queen on d4.",
    "explanation": "Remove the defender and the target becomes vulnerable. The defender can be captured, blocked or driven away. The reference winning line is Qxd7 Nxd7 Bxe7.",
    "source": "Lichess puzzle 0qE8z (CC0)",
    "url": "https://lichess.org/CGd5K7EO/black#26",
    "themes": [
      "capturingDefender",
      "crushing",
      "middlegame",
      "short"
    ]
  },
  {
    "id": "lichess-07a30",
    "title": "Sacrifice",
    "motif": "sacrifice",
    "motifLabel": "Sacrifice",
    "difficulty": 1,
    "rating": 913,
    "fen": "5rk1/p5b1/bq4pB/8/4Q2R/2P5/PP3PPP/3R2K1 b - - 16 27",
    "side": "b",
    "setupSan": "Rd1",
    "setupUci": "f1d1",
    "solutionUci": [
      "b6f2",
      "g1h1",
      "f2f1",
      "d1f1",
      "f8f1"
    ],
    "solutionSan": [
      "Qxf2+",
      "Kh1",
      "Qf1+",
      "Rxf1",
      "Rxf1#"
    ],
    "objective": "checkmate",
    "teaching": "A sacrifice gives material to force a stronger threat. Calculate the forcing line to the end.",
    "hint": "Give material to open lines or force the king into the open. Your key piece is the queen on b6.",
    "explanation": "A sacrifice gives material to force a stronger threat. Calculate the forcing line to the end. The reference winning line is Qxf2+ Kh1 Qf1+ Rxf1 Rxf1#. It ends in checkmate.",
    "source": "Lichess puzzle 07a30 (CC0)",
    "url": "https://lichess.org/ZKgTogdF#53",
    "themes": [
      "backRankMate",
      "long",
      "mate",
      "mateIn3",
      "middlegame",
      "sacrifice"
    ]
  },
  {
    "id": "lichess-01iaw",
    "title": "Skewer the line",
    "motif": "skewer",
    "motifLabel": "Skewer",
    "difficulty": 1,
    "rating": 908,
    "fen": "8/p2r3p/4k3/8/4P3/3p2P1/PP3K1P/3B4 w - - 4 33",
    "side": "w",
    "setupSan": "Ke6",
    "setupUci": "f7e6",
    "solutionUci": [
      "d1g4",
      "e6e5",
      "g4d7"
    ],
    "solutionSan": [
      "Bg4+",
      "Ke5",
      "Bxd7"
    ],
    "objective": "win material",
    "teaching": "A skewer attacks a valuable piece so it must move, then wins the piece behind it.",
    "hint": "Attack a valuable piece on a line. When it moves, the piece behind it is exposed. Your key piece is the bishop on d1.",
    "explanation": "A skewer attacks a valuable piece so it must move, then wins the piece behind it. The reference winning line is Bg4+ Ke5 Bxd7.",
    "source": "Lichess puzzle 01iaw (CC0)",
    "url": "https://lichess.org/fJz63hMQ/black#64",
    "themes": [
      "crushing",
      "endgame",
      "short",
      "skewer"
    ]
  },
  {
    "id": "lichess-0F9xB",
    "title": "Zwischenzug",
    "motif": "zwischenzug",
    "motifLabel": "Zwischenzug",
    "difficulty": 1,
    "rating": 976,
    "fen": "r1bqk2r/pp3ppp/2n2b2/1B1Q4/8/2N1P3/PP3PPP/R3K1NR b KQkq - 0 10",
    "side": "b",
    "setupSan": "Qxd5",
    "setupUci": "d4d5",
    "solutionUci": [
      "f6c3",
      "b2c3",
      "d8d5"
    ],
    "solutionSan": [
      "Bxc3+",
      "bxc3",
      "Qxd5"
    ],
    "objective": "win material",
    "teaching": "A zwischenzug is an in-between move. Instead of recapturing at once, you create a bigger threat first.",
    "hint": "Do not recapture immediately. Look for a stronger in-between move. Your key piece is the bishop on f6.",
    "explanation": "A zwischenzug is an in-between move. Instead of recapturing at once, you create a bigger threat first. The reference winning line is Bxc3+ bxc3 Qxd5.",
    "source": "Lichess puzzle 0F9xB (CC0)",
    "url": "https://lichess.org/gt24vnaa#19",
    "themes": [
      "crushing",
      "intermezzo",
      "opening",
      "short"
    ]
  },
  {
    "id": "lichess-0XPN8",
    "title": "Deflection",
    "motif": "deflection",
    "motifLabel": "Deflection",
    "difficulty": 2,
    "rating": 1138,
    "fen": "5rk1/1b4p1/7p/p4B2/5R2/PPp3rP/8/3R1K2 w - - 0 38",
    "side": "w",
    "setupSan": "Rxg3",
    "setupUci": "g2g3",
    "solutionUci": [
      "f5e6",
      "g8h7",
      "f4f8",
      "g3f3",
      "f8f3"
    ],
    "solutionSan": [
      "Be6+",
      "Kh7",
      "Rxf8",
      "Rf3+",
      "Rxf3"
    ],
    "objective": "win material",
    "teaching": "Deflection draws a defender away from the square or piece it must protect.",
    "hint": "Find a way to pull a defender away from its duty. Your key piece is the bishop on f5.",
    "explanation": "Deflection draws a defender away from the square or piece it must protect. The reference winning line is Be6+ Kh7 Rxf8 Rf3+ Rxf3.",
    "source": "Lichess puzzle 0XPN8 (CC0)",
    "url": "https://lichess.org/sIaz5cuq/black#74",
    "themes": [
      "crushing",
      "deflection",
      "discoveredAttack",
      "endgame",
      "long"
    ]
  },
  {
    "id": "lichess-11tua",
    "title": "Discovered attack",
    "motif": "discoveredAttack",
    "motifLabel": "Discovered attack",
    "difficulty": 2,
    "rating": 1231,
    "fen": "rn2kb1r/pppb1ppp/8/8/Q1B4q/2P5/P2P1PPP/R1B1K1NR w KQkq - 3 9",
    "side": "w",
    "setupSan": "Bd7",
    "setupUci": "c8d7",
    "solutionUci": [
      "c4f7",
      "e8f7",
      "a4h4"
    ],
    "solutionSan": [
      "Bxf7+",
      "Kxf7",
      "Qxh4"
    ],
    "objective": "win material",
    "teaching": "A discovered attack moves one piece out of the way so the piece behind it attacks a target.",
    "hint": "Move a piece and unleash the line piece behind it. Your key piece is the bishop on c4.",
    "explanation": "A discovered attack moves one piece out of the way so the piece behind it attacks a target. The reference winning line is Bxf7+ Kxf7 Qxh4.",
    "source": "Lichess puzzle 11tua (CC0)",
    "url": "https://lichess.org/rwl18oPF/black#16",
    "themes": [
      "attackingF2F7",
      "crushing",
      "discoveredAttack",
      "opening",
      "short"
    ]
  },
  {
    "id": "lichess-0DMYN",
    "title": "Double attack on king and pawn",
    "motif": "doubleAttack",
    "motifLabel": "Double attack",
    "difficulty": 2,
    "rating": 1236,
    "fen": "6rk/R5p1/2p3p1/7p/3P4/2Pq1Q1P/P4PP1/6K1 b - - 4 34",
    "side": "b",
    "setupSan": "Qf3",
    "setupUci": "f7f3",
    "solutionUci": [
      "d3b1",
      "g1h2",
      "b1b8",
      "f3g3",
      "b8a7"
    ],
    "solutionSan": [
      "Qb1+",
      "Kh2",
      "Qb8+",
      "Qg3",
      "Qxa7"
    ],
    "objective": "win material",
    "teaching": "A double attack creates two threats at the same time. Your opponent cannot answer both.",
    "hint": "Find a move that creates two threats at once. Your key piece is the queen on d3.",
    "explanation": "A double attack creates two threats at the same time. Your opponent cannot answer both. The reference winning line is Qb1+ Kh2 Qb8+ Qg3 Qxa7.",
    "source": "Lichess puzzle 0DMYN (CC0)",
    "url": "https://lichess.org/A89rdt7F#67",
    "themes": [
      "advantage",
      "endgame",
      "fork",
      "long"
    ]
  },
  {
    "id": "lichess-0omCy",
    "title": "Knight fork on king and pawn",
    "motif": "fork",
    "motifLabel": "Fork",
    "difficulty": 2,
    "rating": 1247,
    "fen": "3rr1k1/pbq2ppp/1p1b1n2/2p1n3/2N5/1P2PNP1/PBQ2PBP/3RR1K1 b - - 0 16",
    "side": "b",
    "setupSan": "Nxc4",
    "setupUci": "d2c4",
    "solutionUci": [
      "e5f3",
      "g2f3",
      "b7f3"
    ],
    "solutionSan": [
      "Nxf3+",
      "Bxf3",
      "Bxf3"
    ],
    "objective": "win material",
    "teaching": "A fork attacks two targets with one piece. The opponent can save only one of them.",
    "hint": "Look for a move that attacks two targets at once. Your key piece is the knight on e5.",
    "explanation": "A fork attacks two targets with one piece. The opponent can save only one of them. The reference winning line is Nxf3+ Bxf3 Bxf3.",
    "source": "Lichess puzzle 0omCy (CC0)",
    "url": "https://lichess.org/lNKiLR5Z#31",
    "themes": [
      "crushing",
      "fork",
      "middlegame",
      "short"
    ]
  },
  {
    "id": "lichess-0BM26",
    "title": "Forced checkmate",
    "motif": "mate",
    "motifLabel": "Checkmate pattern",
    "difficulty": 2,
    "rating": 1168,
    "fen": "r7/p4k1p/5q2/2Q1p3/3p4/8/PP3PKP/4RR2 b - - 0 24",
    "side": "b",
    "setupSan": "Kxg2",
    "setupUci": "g1g2",
    "solutionUci": [
      "a8g8",
      "g2h1",
      "f6f3"
    ],
    "solutionSan": [
      "Rg8+",
      "Kh1",
      "Qf3#"
    ],
    "objective": "checkmate",
    "teaching": "A mating pattern covers every escape square. Check every king move and every capture.",
    "hint": "Find a forcing check. Cover every escape square. Your key piece is the rook on a8.",
    "explanation": "A mating pattern covers every escape square. Check every king move and every capture. The reference winning line is Rg8+ Kh1 Qf3#. It ends in checkmate.",
    "source": "Lichess puzzle 0BM26 (CC0)",
    "url": "https://lichess.org/zWuuCbDh#47",
    "themes": [
      "endgame",
      "mate",
      "mateIn2",
      "short"
    ]
  },
  {
    "id": "lichess-0FGp1",
    "title": "Pin the defender",
    "motif": "pin",
    "motifLabel": "Pin",
    "difficulty": 2,
    "rating": 1192,
    "fen": "r3kb2/p3p3/2q2p2/1p1N1bp1/2BP4/4PP2/PP3KPp/R1Q5 w q - 0 21",
    "side": "w",
    "setupSan": "b5",
    "setupUci": "b7b5",
    "solutionUci": [
      "c4b5",
      "c6b5",
      "d5c7",
      "e8f7",
      "c7b5"
    ],
    "solutionSan": [
      "Bxb5",
      "Qxb5",
      "Nc7+",
      "Kf7",
      "Nxb5"
    ],
    "objective": "win material",
    "teaching": "A pin freezes a piece because moving it would expose a more valuable piece behind it.",
    "hint": "Look for a line piece that can pin a defender to the king or queen. Your key piece is the bishop on c4.",
    "explanation": "A pin freezes a piece because moving it would expose a more valuable piece behind it. The reference winning line is Bxb5 Qxb5 Nc7+ Kf7 Nxb5.",
    "source": "Lichess puzzle 0FGp1 (CC0)",
    "url": "https://lichess.org/giu7DaGA/black#40",
    "themes": [
      "attraction",
      "crushing",
      "fork",
      "long",
      "middlegame",
      "pin",
      "sacrifice"
    ]
  },
  {
    "id": "lichess-00Bp0",
    "title": "Remove the defender",
    "motif": "removingTheDefender",
    "motifLabel": "Remove the defender",
    "difficulty": 2,
    "rating": 1237,
    "fen": "1r2kr2/pp3p1p/2b1p3/4N3/2P1n3/1N1B4/P3KP1P/6R1 w - - 5 22",
    "side": "w",
    "setupSan": "Ne4",
    "setupUci": "f6e4",
    "solutionUci": [
      "e5c6",
      "b7c6",
      "d3e4"
    ],
    "solutionSan": [
      "Nxc6",
      "bxc6",
      "Bxe4"
    ],
    "objective": "win material",
    "teaching": "Remove the defender and the target becomes vulnerable. The defender can be captured, blocked or driven away.",
    "hint": "Find the piece that guards the target, then take it out. Your key piece is the knight on e5.",
    "explanation": "Remove the defender and the target becomes vulnerable. The defender can be captured, blocked or driven away. The reference winning line is Nxc6 bxc6 Bxe4.",
    "source": "Lichess puzzle 00Bp0 (CC0)",
    "url": "https://lichess.org/GN8F9TsL/black#42",
    "themes": [
      "advantage",
      "capturingDefender",
      "middlegame",
      "short"
    ]
  },
  {
    "id": "lichess-0TCAd",
    "title": "Sacrifice",
    "motif": "sacrifice",
    "motifLabel": "Sacrifice",
    "difficulty": 2,
    "rating": 1206,
    "fen": "2r1r1k1/3Q1p1p/p2p2p1/3P2B1/1p3P2/8/PNq3PP/K3R2R b - - 0 25",
    "side": "b",
    "setupSan": "Nxb2",
    "setupUci": "d3b2",
    "solutionUci": [
      "e8e1",
      "h1e1",
      "c2c1",
      "e1c1",
      "c8c1"
    ],
    "solutionSan": [
      "Rxe1+",
      "Rxe1",
      "Qc1+",
      "Rxc1",
      "Rxc1#"
    ],
    "objective": "checkmate",
    "teaching": "A sacrifice gives material to force a stronger threat. Calculate the forcing line to the end.",
    "hint": "Give material to open lines or force the king into the open. Your key piece is the rook on e8.",
    "explanation": "A sacrifice gives material to force a stronger threat. Calculate the forcing line to the end. The reference winning line is Rxe1+ Rxe1 Qc1+ Rxc1 Rxc1#. It ends in checkmate.",
    "source": "Lichess puzzle 0TCAd (CC0)",
    "url": "https://lichess.org/ZUkAawha#49",
    "themes": [
      "backRankMate",
      "long",
      "mate",
      "mateIn3",
      "middlegame",
      "sacrifice"
    ]
  },
  {
    "id": "lichess-0e597",
    "title": "Skewer the line",
    "motif": "skewer",
    "motifLabel": "Skewer",
    "difficulty": 2,
    "rating": 1230,
    "fen": "2r2k2/7R/p7/5p2/8/KPBb4/P4PPP/1r6 w - - 3 37",
    "side": "w",
    "setupSan": "Rc8",
    "setupUci": "d8c8",
    "solutionUci": [
      "h7h8",
      "f8f7",
      "h8c8"
    ],
    "solutionSan": [
      "Rh8+",
      "Kf7",
      "Rxc8"
    ],
    "objective": "win material",
    "teaching": "A skewer attacks a valuable piece so it must move, then wins the piece behind it.",
    "hint": "Attack a valuable piece on a line. When it moves, the piece behind it is exposed. Your key piece is the rook on h7.",
    "explanation": "A skewer attacks a valuable piece so it must move, then wins the piece behind it. The reference winning line is Rh8+ Kf7 Rxc8.",
    "source": "Lichess puzzle 0e597 (CC0)",
    "url": "https://lichess.org/sVR2FWeE/black#72",
    "themes": [
      "advantage",
      "endgame",
      "short",
      "skewer"
    ]
  },
  {
    "id": "lichess-04H0e",
    "title": "Zwischenzug",
    "motif": "zwischenzug",
    "motifLabel": "Zwischenzug",
    "difficulty": 2,
    "rating": 1007,
    "fen": "4r1k1/pp2qppp/2p5/3N3P/3b2n1/1P2P3/1P1K2P1/R3R3 w - - 0 24",
    "side": "w",
    "setupSan": "Bxd4",
    "setupUci": "c5d4",
    "solutionUci": [
      "d5e7",
      "e8e7",
      "e3d4"
    ],
    "solutionSan": [
      "Nxe7+",
      "Rxe7",
      "exd4"
    ],
    "objective": "win material",
    "teaching": "A zwischenzug is an in-between move. Instead of recapturing at once, you create a bigger threat first.",
    "hint": "Do not recapture immediately. Look for a stronger in-between move. Your key piece is the knight on d5.",
    "explanation": "A zwischenzug is an in-between move. Instead of recapturing at once, you create a bigger threat first. The reference winning line is Nxe7+ Rxe7 exd4.",
    "source": "Lichess puzzle 04H0e (CC0)",
    "url": "https://lichess.org/KElX8Mzr/black#46",
    "themes": [
      "advantage",
      "intermezzo",
      "kingsideAttack",
      "middlegame",
      "short"
    ]
  },
  {
    "id": "lichess-0U4gN",
    "title": "Deflection",
    "motif": "deflection",
    "motifLabel": "Deflection",
    "difficulty": 3,
    "rating": 1425,
    "fen": "3rr1k1/3bRp2/p2p1pp1/1p1P4/8/3B3P/P1P2KP1/4R3 w - - 6 26",
    "side": "w",
    "setupSan": "Rfe8",
    "setupUci": "f8e8",
    "solutionUci": [
      "e7d7",
      "d8d7",
      "e1e8"
    ],
    "solutionSan": [
      "Rxd7",
      "Rxd7",
      "Rxe8+"
    ],
    "objective": "win material",
    "teaching": "Deflection draws a defender away from the square or piece it must protect.",
    "hint": "Find a way to pull a defender away from its duty. Your key piece is the rook on e7.",
    "explanation": "Deflection draws a defender away from the square or piece it must protect. The reference winning line is Rxd7 Rxd7 Rxe8+.",
    "source": "Lichess puzzle 0U4gN (CC0)",
    "url": "https://lichess.org/1TZCGpZ8/black#50",
    "themes": [
      "capturingDefender",
      "crushing",
      "deflection",
      "discoveredAttack",
      "endgame",
      "short"
    ]
  },
  {
    "id": "lichess-0JS8y",
    "title": "Discovered attack",
    "motif": "discoveredAttack",
    "motifLabel": "Discovered attack",
    "difficulty": 3,
    "rating": 1317,
    "fen": "r6k/5P2/2qb2Q1/2p5/p2p4/7P/PPP1R1P1/6K1 b - - 0 31",
    "side": "b",
    "setupSan": "f7",
    "setupUci": "f6f7",
    "solutionUci": [
      "d6h2",
      "g1h2",
      "c6g6"
    ],
    "solutionSan": [
      "Bh2+",
      "Kxh2",
      "Qxg6"
    ],
    "objective": "win material",
    "teaching": "A discovered attack moves one piece out of the way so the piece behind it attacks a target.",
    "hint": "Move a piece and unleash the line piece behind it. Your key piece is the bishop on d6.",
    "explanation": "A discovered attack moves one piece out of the way so the piece behind it attacks a target. The reference winning line is Bh2+ Kxh2 Qxg6.",
    "source": "Lichess puzzle 0JS8y (CC0)",
    "url": "https://lichess.org/MLxJqJCB#61",
    "themes": [
      "crushing",
      "discoveredAttack",
      "endgame",
      "short"
    ]
  },
  {
    "id": "lichess-05jmH",
    "title": "Double attack on pawn",
    "motif": "doubleAttack",
    "motifLabel": "Double attack",
    "difficulty": 3,
    "rating": 1458,
    "fen": "3r4/ppp1kp1p/4np2/7R/8/2N5/PPPrRPPP/5K2 b - - 9 21",
    "side": "b",
    "setupSan": "Kf1",
    "setupUci": "g1f1",
    "solutionUci": [
      "d2e2",
      "f1e2",
      "e6f4",
      "e2e3",
      "f4h5"
    ],
    "solutionSan": [
      "Rxe2",
      "Kxe2",
      "Nf4+",
      "Ke3",
      "Nxh5"
    ],
    "objective": "win material",
    "teaching": "A double attack creates two threats at the same time. Your opponent cannot answer both.",
    "hint": "Find a move that creates two threats at once. Your key piece is the rook on d2.",
    "explanation": "A double attack creates two threats at the same time. Your opponent cannot answer both. The reference winning line is Rxe2 Kxe2 Nf4+ Ke3 Nxh5.",
    "source": "Lichess puzzle 05jmH (CC0)",
    "url": "https://lichess.org/vwVRdH56#41",
    "themes": [
      "attraction",
      "crushing",
      "endgame",
      "fork",
      "long"
    ]
  },
  {
    "id": "lichess-0O5dX",
    "title": "Queen fork on king and pawn",
    "motif": "fork",
    "motifLabel": "Fork",
    "difficulty": 3,
    "rating": 1439,
    "fen": "rn1qk2r/1b3ppp/p4n2/3P4/1bp5/2N2N2/3B1PPP/R2QKB1R w KQkq - 0 13",
    "side": "w",
    "setupSan": "bxc4",
    "setupUci": "b5c4",
    "solutionUci": [
      "d1a4",
      "d8d7",
      "a4b4"
    ],
    "solutionSan": [
      "Qa4+",
      "Qd7",
      "Qxb4"
    ],
    "objective": "win material",
    "teaching": "A fork attacks two targets with one piece. The opponent can save only one of them.",
    "hint": "Look for a move that attacks two targets at once. Your key piece is the queen on d1.",
    "explanation": "A fork attacks two targets with one piece. The opponent can save only one of them. The reference winning line is Qa4+ Qd7 Qxb4.",
    "source": "Lichess puzzle 0O5dX (CC0)",
    "url": "https://lichess.org/VlZJeZFR/black#24",
    "themes": [
      "advantage",
      "fork",
      "opening",
      "short"
    ]
  },
  {
    "id": "lichess-0CWTj",
    "title": "Forced checkmate",
    "motif": "mate",
    "motifLabel": "Checkmate pattern",
    "difficulty": 3,
    "rating": 1369,
    "fen": "3Rr2k/6pp/p1q3r1/5p2/1Q2bR2/P3P3/6PP/6K1 w - - 2 35",
    "side": "w",
    "setupSan": "Re8",
    "setupUci": "e5e8",
    "solutionUci": [
      "b4f8",
      "e8f8",
      "d8f8"
    ],
    "solutionSan": [
      "Qf8+",
      "Rxf8",
      "Rxf8#"
    ],
    "objective": "checkmate",
    "teaching": "A mating pattern covers every escape square. Check every king move and every capture.",
    "hint": "Find a forcing check. Cover every escape square. Your key piece is the queen on b4.",
    "explanation": "A mating pattern covers every escape square. Check every king move and every capture. The reference winning line is Qf8+ Rxf8 Rxf8#. It ends in checkmate.",
    "source": "Lichess puzzle 0CWTj (CC0)",
    "url": "https://lichess.org/zudWeX8Q/black#68",
    "themes": [
      "backRankMate",
      "mate",
      "mateIn2",
      "middlegame",
      "sacrifice",
      "short",
      "xRayAttack"
    ]
  },
  {
    "id": "lichess-0aOPI",
    "title": "Pin the defender",
    "motif": "pin",
    "motifLabel": "Pin",
    "difficulty": 3,
    "rating": 1394,
    "fen": "4k3/4P2p/6p1/6P1/1K2R2P/2pr4/8/8 b - - 1 50",
    "side": "b",
    "setupSan": "Kb4",
    "setupUci": "b5b4",
    "solutionUci": [
      "c3c2",
      "e4c4",
      "d3d4",
      "c4d4",
      "c2c1q"
    ],
    "solutionSan": [
      "c2",
      "Rc4",
      "Rd4",
      "Rxd4",
      "c1=Q"
    ],
    "objective": "win material",
    "teaching": "A pin freezes a piece because moving it would expose a more valuable piece behind it.",
    "hint": "Look for a line piece that can pin a defender to the king or queen. Your key piece is the pawn on c3.",
    "explanation": "A pin freezes a piece because moving it would expose a more valuable piece behind it. The reference winning line is c2 Rc4 Rd4 Rxd4 c1=Q.",
    "source": "Lichess puzzle 0aOPI (CC0)",
    "url": "https://lichess.org/L6L2fbEk#99",
    "themes": [
      "advancedPawn",
      "crushing",
      "deflection",
      "endgame",
      "long",
      "pin",
      "promotion",
      "rookEndgame"
    ]
  },
  {
    "id": "lichess-0aDyQ",
    "title": "Remove the defender",
    "motif": "removingTheDefender",
    "motifLabel": "Remove the defender",
    "difficulty": 3,
    "rating": 1361,
    "fen": "6k1/p2bb1pp/4pn2/1B1pB3/N3p3/1P2P2P/P4PP1/6K1 w - - 2 26",
    "side": "w",
    "setupSan": "Bd7",
    "setupUci": "c8d7",
    "solutionUci": [
      "e5f6",
      "e7f6",
      "b5d7"
    ],
    "solutionSan": [
      "Bxf6",
      "Bxf6",
      "Bxd7"
    ],
    "objective": "win material",
    "teaching": "Remove the defender and the target becomes vulnerable. The defender can be captured, blocked or driven away.",
    "hint": "Find the piece that guards the target, then take it out. Your key piece is the bishop on e5.",
    "explanation": "Remove the defender and the target becomes vulnerable. The defender can be captured, blocked or driven away. The reference winning line is Bxf6 Bxf6 Bxd7.",
    "source": "Lichess puzzle 0aDyQ (CC0)",
    "url": "https://lichess.org/zJILFZWq/black#50",
    "themes": [
      "advantage",
      "capturingDefender",
      "endgame",
      "short"
    ]
  },
  {
    "id": "lichess-13A8M",
    "title": "Sacrifice",
    "motif": "sacrifice",
    "motifLabel": "Sacrifice",
    "difficulty": 3,
    "rating": 1350,
    "fen": "r7/5p2/R1b1pp1p/2k5/8/3B1P2/2P2K1P/8 w - - 1 34",
    "side": "w",
    "setupSan": "Ra8",
    "setupUci": "h8a8",
    "solutionUci": [
      "a6c6",
      "c5c6",
      "d3e4"
    ],
    "solutionSan": [
      "Rxc6+",
      "Kxc6",
      "Be4+"
    ],
    "objective": "win material",
    "teaching": "A sacrifice gives material to force a stronger threat. Calculate the forcing line to the end.",
    "hint": "Give material to open lines or force the king into the open. Your key piece is the rook on a6.",
    "explanation": "A sacrifice gives material to force a stronger threat. Rxc6+ removes the bishop. After Kxc6, Be4+ checks the king on c6 and skewers the rook on a8 along the diagonal, so White wins the rook next. The reference line is Rxc6+ Kxc6 Be4+.",
    "source": "Lichess puzzle 13A8M (CC0)",
    "url": "https://lichess.org/rXSUxIZl/black#66",
    "themes": [
      "advantage",
      "attraction",
      "endgame",
      "master",
      "sacrifice",
      "short"
    ]
  },
  {
    "id": "lichess-0yDk9",
    "title": "Skewer the line",
    "motif": "skewer",
    "motifLabel": "Skewer",
    "difficulty": 3,
    "rating": 1331,
    "fen": "8/pp6/2b3kp/6p1/1P6/2P1R2P/7r/2R3K1 b - - 6 42",
    "side": "b",
    "setupSan": "Kg1",
    "setupUci": "f1g1",
    "solutionUci": [
      "h2h1",
      "g1f2",
      "h1c1"
    ],
    "solutionSan": [
      "Rh1+",
      "Kf2",
      "Rxc1"
    ],
    "objective": "win material",
    "teaching": "A skewer attacks a valuable piece so it must move, then wins the piece behind it.",
    "hint": "Attack a valuable piece on a line. When it moves, the piece behind it is exposed. Your key piece is the rook on h2.",
    "explanation": "A skewer attacks a valuable piece so it must move, then wins the piece behind it. The reference winning line is Rh1+ Kf2 Rxc1.",
    "source": "Lichess puzzle 0yDk9 (CC0)",
    "url": "https://lichess.org/9mS6rTiA#83",
    "themes": [
      "crushing",
      "endgame",
      "short",
      "skewer"
    ]
  },
  {
    "id": "lichess-0iEbM",
    "title": "Zwischenzug",
    "motif": "zwischenzug",
    "motifLabel": "Zwischenzug",
    "difficulty": 3,
    "rating": 1316,
    "fen": "r3k2r/1p2qp2/p2p1npp/3Np3/4PPb1/5Q2/PPP3BP/2KR3R w kq - 0 16",
    "side": "w",
    "setupSan": "Bxg4",
    "setupUci": "c8g4",
    "solutionUci": [
      "d5f6",
      "e7f6",
      "f3g4",
      "f6f4",
      "g4f4"
    ],
    "solutionSan": [
      "Nxf6+",
      "Qxf6",
      "Qxg4",
      "Qxf4+",
      "Qxf4"
    ],
    "objective": "win material",
    "teaching": "A zwischenzug is an in-between move. Instead of recapturing at once, you create a bigger threat first.",
    "hint": "Do not recapture immediately. Look for a stronger in-between move. Your key piece is the knight on d5.",
    "explanation": "A zwischenzug is an in-between move. Instead of recapturing at once, you create a bigger threat first. The reference winning line is Nxf6+ Qxf6 Qxg4 Qxf4+ Qxf4.",
    "source": "Lichess puzzle 0iEbM (CC0)",
    "url": "https://lichess.org/l80Cd16P/black#30",
    "themes": [
      "advantage",
      "intermezzo",
      "long",
      "middlegame"
    ]
  },
  {
    "id": "lichess-0cwT2",
    "title": "Deflection",
    "motif": "deflection",
    "motifLabel": "Deflection",
    "difficulty": 4,
    "rating": 1694,
    "fen": "rnbqkb1r/pp2pppp/2p5/4P3/2B5/2n5/PPP2PPP/R1BQK1NR w KQkq - 0 7",
    "side": "w",
    "setupSan": "Nxc3",
    "setupUci": "d5c3",
    "solutionUci": [
      "c4f7",
      "e8f7",
      "d1d8"
    ],
    "solutionSan": [
      "Bxf7+",
      "Kxf7",
      "Qxd8"
    ],
    "objective": "win material",
    "teaching": "Deflection draws a defender away from the square or piece it must protect.",
    "hint": "Find a way to pull a defender away from its duty. Your key piece is the bishop on c4.",
    "explanation": "Deflection draws a defender away from the square or piece it must protect. The reference winning line is Bxf7+ Kxf7 Qxd8.",
    "source": "Lichess puzzle 0cwT2 (CC0)",
    "url": "https://lichess.org/p1ikjc3M/black#12",
    "themes": [
      "attackingF2F7",
      "crushing",
      "deflection",
      "opening",
      "short"
    ]
  },
  {
    "id": "lichess-0DIB4",
    "title": "Discovered attack",
    "motif": "discoveredAttack",
    "motifLabel": "Discovered attack",
    "difficulty": 4,
    "rating": 1526,
    "fen": "rnb1r1k1/pp2Pp1p/6p1/q3b1B1/2P5/2N5/PPQ2PPP/R3KB1R b KQ - 2 12",
    "side": "b",
    "setupSan": "Qc2",
    "setupUci": "d1c2",
    "solutionUci": [
      "e5c3",
      "c2c3",
      "a5g5"
    ],
    "solutionSan": [
      "Bxc3+",
      "Qxc3",
      "Qxg5"
    ],
    "objective": "win material",
    "teaching": "A discovered attack moves one piece out of the way so the piece behind it attacks a target.",
    "hint": "Move a piece and unleash the line piece behind it. Your key piece is the bishop on e5.",
    "explanation": "A discovered attack moves one piece out of the way so the piece behind it attacks a target. The reference winning line is Bxc3+ Qxc3 Qxg5.",
    "source": "Lichess puzzle 0DIB4 (CC0)",
    "url": "https://lichess.org/WOWEdUv5#23",
    "themes": [
      "crushing",
      "discoveredAttack",
      "opening",
      "short"
    ]
  },
  {
    "id": "lichess-0ZsPp",
    "title": "Double attack on king and rook",
    "motif": "doubleAttack",
    "motifLabel": "Double attack",
    "difficulty": 4,
    "rating": 1532,
    "fen": "8/R7/3k4/3p3p/2p5/7r/1K1R4/8 b - - 1 52",
    "side": "b",
    "setupSan": "Rd2",
    "setupUci": "c2d2",
    "solutionUci": [
      "c4c3",
      "b2c2",
      "c3d2"
    ],
    "solutionSan": [
      "c3+",
      "Kc2",
      "cxd2"
    ],
    "objective": "win material",
    "teaching": "A double attack creates two threats at the same time. Your opponent cannot answer both.",
    "hint": "Find a move that creates two threats at once. Your key piece is the pawn on c4.",
    "explanation": "A double attack creates two threats at the same time. Your opponent cannot answer both. The reference winning line is c3+ Kc2 cxd2.",
    "source": "Lichess puzzle 0ZsPp (CC0)",
    "url": "https://lichess.org/EnRUg8Hp#103",
    "themes": [
      "advancedPawn",
      "crushing",
      "endgame",
      "fork",
      "rookEndgame",
      "short"
    ]
  },
  {
    "id": "lichess-0JIyx",
    "title": "Knight fork on king and rook",
    "motif": "fork",
    "motifLabel": "Fork",
    "difficulty": 4,
    "rating": 1795,
    "fen": "1k3r2/1p6/3P4/2N3p1/1q6/3P2p1/p5Qb/2RK4 w - - 0 36",
    "side": "w",
    "setupSan": "a2",
    "setupUci": "a3a2",
    "solutionUci": [
      "c5d7",
      "b8a7",
      "g2a2",
      "b4a5",
      "a2a5"
    ],
    "solutionSan": [
      "Nd7+",
      "Ka7",
      "Qxa2+",
      "Qa5",
      "Qxa5#"
    ],
    "objective": "checkmate",
    "teaching": "A fork attacks two targets with one piece. The opponent can save only one of them.",
    "hint": "Look for a move that attacks two targets at once. Your key piece is the knight on c5.",
    "explanation": "A fork attacks two targets with one piece. The opponent can save only one of them. The reference winning line is Nd7+ Ka7 Qxa2+ Qa5 Qxa5#. It ends in checkmate.",
    "source": "Lichess puzzle 0JIyx (CC0)",
    "url": "https://lichess.org/HdCB4DfE/black#70",
    "themes": [
      "anastasiaMate",
      "endgame",
      "fork",
      "long",
      "mate",
      "mateIn3"
    ]
  },
  {
    "id": "lichess-0iVkb",
    "title": "Forced checkmate",
    "motif": "mate",
    "motifLabel": "Checkmate pattern",
    "difficulty": 4,
    "rating": 1586,
    "fen": "r3k2r/5ppp/b1Pppq2/p7/2P1P3/1QNn4/PP1BNnBP/R5KR b kq - 4 17",
    "side": "b",
    "setupSan": "Kg1",
    "setupUci": "f1g1",
    "solutionUci": [
      "f2h3",
      "g2h3",
      "f6f2"
    ],
    "solutionSan": [
      "Nh3+",
      "Bxh3",
      "Qf2#"
    ],
    "objective": "checkmate",
    "teaching": "A mating pattern covers every escape square. Check every king move and every capture.",
    "hint": "Find a forcing check. Cover every escape square. Your key piece is the knight on f2.",
    "explanation": "A mating pattern covers every escape square. Check every king move and every capture. The reference winning line is Nh3+ Bxh3 Qf2#. It ends in checkmate.",
    "source": "Lichess puzzle 0iVkb (CC0)",
    "url": "https://lichess.org/WGuwKdbN#33",
    "themes": [
      "clearance",
      "kingsideAttack",
      "mate",
      "mateIn2",
      "middlegame",
      "sacrifice",
      "short"
    ]
  },
  {
    "id": "lichess-0YxH5",
    "title": "Pin the defender",
    "motif": "pin",
    "motifLabel": "Pin",
    "difficulty": 4,
    "rating": 1571,
    "fen": "5rk1/1pp2ppp/2n4q/p2rp3/P7/2PP1RP1/1P2Q1BP/5R1K w - - 0 19",
    "side": "w",
    "setupSan": "Rxd5",
    "setupUci": "d8d5",
    "solutionUci": [
      "f3f7",
      "f8f7",
      "g2d5"
    ],
    "solutionSan": [
      "Rxf7",
      "Rxf7",
      "Bxd5"
    ],
    "objective": "win material",
    "teaching": "A pin freezes a piece because moving it would expose a more valuable piece behind it.",
    "hint": "Look for a line piece that can pin a defender to the king or queen. Your key piece is the rook on f3.",
    "explanation": "A pin freezes a piece because moving it would expose a more valuable piece behind it. The reference winning line is Rxf7 Rxf7 Bxd5.",
    "source": "Lichess puzzle 0YxH5 (CC0)",
    "url": "https://lichess.org/nQz4MSBG/black#36",
    "themes": [
      "crushing",
      "discoveredAttack",
      "middlegame",
      "pin",
      "short"
    ]
  },
  {
    "id": "lichess-0tkA3",
    "title": "Remove the defender",
    "motif": "removingTheDefender",
    "motifLabel": "Remove the defender",
    "difficulty": 4,
    "rating": 1545,
    "fen": "3r1rk1/1p3pp1/p1n1b1qp/3p4/8/2PQ1N1P/PPB2PP1/R3R1K1 w - - 5 19",
    "side": "w",
    "setupSan": "Qg6",
    "setupUci": "f6g6",
    "solutionUci": [
      "d3g6",
      "f7g6",
      "e1e6"
    ],
    "solutionSan": [
      "Qxg6",
      "fxg6",
      "Rxe6"
    ],
    "objective": "win material",
    "teaching": "Remove the defender and the target becomes vulnerable. The defender can be captured, blocked or driven away.",
    "hint": "Find the piece that guards the target, then take it out. Your key piece is the queen on d3.",
    "explanation": "Remove the defender and the target becomes vulnerable. The defender can be captured, blocked or driven away. The reference winning line is Qxg6 fxg6 Rxe6.",
    "source": "Lichess puzzle 0tkA3 (CC0)",
    "url": "https://lichess.org/u09FNqAX/black#36",
    "themes": [
      "capturingDefender",
      "crushing",
      "middlegame",
      "short"
    ]
  },
  {
    "id": "lichess-0Tnt5",
    "title": "Sacrifice",
    "motif": "sacrifice",
    "motifLabel": "Sacrifice",
    "difficulty": 4,
    "rating": 1549,
    "fen": "r3Q3/1b4rk/p3p2p/1p1pP3/2pPq1P1/6K1/5PP1/7R w - - 5 35",
    "side": "w",
    "setupSan": "Bb7",
    "setupUci": "c8b7",
    "solutionUci": [
      "h1h6",
      "h7h6",
      "e8h5"
    ],
    "solutionSan": [
      "Rxh6+",
      "Kxh6",
      "Qh5#"
    ],
    "objective": "checkmate",
    "teaching": "A sacrifice gives material to force a stronger threat. Calculate the forcing line to the end.",
    "hint": "Give material to open lines or force the king into the open. Your key piece is the rook on h1.",
    "explanation": "A sacrifice gives material to force a stronger threat. Calculate the forcing line to the end. The reference winning line is Rxh6+ Kxh6 Qh5#. It ends in checkmate.",
    "source": "Lichess puzzle 0Tnt5 (CC0)",
    "url": "https://lichess.org/wM8xRibl/black#68",
    "themes": [
      "attraction",
      "endgame",
      "mate",
      "mateIn2",
      "sacrifice",
      "short"
    ]
  },
  {
    "id": "lichess-02dUE",
    "title": "Skewer the line",
    "motif": "skewer",
    "motifLabel": "Skewer",
    "difficulty": 4,
    "rating": 1570,
    "fen": "2k1r2r/ppq2p2/2pb4/2p2P1p/4P2P/1PQ2RP1/P1P2P2/R1B3K1 b - - 0 23",
    "side": "b",
    "setupSan": "Rxf3",
    "setupUci": "e3f3",
    "solutionUci": [
      "d6e5",
      "c3e1",
      "e5a1"
    ],
    "solutionSan": [
      "Be5",
      "Qe1",
      "Bxa1"
    ],
    "objective": "win material",
    "teaching": "A skewer attacks a valuable piece so it must move, then wins the piece behind it.",
    "hint": "Attack a valuable piece on a line. When it moves, the piece behind it is exposed. Your key piece is the bishop on d6.",
    "explanation": "A skewer attacks a valuable piece so it must move, then wins the piece behind it. The reference winning line is Be5 Qe1 Bxa1.",
    "source": "Lichess puzzle 02dUE (CC0)",
    "url": "https://lichess.org/5ClxWaaz#45",
    "themes": [
      "advantage",
      "middlegame",
      "short",
      "skewer"
    ]
  },
  {
    "id": "lichess-0kz34",
    "title": "Zwischenzug",
    "motif": "zwischenzug",
    "motifLabel": "Zwischenzug",
    "difficulty": 4,
    "rating": 1606,
    "fen": "r1b1kb1r/ppp2ppp/5n2/3qn1B1/4N3/8/PP3PPP/R2QKBNR w KQkq - 0 9",
    "side": "w",
    "setupSan": "Qxd5",
    "setupUci": "d8d5",
    "solutionUci": [
      "e4f6",
      "g7f6",
      "d1d5"
    ],
    "solutionSan": [
      "Nxf6+",
      "gxf6",
      "Qxd5"
    ],
    "objective": "win material",
    "teaching": "A zwischenzug is an in-between move. Instead of recapturing at once, you create a bigger threat first.",
    "hint": "Do not recapture immediately. Look for a stronger in-between move. Your key piece is the knight on e4.",
    "explanation": "A zwischenzug is an in-between move. Instead of recapturing at once, you create a bigger threat first. The reference winning line is Nxf6+ gxf6 Qxd5.",
    "source": "Lichess puzzle 0kz34 (CC0)",
    "url": "https://lichess.org/uo8FrROn/black#16",
    "themes": [
      "crushing",
      "intermezzo",
      "opening",
      "short"
    ]
  },
  {
    "id": "lichess-0nkWE",
    "title": "Deflection",
    "motif": "deflection",
    "motifLabel": "Deflection",
    "difficulty": 5,
    "rating": 1929,
    "fen": "5r2/2k3p1/prpp1b2/Q4P2/2B5/2q2PPp/P3R2P/R5K1 w - - 0 31",
    "side": "w",
    "setupSan": "Qxc3",
    "setupUci": "d2c3",
    "solutionUci": [
      "e2e7",
      "f6e7",
      "a5c3"
    ],
    "solutionSan": [
      "Re7+",
      "Bxe7",
      "Qxc3"
    ],
    "objective": "win material",
    "teaching": "Deflection draws a defender away from the square or piece it must protect.",
    "hint": "Find a way to pull a defender away from its duty. Your key piece is the rook on e2.",
    "explanation": "Deflection draws a defender away from the square or piece it must protect. The reference winning line is Re7+ Bxe7 Qxc3.",
    "source": "Lichess puzzle 0nkWE (CC0)",
    "url": "https://lichess.org/SlZeMGYW/black#60",
    "themes": [
      "crushing",
      "deflection",
      "middlegame",
      "short"
    ]
  },
  {
    "id": "lichess-0s5cj",
    "title": "Discovered attack",
    "motif": "discoveredAttack",
    "motifLabel": "Discovered attack",
    "difficulty": 5,
    "rating": 1854,
    "fen": "rnb1kb1r/ppp2ppp/5n2/3pN3/5P2/3P4/PqPBQ1PP/RN2KB1R w KQkq - 0 9",
    "side": "w",
    "setupSan": "Qxb2",
    "setupUci": "b4b2",
    "solutionUci": [
      "e5c4",
      "e8d8",
      "c4b2"
    ],
    "solutionSan": [
      "Nc4+",
      "Kd8",
      "Nxb2"
    ],
    "objective": "win material",
    "teaching": "A discovered attack moves one piece out of the way so the piece behind it attacks a target.",
    "hint": "Move a piece and unleash the line piece behind it. Your key piece is the knight on e5.",
    "explanation": "A discovered attack moves one piece out of the way so the piece behind it attacks a target. The reference winning line is Nc4+ Kd8 Nxb2.",
    "source": "Lichess puzzle 0s5cj (CC0)",
    "url": "https://lichess.org/9F9Hv8Xx/black#16",
    "themes": [
      "crushing",
      "discoveredAttack",
      "opening",
      "short"
    ]
  },
  {
    "id": "lichess-0jpyZ",
    "title": "Double attack on bishop and knight",
    "motif": "doubleAttack",
    "motifLabel": "Double attack",
    "difficulty": 5,
    "rating": 2088,
    "fen": "rn2kb1r/ppp2ppp/8/7b/1qB1n3/4PNBP/PPPN1PP1/R2Q1RK1 b kq - 6 11",
    "side": "b",
    "setupSan": "O-O",
    "setupUci": "e1g1",
    "solutionUci": [
      "e4d2",
      "d1d2",
      "b4c4"
    ],
    "solutionSan": [
      "Nxd2",
      "Qxd2",
      "Qxc4"
    ],
    "objective": "win material",
    "teaching": "A double attack creates two threats at the same time. Your opponent cannot answer both.",
    "hint": "Find a move that creates two threats at once. Your key piece is the knight on e4.",
    "explanation": "A double attack creates two threats at the same time. Your opponent cannot answer both. The reference winning line is Nxd2 Qxd2 Qxc4.",
    "source": "Lichess puzzle 0jpyZ (CC0)",
    "url": "https://lichess.org/XvQvgTr8#21",
    "themes": [
      "advantage",
      "capturingDefender",
      "fork",
      "opening",
      "short"
    ]
  },
  {
    "id": "lichess-0SwnO",
    "title": "Bishop fork on king",
    "motif": "fork",
    "motifLabel": "Fork",
    "difficulty": 5,
    "rating": 2072,
    "fen": "8/p2R4/4p1kp/4Pqp1/2N1n3/1P3BPP/P3K3/8 w - - 3 39",
    "side": "w",
    "setupSan": "Kg6",
    "setupUci": "g7g6",
    "solutionUci": [
      "f3h5",
      "g6h5",
      "g3g4",
      "h5g6",
      "g4f5"
    ],
    "solutionSan": [
      "Bh5+",
      "Kxh5",
      "g4+",
      "Kg6",
      "gxf5+"
    ],
    "objective": "win material",
    "teaching": "A fork attacks two targets with one piece. The opponent can save only one of them.",
    "hint": "Look for a move that attacks two targets at once. Your key piece is the bishop on f3.",
    "explanation": "A fork attacks two targets with one piece. The opponent can save only one of them. The reference winning line is Bh5+ Kxh5 g4+ Kg6 gxf5+.",
    "source": "Lichess puzzle 0SwnO (CC0)",
    "url": "https://lichess.org/aCTkYtvo/black#76",
    "themes": [
      "attraction",
      "crushing",
      "endgame",
      "fork",
      "long",
      "sacrifice"
    ]
  },
  {
    "id": "lichess-0AhE3",
    "title": "Forced checkmate",
    "motif": "mate",
    "motifLabel": "Checkmate pattern",
    "difficulty": 5,
    "rating": 2072,
    "fen": "2r5/6R1/pp2pr1k/3pN2p/3pnP2/P3P2P/1P2K3/6R1 w - - 0 36",
    "side": "w",
    "setupSan": "cxd4",
    "setupUci": "c5d4",
    "solutionUci": [
      "e5f7",
      "f6f7",
      "g1g6"
    ],
    "solutionSan": [
      "Nf7+",
      "Rxf7",
      "R1g6#"
    ],
    "objective": "checkmate",
    "teaching": "A mating pattern covers every escape square. Check every king move and every capture.",
    "hint": "Find a forcing check. Cover every escape square. Your key piece is the knight on e5.",
    "explanation": "A mating pattern covers every escape square. Check every king move and every capture. The reference winning line is Nf7+ Rxf7 R1g6#. It ends in checkmate.",
    "source": "Lichess puzzle 0AhE3 (CC0)",
    "url": "https://lichess.org/4b9oO1CQ/black#70",
    "themes": [
      "endgame",
      "mate",
      "mateIn2",
      "sacrifice",
      "short"
    ]
  },
  {
    "id": "lichess-12inZ",
    "title": "Pin the defender",
    "motif": "pin",
    "motifLabel": "Pin",
    "difficulty": 5,
    "rating": 1886,
    "fen": "r1b1r1k1/pppp1p1p/5qp1/3P4/8/1PB2BP1/P3NP1P/R2QK2R b KQ - 0 14",
    "side": "b",
    "setupSan": "Bxc3",
    "setupUci": "d2c3",
    "solutionUci": [
      "f6c3",
      "e1f1",
      "c3f3"
    ],
    "solutionSan": [
      "Qxc3+",
      "Kf1",
      "Qxf3"
    ],
    "objective": "win material",
    "teaching": "A pin freezes a piece because moving it would expose a more valuable piece behind it.",
    "hint": "Look for a line piece that can pin a defender to the king or queen. Your key piece is the queen on f6.",
    "explanation": "A pin freezes a piece because moving it would expose a more valuable piece behind it. The reference winning line is Qxc3+ Kf1 Qxf3.",
    "source": "Lichess puzzle 12inZ (CC0)",
    "url": "https://lichess.org/aKsKh1vX#27",
    "themes": [
      "crushing",
      "middlegame",
      "pin",
      "short"
    ]
  },
  {
    "id": "lichess-0RlBY",
    "title": "Remove the defender",
    "motif": "removingTheDefender",
    "motifLabel": "Remove the defender",
    "difficulty": 5,
    "rating": 1800,
    "fen": "2r2bk1/pb1q1ppp/1n1p4/8/4PPQ1/2Bn3P/B2NN1P1/1R4K1 w - - 2 35",
    "side": "w",
    "setupSan": "Qd7",
    "setupUci": "b5d7",
    "solutionUci": [
      "g4d7",
      "b6d7",
      "b1b7"
    ],
    "solutionSan": [
      "Qxd7",
      "Nxd7",
      "Rxb7"
    ],
    "objective": "win material",
    "teaching": "Remove the defender and the target becomes vulnerable. The defender can be captured, blocked or driven away.",
    "hint": "Find the piece that guards the target, then take it out. Your key piece is the queen on g4.",
    "explanation": "Remove the defender and the target becomes vulnerable. The defender can be captured, blocked or driven away. The reference winning line is Qxd7 Nxd7 Rxb7.",
    "source": "Lichess puzzle 0RlBY (CC0)",
    "url": "https://lichess.org/QI29Q0sx/black#68",
    "themes": [
      "capturingDefender",
      "crushing",
      "middlegame",
      "short"
    ]
  },
  {
    "id": "lichess-0ArJV",
    "title": "Sacrifice",
    "motif": "sacrifice",
    "motifLabel": "Sacrifice",
    "difficulty": 5,
    "rating": 1819,
    "fen": "1r3k1r/p1b3p1/3qBB2/1p6/8/5Q2/PP3PP1/RN2R1K1 b - - 0 21",
    "side": "b",
    "setupSan": "Bxf6",
    "setupUci": "g5f6",
    "solutionUci": [
      "h8h1",
      "g1h1",
      "d6h2"
    ],
    "solutionSan": [
      "Rh1+",
      "Kxh1",
      "Qh2#"
    ],
    "objective": "checkmate",
    "teaching": "A sacrifice gives material to force a stronger threat. Calculate the forcing line to the end.",
    "hint": "Give material to open lines or force the king into the open. Your key piece is the rook on h8.",
    "explanation": "A sacrifice gives material to force a stronger threat. Calculate the forcing line to the end. The reference winning line is Rh1+ Kxh1 Qh2#. It ends in checkmate.",
    "source": "Lichess puzzle 0ArJV (CC0)",
    "url": "https://lichess.org/oXPTkGFx#41",
    "themes": [
      "attraction",
      "mate",
      "mateIn2",
      "middlegame",
      "sacrifice",
      "short"
    ]
  },
  {
    "id": "lichess-0lcrj",
    "title": "Skewer the line",
    "motif": "skewer",
    "motifLabel": "Skewer",
    "difficulty": 5,
    "rating": 2036,
    "fen": "2k1r3/1pn1Rp1r/3p2pp/2p5/8/RPB5/1P3PPP/6K1 w - - 1 25",
    "side": "w",
    "setupSan": "Re8",
    "setupUci": "d8e8",
    "solutionUci": [
      "a3a8",
      "c7a8",
      "e7e8",
      "c8d7",
      "e8a8"
    ],
    "solutionSan": [
      "Ra8+",
      "Nxa8",
      "Rxe8+",
      "Kd7",
      "Rxa8"
    ],
    "objective": "win material",
    "teaching": "A skewer attacks a valuable piece so it must move, then wins the piece behind it.",
    "hint": "Attack a valuable piece on a line. When it moves, the piece behind it is exposed. Your key piece is the rook on a3.",
    "explanation": "A skewer attacks a valuable piece so it must move, then wins the piece behind it. The reference winning line is Ra8+ Nxa8 Rxe8+ Kd7 Rxa8.",
    "source": "Lichess puzzle 0lcrj (CC0)",
    "url": "https://lichess.org/Ka0j2UUU/black#48",
    "themes": [
      "advantage",
      "deflection",
      "endgame",
      "long",
      "queensideAttack",
      "skewer"
    ]
  },
  {
    "id": "lichess-0BlI4",
    "title": "Zwischenzug",
    "motif": "zwischenzug",
    "motifLabel": "Zwischenzug",
    "difficulty": 5,
    "rating": 1940,
    "fen": "2R5/2p2p2/3p1kp1/2n4p/R4P2/P1p3P1/1P3K1P/8 b - - 0 40",
    "side": "b",
    "setupSan": "Rxa4",
    "setupUci": "d4a4",
    "solutionUci": [
      "c3b2",
      "c8b8",
      "c5a4"
    ],
    "solutionSan": [
      "cxb2",
      "Rb8",
      "Nxa4"
    ],
    "objective": "win material",
    "teaching": "A zwischenzug is an in-between move. Instead of recapturing at once, you create a bigger threat first.",
    "hint": "Do not recapture immediately. Look for a stronger in-between move. Your key piece is the pawn on c3.",
    "explanation": "A zwischenzug is an in-between move. Instead of recapturing at once, you create a bigger threat first. The reference winning line is cxb2 Rb8 Nxa4.",
    "source": "Lichess puzzle 0BlI4 (CC0)",
    "url": "https://lichess.org/WQWcNOfL#79",
    "themes": [
      "advancedPawn",
      "crushing",
      "endgame",
      "intermezzo",
      "short"
    ]
  }
];
