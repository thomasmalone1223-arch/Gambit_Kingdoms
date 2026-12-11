// Endgame drills. Every FEN is a legal position and is validated with chess.js
// by scripts/verify-training.mjs. The Lucena and Philidor positions are the
// standard published theoretical positions; the basic mates are standard theory.
export const ENDGAME_SOURCE = {
  name: 'Standard endgame theory',
  note: 'Positions are standard theoretical drills. They are not taken from a proprietary database.',
  licence: 'Public domain chess theory'
};

export const ENDGAMES = [
  {
    id: 'kqk-box',
    title: 'Queen mate: shrink the box',
    category: 'Queen endgames',
    fen: '8/8/8/8/3k4/8/6Q1/4K3 w - - 0 1',
    playerColor: 'w',
    goal: 'win',
    maxMoves: 20,
    objective: 'Checkmate the black king.',
    theory: 'Use the queen to cut the king into a smaller box. Bring your king closer. When the kings are close, deliver mate on the edge. Avoid stalemate: always leave the enemy king a square until the final move.',
    hint: 'Shrink the box with a queen move, then bring your king closer.',
    tags: ['Queen', 'Basic mate'],
    source: 'Standard theoretical position'
  },
  {
    id: 'kqk-edge',
    title: 'Queen mate: use the edge',
    category: 'Queen endgames',
    fen: '8/8/8/8/8/2k5/8/KQ6 w - - 0 1',
    playerColor: 'w',
    goal: 'win',
    maxMoves: 20,
    objective: 'Checkmate the black king.',
    theory: 'The enemy king is near the centre. Drive it to the edge with queen moves that shrink its box. Then bring your king and mate. Keep the queen a knight’s move away from the king to avoid stalemate.',
    hint: 'Use the queen to cut off the king. Do not stalemate.',
    tags: ['Queen', 'Basic mate'],
    source: 'Standard theoretical position'
  },
  {
    id: 'krk-cut',
    title: 'Rook mate: cut and drive',
    category: 'Rook endgames',
    fen: 'k7/8/2K5/8/8/8/8/7R w - - 0 1',
    playerColor: 'w',
    goal: 'win',
    maxMoves: 25,
    objective: 'Checkmate the black king.',
    theory: 'Use the rook to cut the king off along a rank or file. Bring your king to help. The final mate is delivered by the rook with the enemy king on the edge and your king two squares away.',
    hint: 'Cut the king off with the rook, then bring your king.',
    tags: ['Rook', 'Basic mate'],
    source: 'Standard theoretical position'
  },
  {
    id: 'kbn-mate',
    title: 'Bishop and knight mate',
    category: 'Basic checkmates',
    fen: '8/8/8/8/8/2k5/8/KBN5 w - - 0 1',
    playerColor: 'w',
    goal: 'win',
    maxMoves: 40,
    objective: 'Checkmate the black king with bishop and knight.',
    theory: 'Drive the king to a corner that matches your bishop’s colour. Use the bishop and knight together to take squares away. This mate takes many moves; be patient and keep the king boxed in.',
    hint: 'Drive the king to a corner of the bishop’s colour.',
    tags: ['Bishop', 'Knight', 'Basic mate'],
    source: 'Standard theoretical position'
  },
  {
    id: 'kbb-mate',
    title: 'Two bishops mate',
    category: 'Basic checkmates',
    fen: '8/8/8/4k3/8/8/8/KBB5 w - - 0 1',
    playerColor: 'w',
    goal: 'win',
    maxMoves: 40,
    objective: 'Checkmate the black king with the two bishops.',
    theory: 'The two bishops cover both colours. Build a wall with the bishops and push the king to the edge. Bring your king up to support the mate.',
    hint: 'Use the bishops to make a wall and drive the king to the edge.',
    tags: ['Bishops', 'Basic mate'],
    source: 'Standard theoretical position'
  },
  {
    id: 'kp-key-squares',
    title: 'King and pawn: key squares',
    category: 'King and pawn',
    fen: '5k2/8/5K2/5P2/8/8/8/8 w - - 0 1',
    playerColor: 'w',
    goal: 'promote',
    maxMoves: 30,
    objective: 'Promote the pawn.',
    theory: 'With the king on the sixth rank in front of the pawn, the win is close. Take the opposition, then advance the pawn. The key squares are the three squares two ranks ahead of the pawn.',
    hint: 'Take the opposition and advance the pawn.',
    tags: ['King and pawn', 'Opposition', 'Promotion'],
    source: 'Standard theoretical position'
  },
  {
    id: 'kp-opposition-draw',
    title: 'Opposition: hold the draw',
    category: 'Opposition',
    fen: '8/4k3/8/4K3/4P3/8/8/8 w - - 0 1',
    playerColor: 'b',
    goal: 'draw',
    maxMoves: 30,
    objective: 'Draw as Black. White has the pawn; hold the opposition.',
    theory: 'The defender must keep the opposition. When the attacking king steps forward, step in front of it. Do not allow it to reach the key square. A draw is a good result here.',
    hint: 'Keep your king in front of the pawn. Do not lose the opposition.',
    tags: ['King and pawn', 'Opposition', 'Defence'],
    source: 'Standard theoretical position'
  },
  {
    id: 'promotion-race',
    title: 'Promote the pawn',
    category: 'Pawn promotion',
    fen: '8/P7/8/8/8/8/8/k1K5 w - - 0 1',
    playerColor: 'w',
    goal: 'promote',
    maxMoves: 10,
    objective: 'Promote the a-pawn.',
    theory: 'Push the pawn to the last rank. The black king is too far away. Promote to a queen and finish the game.',
    hint: 'Push the pawn. Promote to a queen.',
    tags: ['Promotion', 'King and pawn'],
    source: 'Standard theoretical position'
  },
  {
    id: 'lucena',
    title: 'Lucena: build a bridge',
    category: 'Rook endgames',
    fen: '3K4/3P2k1/8/8/8/8/r7/5R2 w - - 0 1',
    playerColor: 'w',
    goal: 'promote',
    maxMoves: 30,
    objective: 'Promote the d-pawn.',
    theory: 'Build a bridge. Put your rook on the fourth rank, walk your king out, and use the rook to block the checks. Then promote the pawn. The rook on the fourth rank shields the king from side checks.',
    hint: 'Rook to the fourth rank. Build a bridge.',
    tags: ['Rook', 'Lucena', 'Promotion'],
    source: 'Lucena position, standard rook endgame theory'
  },
  {
    id: 'philidor',
    title: 'Philidor: third-rank defence',
    category: 'Rook endgames',
    fen: '8/8/8/8/4pk2/R7/7r/4K3 w - - 0 1',
    playerColor: 'w',
    goal: 'draw',
    maxMoves: 30,
    objective: 'Draw as White. Hold the third rank.',
    theory: 'Keep your rook on the third rank while the pawn is on its fourth rank. When the pawn advances, check the king from behind. This is the standard drawing method.',
    hint: 'Keep the rook on the third rank. Check from behind when the pawn moves.',
    tags: ['Rook', 'Philidor', 'Defence'],
    source: 'Philidor position, standard rook endgame theory'
  }
];
