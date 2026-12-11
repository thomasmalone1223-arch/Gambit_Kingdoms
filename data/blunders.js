// Blunder-prevention exercises from the Lichess puzzle database (CC0).
// Every FEN, option and answer is validated with chess.js by scripts/verify-training.mjs.

export const BLUNDER_SOURCE = {
  name: 'Lichess puzzle database',
  url: 'https://database.lichess.org/#puzzles',
  licence: 'CC0 1.0'
};

export const BLUNDERS = [
  {
    "id": "blunder-05010",
    "fen": "r1b1r1k1/pp3ppp/1bq5/8/3N1Q2/1PN2P2/P1P3PP/R1B2R1K b - - 0 16",
    "side": "b",
    "solutionUci": [
      "c6c3",
      "c1d2",
      "c3d4"
    ],
    "solutionSan": [
      "Qxc3",
      "Bd2",
      "Qxd4"
    ],
    "rating": 1547,
    "source": "Lichess puzzle 05010 (CC0)",
    "url": "https://lichess.org/lr2MYnfP#31",
    "type": "square",
    "category": "Hanging pieces",
    "question": "Your opponent left a piece undefended. Click the piece you can win.",
    "answerSquare": "c3",
    "explanation": "The knight on c3 can be taken. The reference line is Qxc3 Bd2 Qxd4."
  },
  {
    "id": "blunder-105Wv",
    "fen": "8/6kp/2pN2p1/2n2p2/1p1K1P2/6PP/8/8 w - - 0 48",
    "side": "w",
    "solutionUci": [
      "d4c5",
      "b4b3",
      "d6c4"
    ],
    "solutionSan": [
      "Kxc5",
      "b3",
      "Nc4"
    ],
    "rating": 1323,
    "source": "Lichess puzzle 105Wv (CC0)",
    "url": "https://lichess.org/pP46ALK1/black#94",
    "type": "square",
    "category": "Hanging pieces",
    "question": "Your opponent left a piece undefended. Click the piece you can win.",
    "answerSquare": "c5",
    "explanation": "The knight on c5 can be taken. The reference line is Kxc5 b3 Nc4."
  },
  {
    "id": "blunder-0ICTk",
    "fen": "6k1/1b3rp1/pbB1Q3/8/3q1P2/1P4P1/P4R1P/2R3K1 b - - 0 40",
    "side": "b",
    "solutionUci": [
      "d4f2",
      "g1h1",
      "f2f3",
      "c6f3",
      "b7f3"
    ],
    "solutionSan": [
      "Qxf2+",
      "Kh1",
      "Qf3+",
      "Bxf3",
      "Bxf3#"
    ],
    "rating": 1854,
    "source": "Lichess puzzle 0ICTk (CC0)",
    "url": "https://lichess.org/O3AhZaGO#79",
    "type": "choice",
    "category": "Checkmate threats",
    "question": "Which move begins a forced checkmate?",
    "options": [
      {
        "san": "Qxf2+",
        "uci": "d4f2"
      },
      {
        "san": "Kh8",
        "uci": "g8h8"
      },
      {
        "san": "Kh7",
        "uci": "g8h7"
      }
    ],
    "correctUci": "d4f2",
    "explanation": "The mating line starts with Qxf2+. Reference line: Qxf2+ Kh1 Qf3+ Bxf3 Bxf3#."
  },
  {
    "id": "blunder-0GekT",
    "fen": "1knr3r/p1p2p2/Qp1p4/3P4/3qP1p1/2R3P1/PPRN2KP/8 b - - 8 28",
    "side": "b",
    "solutionUci": [
      "h8h2",
      "g2h2",
      "d4f2",
      "h2h1",
      "d8h8"
    ],
    "solutionSan": [
      "Rxh2+",
      "Kxh2",
      "Qf2+",
      "Kh1",
      "Rh8#"
    ],
    "rating": 1385,
    "source": "Lichess puzzle 0GekT (CC0)",
    "url": "https://lichess.org/Yb4GX7SO#55",
    "type": "choice",
    "category": "Checkmate threats",
    "question": "Which move begins a forced checkmate?",
    "options": [
      {
        "san": "Rxh2+",
        "uci": "h8h2"
      },
      {
        "san": "Ne7",
        "uci": "c8e7"
      },
      {
        "san": "Ka8",
        "uci": "b8a8"
      }
    ],
    "correctUci": "h8h2",
    "explanation": "The mating line starts with Rxh2+. Reference line: Rxh2+ Kxh2 Qf2+ Kh1 Rh8#."
  },
  {
    "id": "blunder-0ZojH",
    "fen": "3rr3/8/pp2pbk1/5qp1/3P4/5NQ1/PP2KPP1/3R4 w - - 6 36",
    "side": "w",
    "solutionUci": [
      "f3h4",
      "g6g7",
      "h4f5",
      "e6f5",
      "e2f1"
    ],
    "solutionSan": [
      "Nh4+",
      "Kg7",
      "Nxf5+",
      "exf5+",
      "Kf1"
    ],
    "rating": 1321,
    "source": "Lichess puzzle 0ZojH (CC0)",
    "url": "https://lichess.org/cskhVSo7/black#70",
    "type": "choice",
    "category": "Opponent threats",
    "question": "Your opponent is threatening a tactic. Which move is the best defence?",
    "options": [
      {
        "san": "Ne5+",
        "uci": "f3e5"
      },
      {
        "san": "Nh4+",
        "uci": "f3h4"
      },
      {
        "san": "d5",
        "uci": "d4d5"
      }
    ],
    "correctUci": "f3h4",
    "explanation": "The reference defensive move is Nh4+. The full line is Nh4+ Kg7 Nxf5+ exf5+ Kf1."
  },
  {
    "id": "blunder-0NwPP",
    "fen": "8/7p/p7/1pk1p3/P1P4P/1K2P3/8/8 w - - 0 40",
    "side": "w",
    "solutionUci": [
      "c4b5",
      "a6b5",
      "a4a5"
    ],
    "solutionSan": [
      "cxb5",
      "axb5",
      "a5"
    ],
    "rating": 1566,
    "source": "Lichess puzzle 0NwPP (CC0)",
    "url": "https://lichess.org/kIiyY7GG/black#78",
    "type": "choice",
    "category": "Opponent threats",
    "question": "Your opponent is threatening a tactic. Which move is the best defence?",
    "options": [
      {
        "san": "cxb5",
        "uci": "c4b5"
      },
      {
        "san": "a5",
        "uci": "a4a5"
      },
      {
        "san": "axb5",
        "uci": "a4b5"
      }
    ],
    "correctUci": "c4b5",
    "explanation": "The reference defensive move is cxb5. The full line is cxb5 axb5 a5."
  },
  {
    "id": "blunder-0onwR",
    "fen": "4r2k/7q/p7/1p1p4/4R3/1P6/1PP5/2K5 w - - 0 38",
    "side": "w",
    "solutionUci": [
      "e4e8",
      "h7g8",
      "e8g8",
      "h8g8",
      "c1d2"
    ],
    "solutionSan": [
      "Rxe8+",
      "Qg8",
      "Rxg8+",
      "Kxg8",
      "Kd2"
    ],
    "rating": 1441,
    "source": "Lichess puzzle 0onwR (CC0)",
    "url": "https://lichess.org/rh98mYMc/black#74",
    "type": "choice",
    "category": "King safety",
    "question": "Your king is exposed. Which move is the safest?",
    "options": [
      {
        "san": "Re5",
        "uci": "e4e5"
      },
      {
        "san": "Re6",
        "uci": "e4e6"
      },
      {
        "san": "Rxe8+",
        "uci": "e4e8"
      }
    ],
    "correctUci": "e4e8",
    "explanation": "The reference move is Rxe8+. It keeps the king safe. Reference line: Rxe8+ Qg8 Rxg8+ Kxg8 Kd2."
  },
  {
    "id": "blunder-0VKII",
    "fen": "8/6pk/P1b2p2/7p/2N5/2P5/1P2K3/8 b - - 0 50",
    "side": "b",
    "solutionUci": [
      "c6b5",
      "a6a7",
      "b5c4",
      "e2e3",
      "c4d5"
    ],
    "solutionSan": [
      "Bb5",
      "a7",
      "Bxc4+",
      "Ke3",
      "Bd5"
    ],
    "rating": 1206,
    "source": "Lichess puzzle 0VKII (CC0)",
    "url": "https://lichess.org/tVR2fl8P#99",
    "type": "choice",
    "category": "King safety",
    "question": "Your king is exposed. Which move is the safest?",
    "options": [
      {
        "san": "g6",
        "uci": "g7g6"
      },
      {
        "san": "Bb5",
        "uci": "c6b5"
      },
      {
        "san": "g5",
        "uci": "g7g5"
      }
    ],
    "correctUci": "c6b5",
    "explanation": "The reference move is Bb5. It keeps the king safe. Reference line: Bb5 a7 Bxc4+ Ke3 Bd5."
  }
];
