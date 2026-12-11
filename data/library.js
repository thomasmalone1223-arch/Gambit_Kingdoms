// Chess Training Academy — learning library content.
// All positions, lines and games are validated with chess.js (see report).
// Historical facts are kept to well-established details; no invented quotes.

export const START_FEN = `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1`;

export const CATEGORIES = [
  { id: `rules`, name: `Rules & fundamentals`, short: `Rules`, icon: `scale`, blurb: `The board, the pieces, special moves and how a game ends.` },
  { id: `openings`, name: `Opening principles`, short: `Openings`, icon: `book-open`, blurb: `Sound habits that work in every opening you will ever play.` },
  { id: `middlegame`, name: `Middlegame strategy`, short: `Middlegame`, icon: `swords`, blurb: `Plans, activity, pawn breaks and the fight for squares.` },
  { id: `endgames`, name: `Endgame theory`, short: `Endgames`, icon: `target`, blurb: `Technique that turns small advantages into points.` },
  { id: `tactics`, name: `Tactical patterns`, short: `Tactics`, icon: `crosshair`, blurb: `Forks, pins, skewers and the moves that win material.` },
  { id: `positional`, name: `Positional concepts`, short: `Position`, icon: `compass`, blurb: `Pawn structures, weak squares, space and piece quality.` },
  { id: `games`, name: `Famous games`, short: `Games`, icon: `trophy`, blurb: `Complete, replayable classics with the key moments marked.` },
  { id: `players`, name: `Notable players`, short: `Players`, icon: `users`, blurb: `Champions and their contributions to the game.` },
  { id: `traps`, name: `Common traps`, short: `Traps`, icon: `alert-triangle`, blurb: `Popular tricks — and how to avoid falling into them.` },
  { id: `mates`, name: `Checkmate patterns`, short: `Mates`, icon: `award`, blurb: `Recognise the mating nets before you have to calculate them.` }
];

const rules = [
  {
    id: `rules-board`,
    category: `rules`,
    title: `The board, files and ranks`,
    summary: `Read a chessboard at a glance: files, ranks, diagonals and the colour rule.`,
    level: `Beginner`,
    minutes: 4,
    tags: [`basics`, `coordinates`, `setup`],
    body: [
      `A chessboard has 64 squares in eight columns and eight rows. The columns are called <strong>files</strong> and are lettered <strong>a to h</strong> from White's left. The rows are called <strong>ranks</strong> and are numbered <strong>1 to 8</strong> from White's side. Every square has one name, such as <strong>e4</strong> or <strong>g7</strong>.`,
      `The board is set up with a light square in each player's right-hand corner. White's pieces start on ranks 1 and 2; Black's pieces start on ranks 7 and 8. The white queen starts on d1, a light square, and the black queen starts on d8, a dark square. A useful memory rule is: <strong>the queen sits on her own colour</strong>.`,
      `Diagonals are lines of squares of the same colour. They are the highways for bishops and queens. Learning to see a diagonal quickly is more useful than memorising opening moves.`
    ],
    points: [
      `Files are letters a–h; ranks are numbers 1–8.`,
      `White starts on ranks 1–2, Black on ranks 7–8.`,
      `The queen starts on her own colour: d1 for White, d8 for Black.`
    ],
    diagram: { fen: START_FEN, caption: `The starting position. White moves first.` }
  },
  {
    id: `rules-pieces`,
    category: `rules`,
    title: `How the long-range pieces move`,
    summary: `Rooks, bishops and queens: straight lines, diagonals and open roads.`,
    level: `Beginner`,
    minutes: 5,
    tags: [`basics`, `pieces`, `movement`],
    body: [
      `The <strong>rook</strong> moves any number of empty squares along a rank or file. The <strong>bishop</strong> moves any number of empty squares along a diagonal and never changes square colour. The <strong>queen</strong> combines both: she moves like a rook or a bishop in a single move.`,
      `These pieces need open lines. A rook on a closed file is a spectator; the same rook on an open file can attack a pawn, pin a piece or invade the seventh rank. A bishop is strong when its diagonals are long and its own pawns do not block it.`,
      `In the diagram, the queen on d4 controls the d-file and the fourth rank, while the bishop on c4 looks along the a2–g8 diagonal. Notice how many squares each piece touches. That reach is why development matters.`
    ],
    points: [
      `Rooks use ranks and files; bishops use diagonals.`,
      `The queen combines rook and bishop movement.`,
      `Long-range pieces need open lines to be effective.`
    ],
    diagram: {
      fen: `4k3/8/8/8/2BQ4/8/8/4K3 w - - 0 1`,
      caption: `The queen on d4 and bishop on c4: long lines, many squares.`,
      arrows: [{ from: `d4`, to: `d8` }, { from: `d4`, to: `h4` }, { from: `c4`, to: `f7` }]
    }
  },
  {
    id: `rules-knights-pawns`,
    category: `rules`,
    title: `Knights, pawns and kings`,
    summary: `The jumping knight, the one-way pawn and the king who must be protected.`,
    level: `Beginner`,
    minutes: 5,
    tags: [`basics`, `pieces`, `movement`],
    body: [
      `The <strong>knight</strong> moves in an L-shape: two squares in one direction and one square at a right angle. It is the only piece that jumps over other pieces. A knight is strongest in the centre, where it attacks eight squares, and weakest in a corner, where it attacks only two.`,
      `A <strong>pawn</strong> moves one square forward, or two squares from its starting rank. It captures one square diagonally forward. Pawns never move backwards. When a pawn reaches the last rank it must promote.`,
      `The <strong>king</strong> moves one square in any direction. He cannot move into check. In the endgame the king becomes a fighting piece, but in the middlegame his safety is the first priority.`
    ],
    points: [
      `A knight jumps in an L and is strongest in the centre.`,
      `Pawns move forward and capture diagonally; they never go back.`,
      `The king may not move into check.`
    ],
    diagram: {
      fen: `4k3/8/8/8/2N5/8/4P3/4K3 w - - 0 1`,
      caption: `The knight on c4 attacks eight squares; the pawn on e2 can advance two squares.`,
      arrows: [{ from: `c4`, to: `d6` }, { from: `c4`, to: `e5` }, { from: `e2`, to: `e4` }]
    }
  },
  {
    id: `rules-check`,
    category: `rules`,
    title: `Check, checkmate and stalemate`,
    summary: `Know the difference between an attack on the king, a lost game and a draw.`,
    level: `Beginner`,
    minutes: 5,
    tags: [`basics`, `check`, `mate`, `draw`],
    body: [
      `<strong>Check</strong> means the king is attacked. The player in check must answer it immediately: move the king, block the attack, or capture the attacking piece. You may never leave your own king in check.`,
      `<strong>Checkmate</strong> is check with no legal answer. The game ends at once. In the diagram Black's king is on h8, White's queen controls g7 and h7, and White's king protects the queen. Black has no move and is not merely stalemated: the king is in check.`,
      `<strong>Stalemate</strong> is different: the player to move has no legal move but is <em>not</em> in check. That is a draw. Many winning positions have been thrown away by stalemating a lone king.`
    ],
    points: [
      `Check must be answered; you cannot ignore it.`,
      `Checkmate ends the game immediately.`,
      `Stalemate is a draw: no legal move, but no check.`
    ],
    diagram: { fen: `7k/6Q1/6K1/8/8/8/8/8 b - - 0 1`, caption: `Checkmate: Black is in check and has no legal move.` }
  },
  {
    id: `rules-castling`,
    category: `rules`,
    title: `Castling`,
    summary: `One move that tucks the king away and activates a rook — with strict conditions.`,
    level: `Beginner`,
    minutes: 5,
    tags: [`basics`, `castling`, `king safety`],
    body: [
      `Castling is the only move that moves two pieces at once. The king moves two squares towards a rook, and that rook jumps to the square the king crossed. Kingside castling is written <strong>O-O</strong>; queenside castling is <strong>O-O-O</strong>.`,
      `You may castle only if: the king and the chosen rook have not moved; no piece stands between them; the king is not in check; and the king does not pass through or land on an attacked square. The rook may be attacked — that does not matter.`,
      `In the line, White castles kingside after developing the bishop. The king reaches g1 behind a pawn shield, and the rook joins the game on f1.`
    ],
    points: [
      `King moves two squares; the rook jumps over.`,
      `You cannot castle out of, through or into check.`,
      `Castle early in most open positions.`
    ],
    diagram: { fen: `r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 5 4`, caption: `After 4.O-O: the king is safe and the rook is active.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White takes space in the centre.` },
        { san: `e5`, note: `Black mirrors the claim.` },
        { san: `Nf3`, note: `A knight develops and attacks e5.` },
        { san: `Nc6`, note: `Black defends e5 with a piece.` },
        { san: `Bc4`, note: `The bishop aims at f7, a weak square.` },
        { san: `Bc5`, note: `Black develops and eyes f2.` },
        { san: `O-O`, note: `White castles: king to g1, rook to f1.` }
      ]
    }
  },
  {
    id: `rules-en-passant`,
    category: `rules`,
    title: `En passant`,
    summary: `The one capture a pawn makes without landing on the captured piece.`,
    level: `Beginner`,
    minutes: 4,
    tags: [`basics`, `en passant`, `pawns`],
    body: [
      `If a pawn advances two squares from its starting rank and lands beside an enemy pawn, that enemy pawn may capture it <em>as if</em> it had moved only one square. This is called <strong>en passant</strong> (French for "in passing").`,
      `The capture is legal only on the very next move. If you do not take it immediately, the right disappears. The capturing pawn moves diagonally to the empty square behind the pawn, and the captured pawn is removed.`,
      `In the line, Black plays ...d5 beside White's pawn on e5. White captures on d6, and the black pawn on d5 is removed. In notation this is written <strong>exd6</strong>, sometimes with "e.p." added for clarity.`
    ],
    points: [
      `Only a pawn that has just moved two squares can be taken en passant.`,
      `The right lasts for one move only.`,
      `The capturing pawn lands on the empty square behind the enemy pawn.`
    ],
    diagram: { fen: `rnbqkbnr/1pp1pppp/p2P4/8/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 3`, caption: `After 3.exd6: White captured en passant; the black d5 pawn is gone.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White advances two squares.` },
        { san: `a6`, note: `Black makes a waiting move.` },
        { san: `e5`, note: `White advances again, beside d6.` },
        { san: `d5`, note: `Black's pawn jumps two squares and lands beside e5.` },
        { san: `exd6`, note: `En passant: White captures on d6 and removes the d5 pawn.` }
      ]
    }
  },
  {
    id: `rules-promotion`,
    category: `rules`,
    title: `Pawn promotion`,
    summary: `A pawn that reaches the last rank becomes a queen, rook, bishop or knight.`,
    level: `Beginner`,
    minutes: 4,
    tags: [`basics`, `promotion`, `pawns`],
    body: [
      `When a pawn reaches the eighth rank (for White) or the first rank (for Black), it must become a queen, rook, bishop or knight of the same colour. You may not leave it as a pawn, and you may not promote to a king.`,
      `A queen is almost always the best choice. A knight can be stronger in rare positions because it gives a different kind of check. Choosing a rook or bishop instead of a queen is called <strong>underpromotion</strong>; it is legal and occasionally the only winning move.`,
      `In the diagram White plays <strong>g8=Q+</strong>. The new queen gives check along the eighth rank. If the position called for it, White could also choose g8=N+ or g8=R+.`
    ],
    points: [
      `Promotion is compulsory when a pawn reaches the last rank.`,
      `You may choose queen, rook, bishop or knight.`,
      `Underpromotion is rare but legal and sometimes best.`
    ],
    diagram: { fen: `4k3/6P1/8/8/8/8/8/4K3 w - - 0 1`, caption: `White to move: the pawn on g7 can promote.` },
    line: {
      startFen: `4k3/6P1/8/8/8/8/8/4K3 w - - 0 1`,
      moves: [{ san: `g8=Q+`, note: `The pawn becomes a queen and gives check along the eighth rank.` }]
    }
  },
  {
    id: `rules-draws`,
    category: `rules`,
    title: `How a game can be drawn`,
    summary: `Stalemate, insufficient material, repetition, the fifty-move rule and agreement.`,
    level: `Beginner`,
    minutes: 5,
    tags: [`basics`, `draws`, `stalemate`],
    body: [
      `A game is drawn when neither side can force a win. The most common causes are <strong>stalemate</strong>, <strong>insufficient material</strong>, <strong>threefold repetition</strong>, the <strong>fifty-move rule</strong> and <strong>agreement</strong> between the players.`,
      `Insufficient material means no legal sequence can produce checkmate: king against king, king and bishop against king, or king and knight against king. Two knights against a lone king is also a draw with correct defence, although mate is possible if the defender blunders.`,
      `The fifty-move rule allows a player to claim a draw if fifty moves have passed with no pawn move and no capture. Threefold repetition applies when the same position, with the same side to move and the same castling and en passant rights, occurs three times.`,
      `The diagram is a stalemate: Black is not in check, but every square around the king is covered and no other piece can move.`
    ],
    points: [
      `Stalemate is an immediate draw.`,
      `Bare king, king and bishop, or king and knight cannot force mate.`,
      `Repetition and the fifty-move rule are claimable draws.`
    ],
    diagram: { fen: `k7/8/1QK5/8/8/8/8/8 b - - 0 1`, caption: `Stalemate: Black has no legal move and is not in check.` }
  },
  {
    id: `rules-notation`,
    category: `rules`,
    title: `Reading and writing chess notation`,
    summary: `SAN notation: pieces, captures, checks, castling, promotion and en passant.`,
    level: `Beginner`,
    minutes: 5,
    tags: [`basics`, `notation`, `SAN`],
    body: [
      `Chess games are written in <strong>Standard Algebraic Notation</strong> (SAN). A move names the piece and its destination square: <strong>Nf3</strong> means a knight moves to f3. Pawn moves show only the destination: <strong>e4</strong>. Captures use <strong>x</strong>: <strong>Bxc6</strong>.`,
      `Checks are marked with <strong>+</strong> and checkmate with <strong>#</strong>. Castling is <strong>O-O</strong> or <strong>O-O-O</strong>. Promotion is written with an equals sign: <strong>e8=Q</strong>. En passant is usually written as a normal pawn capture, such as <strong>exd6</strong>.`,
      `When two identical pieces can reach the same square, the notation adds a file, rank or both: <strong>Nbd2</strong> or <strong>R1e2</strong>. Move numbers are given only for White's moves: <strong>1.e4 e5 2.Nf3</strong>.`,
      `The line shows a Ruy Lopez beginning. Read it aloud: pawn to e4, pawn to e5, knight to f3, knight to c6, bishop to b5.`
    ],
    points: [
      `Pieces use letters: K, Q, R, B, N; pawns use none.`,
      `x is a capture; + is check; # is checkmate.`,
      `Castling is O-O or O-O-O; promotion is e8=Q.`
    ],
    diagram: { fen: `r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3`, caption: `After 3.Bb5: the Ruy Lopez, written in SAN.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `Pawn to e4.` },
        { san: `e5`, note: `Pawn to e5.` },
        { san: `Nf3`, note: `Knight to f3, attacking e5.` },
        { san: `Nc6`, note: `Knight to c6, defending e5.` },
        { san: `Bb5`, note: `Bishop to b5: the Ruy Lopez.` }
      ]
    }
  },
  {
    id: `rules-values`,
    category: `rules`,
    title: `Piece values and fair trades`,
    summary: `A practical scale for comparing pieces — and why it is only a guide.`,
    level: `Beginner`,
    minutes: 4,
    tags: [`basics`, `material`, `trades`],
    body: [
      `A common scale gives a pawn 1 point, a knight or bishop about 3, a rook 5 and a queen 9. The king has no value because the game ends when he is checkmated. These numbers are a guide, not a law.`,
      `A bishop and a knight are usually worth about the same, but their value depends on the position. A rook on an open file can be worth more than a bishop trapped behind its own pawns. A queen can be strong or clumsy.`,
      `Before you trade, ask what the resulting position looks like. If you are ahead in material, trading pieces usually helps you. If you are behind, keep pieces on the board and create complications.`
    ],
    points: [
      `Pawn 1, knight/bishop 3, rook 5, queen 9.`,
      `Piece activity can be worth more than the scale suggests.`,
      `Trade pieces when ahead; avoid trades when behind.`
    ],
    diagram: { fen: START_FEN, caption: `Material is equal at the start. Every trade changes the balance.` }
  },
  {
    id: `rules-etiquette`,
    category: `rules`,
    title: `Touch-move, clocks and good habits`,
    summary: `The practical rules of over-the-board play and respectful online behaviour.`,
    level: `Beginner`,
    minutes: 4,
    tags: [`basics`, `etiquette`, `clocks`],
    body: [
      `In over-the-board chess, the <strong>touch-move</strong> rule applies: if you touch a piece deliberately, you must move it if a legal move exists. If you touch an opponent's piece, you must capture it if you can. Online, the board enforces legal moves for you, but the habit of thinking before you touch is still valuable.`,
      `Clocks add another layer. You must move before your time runs out; running out of time loses the game unless your opponent cannot possibly checkmate you. In rapid and blitz games, good time management is part of the skill.`,
      `Resign when the position is clearly lost, offer a draw only when the position justifies it, and do not distract your opponent. These habits make the game better for everyone.`
    ],
    points: [
      `Touch-move: a touched piece must be moved if possible.`,
      `Flag-fall loses unless the opponent cannot mate.`,
      `Respect your opponent and the game.`
    ],
    diagram: { fen: START_FEN, caption: `A fresh board: the game begins with a handshake in over-the-board play.` }
  }
];

const openings = [
  {
    id: `open-centre`,
    category: `openings`,
    title: `Fight for the centre with pawns`,
    summary: `Pawns stake the claim; pieces support it. The e4/d4 duo is the classic start.`,
    level: `Beginner`,
    minutes: 5,
    tags: [`centre`, `pawns`, `development`],
    body: [
      `The four central squares — e4, d4, e5 and d5 — are the most valuable real estate on the board. A pawn on e4 or d4 controls squares in the opponent's half and opens lines for your bishops and queen.`,
      `Pieces alone do not hold the centre well. A knight on f3 is useful, but a pawn on d4 gives it a base and takes space. The strongest classical setup is a pawn duo on e4 and d4, supported by developed pieces.`,
      `In the Italian line shown, White builds the duo with d4 after preparing it with c3. Black can exchange on d4, but then White recaptures with the c-pawn and keeps a strong pawn in the centre.`
    ],
    points: [
      `Central pawns control key squares and open lines.`,
      `Support the centre with pieces, not only pawns.`,
      `The e4/d4 duo is a reliable classical setup.`
    ],
    diagram: { fen: `r1bqk2r/pppp1ppp/2n2n2/8/2BPP3/5N2/PP1N1PPP/R2QK2R b KQkq - 0 8`, caption: `White has built a broad pawn centre on d4 and e4.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White takes the central square e4.` },
        { san: `e5`, note: `Black stakes the opposite claim.` },
        { san: `Nf3`, note: `A knight supports the centre and attacks e5.` },
        { san: `Nc6`, note: `Black defends e5.` },
        { san: `Bc4`, note: `The bishop aims at f7.` },
        { san: `Bc5`, note: `Black develops with a symmetrical plan.` },
        { san: `c3`, note: `White prepares d4 without allowing ...exd4 to isolate a pawn.` },
        { san: `Nf6`, note: `Black develops and attacks e4.` },
        { san: `d4`, note: `The pawn duo appears.` },
        { san: `exd4`, note: `Black challenges the centre.` },
        { san: `cxd4`, note: `White recaptures and keeps a strong pawn on d4.` },
        { san: `Bb4+`, note: `Black uses a check to gain time.` },
        { san: `Bd2`, note: `White blocks.` },
        { san: `Bxd2+`, note: `Black trades the bishop.` },
        { san: `Nbxd2`, note: `White recaptures with the knight and keeps the centre.` }
      ]
    }
  },
  {
    id: `open-develop`,
    category: `openings`,
    title: `Develop knights and bishops early`,
    summary: `Bring your minor pieces into the game before you start a fight.`,
    level: `Beginner`,
    minutes: 5,
    tags: [`development`, `knights`, `bishops`],
    body: [
      `A piece on its starting square does nothing. Development means moving knights and bishops to active squares, preferably squares that influence the centre. In most open games, both knights and both bishops should be developed within the first ten moves.`,
      `Knights usually come out before bishops. A knight on f3 or c3 controls central squares immediately; a bishop needs a clear diagonal. Developing knights first also keeps your options open for where the bishops belong.`,
      `Do not develop a piece to a square where it can be kicked away by a pawn. A bishop on g5 is active, but if ...h6 and ...g5 follow, it may lose time. Ask what your opponent can attack before you commit.`
    ],
    points: [
      `Develop all four minor pieces in the opening.`,
      `Knights before bishops is a useful default.`,
      `Avoid squares where a pawn can gain time by attacking you.`
    ],
    diagram: { fen: `r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 w - - 1 7`, caption: `Both sides have developed knights and bishops and castled.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `Central pawn.` },
        { san: `e5`, note: `Black responds in kind.` },
        { san: `Nf3`, note: `Knight before bishop.` },
        { san: `Nc6`, note: `Black develops a knight.` },
        { san: `Bc4`, note: `Now the bishop takes a diagonal.` },
        { san: `Bc5`, note: `Black mirrors.` },
        { san: `Nc3`, note: `White's second knight enters.` },
        { san: `Nf6`, note: `Black's second knight enters.` },
        { san: `d3`, note: `A modest pawn move that supports e4.` },
        { san: `d6`, note: `Black supports e5.` },
        { san: `O-O`, note: `White castles.` },
        { san: `O-O`, note: `Black castles. Both sides are developed.` }
      ]
    }
  },
  {
    id: `open-castle`,
    category: `openings`,
    title: `Castle early`,
    summary: `King safety is not optional. Castle before the centre opens.`,
    level: `Beginner`,
    minutes: 4,
    tags: [`king safety`, `castling`, `development`],
    body: [
      `The king is a liability in the centre. Castling moves him behind a pawn shield and brings a rook towards the middle. In open positions, delaying castling invites a quick attack down the central files.`,
      `Castle when it is safe and useful, not automatically on move four. Check three things: the squares between king and rook are empty, the king does not pass through check, and the pawn shield will not be immediately broken by a sacrifice.`,
      `In the line, both sides castle after developing their minor pieces. The game is balanced, and neither king is exposed.`
    ],
    points: [
      `Castle before the centre opens.`,
      `Check that the king does not pass through an attacked square.`,
      `Do not weaken the pawns in front of your castled king without a reason.`
    ],
    diagram: { fen: `r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 w - - 1 7`, caption: `Both kings are castled and the rooks are connected to the game.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White opens the centre.` },
        { san: `e5`, note: `Black does the same.` },
        { san: `Nf3`, note: `Develop.` },
        { san: `Nc6`, note: `Develop.` },
        { san: `Bc4`, note: `Bishop to an active diagonal.` },
        { san: `Bc5`, note: `Black's bishop takes the mirror diagonal.` },
        { san: `d3`, note: `White supports e4.` },
        { san: `Nf6`, note: `Black develops and attacks e4.` },
        { san: `O-O`, note: `White castles kingside.` },
        { san: `d6`, note: `Black solidifies e5.` },
        { san: `c3`, note: `White prepares a central advance.` },
        { san: `O-O`, note: `Black castles too.` }
      ]
    }
  },
  {
    id: `open-tempo`,
    category: `openings`,
    title: `Do not move the same piece twice`,
    summary: `Every extra move with one piece costs a move somewhere else.`,
    level: `Beginner`,
    minutes: 5,
    tags: [`tempo`, `development`, `mistakes`],
    body: [
      `In the opening, time is measured in <strong>tempi</strong>: one move by one piece. If you move the same knight three times while your opponent develops three different pieces, you are behind in development even if your knight looks active.`,
      `A common beginner mistake is an early knight sortie to d4. The knight looks strong, but White can simply take it, and after ...exd4 the black pawn is isolated and Black has spent two moves on a knight that no longer exists.`,
      `The line shows this idea. White develops calmly and castles while Black's knight is traded off. The lesson is not that every early sortie is bad; it is that you should count the cost in moves.`
    ],
    points: [
      `One piece moved repeatedly costs development.`,
      `Ask what your opponent can attack before you commit.`,
      `A temporary threat is not worth falling behind in development.`
    ],
    diagram: { fen: `r1bqkbnr/pppp1ppp/8/8/2BpP3/8/PPPP1PPP/RNBQ1RK1 b kq - 1 5`, caption: `Black's knight has gone, and White has castled. Black has work to do.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White takes the centre.` },
        { san: `e5`, note: `Black replies.` },
        { san: `Nf3`, note: `White develops.` },
        { san: `Nc6`, note: `Black develops.` },
        { san: `Bc4`, note: `White develops a bishop.` },
        { san: `Nd4`, note: `Black's knight jumps to d4, hoping to trade the bishop.` },
        { san: `Nxd4`, note: `White simply takes it.` },
        { san: `exd4`, note: `Black recaptures with a pawn, but the knight is gone.` },
        { san: `O-O`, note: `White castles and is comfortably developed.` }
      ]
    }
  },
  {
    id: `open-queen`,
    category: `openings`,
    title: `Do not bring the queen out too early`,
    summary: `The queen is powerful but easy to attack. Develop her after the minor pieces.`,
    level: `Beginner`,
    minutes: 5,
    tags: [`queen`, `development`, `tempo`],
    body: [
      `The queen is the most valuable piece. If she comes out early, every enemy knight and bishop can attack her and gain time by developing at the same time. A queen on h5 after 2.Qh5 looks aggressive, but ...Nc6 and ...g6 force her to move again.`,
      `Use the queen to support your pieces once they are developed. She belongs on open lines, behind rooks, or near the enemy king when the attack is ready. She should not be the first piece to cross the centre.`,
      `The line shows the point: White's early queen is pushed back, while Black develops naturally and gains space.`
    ],
    points: [
      `Early queen moves can be attacked by developing pieces.`,
      `Develop knights and bishops before the queen.`,
      `A queen is strongest when she supports a ready attack.`
    ],
    diagram: { fen: `r1bqkb1r/pppp1p1p/2n2np1/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 2 5`, caption: `White's queen has moved three times; Black has developed two pieces and gained space.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White opens the centre.` },
        { san: `e5`, note: `Black replies.` },
        { san: `Qh5`, note: `The early queen sortie, eyeing f7.` },
        { san: `Nc6`, note: `Black develops and defends e5.` },
        { san: `Bc4`, note: `White adds a second attacker to f7.` },
        { san: `g6`, note: `Black kicks the queen and prepares to develop the bishop.` },
        { san: `Qf3`, note: `The queen moves again.` },
        { san: `Nf6`, note: `Black develops and attacks e4. Black is comfortable.` }
      ]
    }
  },
  {
    id: `open-pawn-structure`,
    category: `openings`,
    title: `Choose a pawn structure you understand`,
    summary: `The pawns decide where the game will be played. Pick a plan that fits them.`,
    level: `Intermediate`,
    minutes: 6,
    tags: [`pawn structure`, `plans`, `QGD`],
    body: [
      `Pawns are the skeleton of the position. They decide which squares are weak, which files will open and where your pieces belong. A player who understands the structure can find a plan even without memorising moves.`,
      `In the Queen's Gambit Declined, White often plays cxd5 and then builds a small centre with e3 and Bd3. Black gets a solid pawn on d5 and a slightly cramped game. White's plan is to use the e4 break; Black's plan is to free the position with ...c5 or ...e5.`,
      `Do not choose an opening only because it is popular. Choose structures you enjoy and can explain. A simple, well-understood structure is worth more than a sharp line you forget by move ten.`
    ],
    points: [
      `Pawn structure determines the plan.`,
      `Know the typical pawn breaks for both sides.`,
      `Play structures you can explain, not just memorise.`
    ],
    diagram: { fen: `rnbq1rk1/p1p1bpp1/1p2pn1p/3p4/2PP3B/2N1PN2/PP3PPP/R2QKB1R w KQ - 0 8`, caption: `A Queen's Gambit Declined structure: White has more space, Black is solid.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `d4`, note: `White takes the centre with the queen's pawn.` },
        { san: `d5`, note: `Black blocks and stakes a claim.` },
        { san: `c4`, note: `The Queen's Gambit: White challenges d5.` },
        { san: `e6`, note: `Black declines the pawn and keeps the centre solid.` },
        { san: `Nc3`, note: `White develops and pressures d5.` },
        { san: `Nf6`, note: `Black develops.` },
        { san: `Bg5`, note: `The bishop pins the knight to the queen.` },
        { san: `Be7`, note: `Black breaks the pin.` },
        { san: `e3`, note: `White supports d4 and prepares Bd3.` },
        { san: `O-O`, note: `Black castles.` },
        { san: `Nf3`, note: `White completes development.` },
        { san: `h6`, note: `Black questions the bishop.` },
        { san: `Bh4`, note: `White keeps the pin.` },
        { san: `b6`, note: `Black prepares ...Bb7 and a solid setup.` }
      ]
    }
  },
  {
    id: `open-ruy`,
    category: `openings`,
    title: `Pressure a weakness: the Ruy Lopez`,
    summary: `A model opening plan: develop, castle, then increase the pressure.`,
    level: `Intermediate`,
    minutes: 6,
    tags: [`Ruy Lopez`, `pressure`, `plans`],
    body: [
      `The Ruy Lopez begins 1.e4 e5 2.Nf3 Nc6 3.Bb5. The bishop attacks the knight that defends e5. White does not win a pawn immediately; the point is long-term pressure on Black's centre.`,
      `Black usually plays ...a6 and ...Nf6, and White castles and builds with Re1, c3 and d4. The fight is about whether Black can free the position with ...d5 or ...exd4 at the right moment.`,
      `This opening teaches a key habit: do not look for a knockout in the first ten moves. Develop, castle, and improve your pieces until the opponent has a real weakness.`
    ],
    points: [
      `The Ruy Lopez pressures e5 indirectly.`,
      `White often builds with c3, d4 and Re1.`,
      `Long-term pressure is a plan, not a trick.`
    ],
    diagram: { fen: `r1bq1rk1/2p1bppp/p1np1n2/1p2p3/4P3/1BP2N1P/PP1P1PP1/RNBQR1K1 b - - 0 9`, caption: `A main-line Ruy Lopez: White has castled and built pressure on the centre.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White takes the centre.` },
        { san: `e5`, note: `Black replies.` },
        { san: `Nf3`, note: `White attacks e5.` },
        { san: `Nc6`, note: `Black defends e5.` },
        { san: `Bb5`, note: `The Ruy Lopez: the bishop pressures the defender of e5.` },
        { san: `a6`, note: `Black asks the bishop a question.` },
        { san: `Ba4`, note: `White keeps the pin.` },
        { san: `Nf6`, note: `Black develops and attacks e4.` },
        { san: `O-O`, note: `White castles.` },
        { san: `Be7`, note: `Black develops.` },
        { san: `Re1`, note: `White supports e4 and prepares the central build-up.` },
        { san: `b5`, note: `Black gains space on the queenside.` },
        { san: `Bb3`, note: `White keeps the bishop on the a2–g8 diagonal.` },
        { san: `d6`, note: `Black solidifies e5.` },
        { san: `c3`, note: `White prepares d4.` },
        { san: `O-O`, note: `Black castles.` },
        { san: `h3`, note: `White makes luft and prepares a slow build-up.` }
      ]
    }
  },
  {
    id: `open-space`,
    category: `openings`,
    title: `Use space without overextending`,
    summary: `Space is an advantage only when your pieces can use it.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`space`, `French Defence`, `pawn chains`],
    body: [
      `Space means your pieces have more squares to move to and your opponent has fewer. A pawn chain such as e5/d4/c3 in the French Defence gives White room on the kingside and a target on d4 for Black to attack.`,
      `Space can become a weakness. If you push pawns too far without support, they become targets. The French chain is strong because the pawns defend each other and the pieces can work behind them.`,
      `Black's standard plan is to attack the base of the chain with ...c5 and ...Qb6. White's plan is to defend d4, prepare f4 or use the kingside. Both plans follow directly from the structure.`
    ],
    points: [
      `Space gives your pieces more squares.`,
      `A pawn chain is strong when it is supported.`,
      `Attack the base of a chain, not its tip.`
    ],
    diagram: { fen: `r1b1kbnr/pp3ppp/1qn1p3/2ppP3/3P4/P1P2N2/1P3PPP/RNBQKB1R b KQkq - 0 6`, caption: `The French chain: White has space, Black attacks d4.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White opens with the king's pawn.` },
        { san: `e6`, note: `The French Defence.` },
        { san: `d4`, note: `White builds a broad centre.` },
        { san: `d5`, note: `Black challenges e4.` },
        { san: `e5`, note: `White closes the centre and gains space.` },
        { san: `c5`, note: `Black attacks the base of the chain on d4.` },
        { san: `c3`, note: `White supports d4.` },
        { san: `Nc6`, note: `Black adds pressure.` },
        { san: `Nf3`, note: `White develops.` },
        { san: `Qb6`, note: `Black attacks d4 again.` },
        { san: `a3`, note: `White prepares b4 and keeps the chain intact.` }
      ]
    }
  }
];

const middlegame = [
  {
    id: `mid-activity`,
    category: `middlegame`,
    title: `Piece activity beats material counting`,
    summary: `A well-placed piece can be worth more than its point value.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`activity`, `pieces`, `plans`],
    body: [
      `In the middlegame, the question is not only "how many pieces do I have?" but "how many squares does each piece control?" A rook on an open file, a bishop on a long diagonal and a knight on an outpost can dominate pieces that are technically equal in value.`,
      `Improve your worst piece first. If your bishop is blocked by your own pawns, find a way to open a diagonal or trade it for a better bishop. If your rook has no open file, ask which file is likely to open and prepare to occupy it.`,
      `The Italian position shown is balanced, but both sides have clear plans: White can play Re1 and d4, Black can play ...Re8 and ...d5. The side that activates first usually gets the initiative.`
    ],
    points: [
      `Ask what each piece can do, not only what it is worth.`,
      `Improve your least active piece.`,
      `Prepare the files and diagonals your pieces need.`
    ],
    diagram: { fen: `r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 w - - 1 7`, caption: `A balanced Italian position: both sides have active pieces and clear plans.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White takes the centre.` },
        { san: `e5`, note: `Black replies.` },
        { san: `Nf3`, note: `Develop.` },
        { san: `Nc6`, note: `Develop.` },
        { san: `Bc4`, note: `Bishop to an active diagonal.` },
        { san: `Bc5`, note: `Black mirrors.` },
        { san: `d3`, note: `White supports e4.` },
        { san: `Nf6`, note: `Black develops.` },
        { san: `O-O`, note: `White castles.` },
        { san: `d6`, note: `Black solidifies.` },
        { san: `c3`, note: `White prepares d4.` },
        { san: `O-O`, note: `Black castles.` }
      ]
    }
  },
  {
    id: `mid-open-files`,
    category: `middlegame`,
    title: `Rooks belong on open files`,
    summary: `Find the file that will open and put your rook there first.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`rooks`, `open files`, `planning`],
    body: [
      `A rook is a long-range piece, but it needs a clear line. An open file has no pawns on it; a half-open file has no friendly pawns. Both are roads into the opponent's position.`,
      `Do not wait for the file to open before you think about it. Count the pawns that can be traded on each file, then place your rooks on the files most likely to open. Doubling rooks increases the pressure.`,
      `In the line, White plays cxd5 and later places a rook on the c-file or e-file. Black's structure is solid, but White's rooks have clear targets.`
    ],
    points: [
      `Open files are roads for rooks.`,
      `Predict which file will open and occupy it early.`,
      `Doubling rooks adds pressure.`
    ],
    diagram: { fen: `r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P4/2NBPN2/PP3PPP/R1BQ1RK1 w - - 0 1`, caption: `White can contest the c- and e-files; Black's rooks are still passive.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `d4`, note: `White takes the centre.` },
        { san: `d5`, note: `Black blocks.` },
        { san: `c4`, note: `White challenges d5.` },
        { san: `e6`, note: `Black keeps the centre solid.` },
        { san: `Nc3`, note: `White develops.` },
        { san: `Nf6`, note: `Black develops.` },
        { san: `cxd5`, note: `White opens the c-file.` },
        { san: `exd5`, note: `Black recaptures.` },
        { san: `Bg5`, note: `White develops with a pin.` },
        { san: `Be7`, note: `Black breaks the pin.` },
        { san: `e3`, note: `White supports d4.` },
        { san: `c6`, note: `Black solidifies d5.` },
        { san: `Bd3`, note: `White points at h7.` },
        { san: `Nbd7`, note: `Black develops.` },
        { san: `Qc2`, note: `White prepares to double on the c-file.` },
        { san: `O-O`, note: `Black castles.` },
        { san: `Nf3`, note: `White completes development.` },
        { san: `Re8`, note: `Black contests the e-file.` },
        { san: `O-O`, note: `White castles and the rooks are ready.` }
      ]
    }
  },
  {
    id: `mid-outpost`,
    category: `middlegame`,
    title: `Build an outpost for a knight`,
    summary: `A protected square in enemy territory can make a knight dominant.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`outposts`, `knights`, `weak squares`],
    body: [
      `An <strong>outpost</strong> is a square in or near the opponent's half where your piece cannot be attacked by an enemy pawn. A knight on an outpost is especially strong because it controls many central squares and cannot be kicked away.`,
      `To create an outpost, look for a hole in the opponent's pawn structure. A square is a hole if no enemy pawn can ever control it. Then support the square with a pawn or piece and bring the knight there.`,
      `In the Nimzo-Indian structure shown, White has a strong centre and Black has a bishop on b4. The fight is often about whether White can establish a knight on e5 or d4, and whether Black can trade it off.`
    ],
    points: [
      `An outpost cannot be attacked by an enemy pawn.`,
      `Support the outpost before you occupy it.`,
      `A knight on an outpost can dominate the position.`
    ],
    diagram: { fen: `r1bq1rk1/pp3ppp/2n1pn2/2pp4/1bPP4/2NBPN2/PP3PPP/R1BQ1RK1 w - - 2 8`, caption: `A Nimzo-Indian structure: the central squares are the battleground.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `d4`, note: `White takes the centre.` },
        { san: `Nf6`, note: `Black develops.` },
        { san: `c4`, note: `White gains space.` },
        { san: `e6`, note: `Black prepares to develop the bishop.` },
        { san: `Nc3`, note: `White develops.` },
        { san: `Bb4`, note: `The Nimzo-Indian: the bishop pins the knight.` },
        { san: `e3`, note: `White prepares to develop the bishop.` },
        { san: `O-O`, note: `Black castles.` },
        { san: `Bd3`, note: `White develops and eyes h7.` },
        { san: `d5`, note: `Black challenges the centre.` },
        { san: `Nf3`, note: `White develops.` },
        { san: `c5`, note: `Black attacks d4.` },
        { san: `O-O`, note: `White castles.` },
        { san: `Nc6`, note: `Black develops and increases the pressure.` }
      ]
    }
  },
  {
    id: `mid-pawn-breaks`,
    category: `middlegame`,
    title: `Find the pawn break`,
    summary: `A pawn break changes the structure and creates lines for your pieces.`,
    level: `Intermediate`,
    minutes: 6,
    tags: [`pawn breaks`, `structure`, `plans`],
    body: [
      `A <strong>pawn break</strong> is a pawn move that challenges the opponent's structure and opens lines. It is the main way to convert a static advantage into an active one.`,
      `In the French structure, White's chain on e5/d4/c3 is strong but can become rigid. White's typical break is f4–f5, attacking the kingside. Black's break is ...c5, hitting the base on d4.`,
      `Before you push a break, check that the resulting lines help your pieces. A break that opens a file for your opponent's rook is not an achievement. The best break creates a target or a route for your own pieces.`
    ],
    points: [
      `A pawn break challenges the structure.`,
      `Check who benefits from the lines it opens.`,
      `Prepare the break with pieces, not only pawns.`
    ],
    diagram: { fen: `r1b1kbnr/pp3ppp/1qn1p3/2ppP3/3P4/P1P2N2/1P3PPP/RNBQKB1R b KQkq - 0 6`, caption: `Black's ...c5 break attacks the base of White's chain.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White opens.` },
        { san: `e6`, note: `French Defence.` },
        { san: `d4`, note: `White builds.` },
        { san: `d5`, note: `Black challenges.` },
        { san: `e5`, note: `White closes the centre.` },
        { san: `c5`, note: `The key break against d4.` },
        { san: `c3`, note: `White supports the base.` },
        { san: `Nc6`, note: `Black adds pressure.` },
        { san: `Nf3`, note: `White develops.` },
        { san: `Qb6`, note: `Black attacks d4 again.` },
        { san: `a3`, note: `White prepares b4 and keeps the chain.` }
      ]
    }
  },
  {
    id: `mid-exchange`,
    category: `middlegame`,
    title: `Trade with a purpose`,
    summary: `Every exchange changes the position. Know what you gain before you take.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`exchanges`, `material`, `endgame`],
    body: [
      `A trade is not neutral. It removes pieces, changes the pawn structure and often decides which endgame you reach. Trade when the resulting position favours you; avoid trades when your opponent benefits.`,
      `If you are ahead in material, trade pieces, not pawns. A queen and rook are easier to convert than a crowd of pawns. If you are attacking, keep the pieces that attack and trade the defenders.`,
      `The Ruy Lopez Exchange variation shows a structural trade: White takes on c6 and Black recaptures with the d-pawn, creating doubled c-pawns. White accepts a slightly awkward structure to damage Black's pawns and reach a favourable endgame.`
    ],
    points: [
      `Trade pieces when ahead in material.`,
      `Trade defenders when attacking.`,
      `Consider the endgame before you exchange.`
    ],
    diagram: { fen: `r1bqkbnr/1pp2ppp/p1p5/4p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 5`, caption: `After 4.Bxc6 dxc6: Black has doubled c-pawns, but the bishop pair is gone.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White opens.` },
        { san: `e5`, note: `Black replies.` },
        { san: `Nf3`, note: `White develops.` },
        { san: `Nc6`, note: `Black develops.` },
        { san: `Bb5`, note: `The Ruy Lopez.` },
        { san: `a6`, note: `Black questions the bishop.` },
        { san: `Bxc6`, note: `White trades bishop for knight.` },
        { san: `dxc6`, note: `Black recaptures with the d-pawn and accepts doubled c-pawns.` }
      ]
    }
  },
  {
    id: `mid-king-attack`,
    category: `middlegame`,
    title: `Attack the castled king`,
    summary: `Open a line, bring more attackers than defenders, and calculate the finish.`,
    level: `Advanced`,
    minutes: 6,
    tags: [`king safety`, `attack`, `calculation`],
    body: [
      `An attack on a castled king needs three things: an open or half-open line, more attackers than defenders near the king, and a concrete target such as h7, g7 or f7. Without all three, the attack usually fizzles.`,
      `The safest way to open a line is a pawn break such as h4–h5 or f4–f5. A sacrifice on h7 or g7 can work, but only if you have calculated the follow-up. Do not sacrifice "because it looks aggressive".`,
      `In the Italian position, White's bishop on c4 and knight on f3 already eye f7 and h7. A typical plan is Re1, d4 and e5, or a kingside pawn storm with h4–h5. Black must decide whether to counter in the centre or defend.`
    ],
    points: [
      `Count attackers and defenders before you attack.`,
      `Open a line with a pawn break or a sacrifice.`,
      `Calculate the king's escape squares, not just the first check.`
    ],
    diagram: { fen: `r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 w - - 1 7`, caption: `Both kings are castled. White's pieces point at the kingside; Black must defend.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White opens.` },
        { san: `e5`, note: `Black replies.` },
        { san: `Nf3`, note: `White develops.` },
        { san: `Nc6`, note: `Black develops.` },
        { san: `Bc4`, note: `The bishop eyes f7.` },
        { san: `Bc5`, note: `Black mirrors.` },
        { san: `d3`, note: `White supports e4.` },
        { san: `Nf6`, note: `Black develops.` },
        { san: `O-O`, note: `White castles.` },
        { san: `d6`, note: `Black solidifies.` },
        { san: `c3`, note: `White prepares d4.` },
        { san: `O-O`, note: `Black castles. The attacking plans begin.` }
      ]
    }
  },
  {
    id: `mid-weak-squares`,
    category: `middlegame`,
    title: `Weak squares and colour complexes`,
    summary: `Squares that no pawn can defend become permanent homes for pieces.`,
    level: `Advanced`,
    minutes: 6,
    tags: [`weak squares`, `colour complexes`, `positional`],
    body: [
      `A <strong>weak square</strong> is a square that cannot be defended by a pawn. If a knight or bishop occupies it, it can be very hard to remove. A <strong>colour complex</strong> is a group of weak squares of the same colour, often caused by trading the bishop that controlled that colour.`,
      `When you trade a bishop, look at the squares it controlled. If you give up the dark-squared bishop, your dark squares may become weak. This is why the bishop pair is valuable: two bishops cover both colour complexes.`,
      `In the Queen's Gambit structure, White's dark-squared bishop is active on g5/h4, while Black's light-squared bishop is often blocked by its own pawns. The fight is about which bishop can find a good diagonal.`
    ],
    points: [
      `A weak square cannot be defended by a pawn.`,
      `Trading a bishop can weaken a whole colour complex.`,
      `Occupy weak squares with pieces, especially knights.`
    ],
    diagram: { fen: `rnbq1rk1/p1p1bpp1/1p2pn1p/3p4/2PP3B/2N1PN2/PP3PPP/R2QKB1R w KQ - 0 8`, caption: `White's bishop on h4 controls dark squares; Black's light bishop is still passive.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `d4`, note: `White takes the centre.` },
        { san: `d5`, note: `Black blocks.` },
        { san: `c4`, note: `White challenges d5.` },
        { san: `e6`, note: `Black keeps the centre solid.` },
        { san: `Nc3`, note: `White develops.` },
        { san: `Nf6`, note: `Black develops.` },
        { san: `Bg5`, note: `White pins the knight.` },
        { san: `Be7`, note: `Black breaks the pin.` },
        { san: `e3`, note: `White supports d4.` },
        { san: `O-O`, note: `Black castles.` },
        { san: `Nf3`, note: `White develops.` },
        { san: `h6`, note: `Black questions the bishop.` },
        { san: `Bh4`, note: `White keeps the bishop on the h4–d8 diagonal.` },
        { san: `b6`, note: `Black prepares ...Bb7.` }
      ]
    }
  },
  {
    id: `mid-prophylaxis`,
    category: `middlegame`,
    title: `Prophylaxis: stop their plan first`,
    summary: `Sometimes the best move prevents your opponent's idea instead of starting your own.`,
    level: `Advanced`,
    minutes: 5,
    tags: [`prophylaxis`, `plans`, `defence`],
    body: [
      `Prophylaxis means seeing what your opponent wants and preventing it. If Black is preparing ...f5 on the kingside, a quiet move such as h3 or a rook transfer can take the sting out of it.`,
      `Strong players constantly ask: "What would my opponent play if it were their turn?" If the answer is dangerous, consider stopping it before you continue your own plan.`,
      `In the King's Indian structure, Black's main plan is ...f5, supported by ...e5 and a kingside build-up. White's plan is often c5 or a queenside attack. The side that executes first usually wins the race.`
    ],
    points: [
      `Ask what your opponent wants to do next.`,
      `Prevent the most dangerous idea before it starts.`,
      `Prophylaxis is active defence, not passivity.`
    ],
    diagram: { fen: `r1bq1rk1/pp2ppbp/2np1np1/8/2PPP3/2N2N2/PP2BPPP/R1BQ1RK1 w - - 0 8`, caption: `A King's Indian structure: Black prepares ...f5, White prepares c5.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `d4`, note: `White takes the centre.` },
        { san: `Nf6`, note: `Black develops.` },
        { san: `c4`, note: `White gains space.` },
        { san: `g6`, note: `Black prepares the fianchetto.` },
        { san: `Nc3`, note: `White develops.` },
        { san: `Bg7`, note: `The bishop takes the long diagonal.` },
        { san: `e4`, note: `White builds a broad centre.` },
        { san: `d6`, note: `Black prepares ...e5.` },
        { san: `Nf3`, note: `White develops.` },
        { san: `O-O`, note: `Black castles.` },
        { san: `Be2`, note: `White develops.` },
        { san: `e5`, note: `Black challenges the centre.` },
        { san: `O-O`, note: `White castles.` },
        { san: `Nc6`, note: `Black develops.` },
        { san: `d5`, note: `White closes the centre.` },
        { san: `Ne7`, note: `Black prepares ...f5.` }
      ]
    }
  }
];

const endgames = [
  {
    id: `end-queen-mate`,
    category: `endgames`,
    title: `King and queen checkmate`,
    summary: `The basic technique: drive the king to the edge, then bring your king close.`,
    level: `Beginner`,
    minutes: 5,
    tags: [`basic mates`, `queen`, `technique`],
    body: [
      `A queen and king can force checkmate against a lone king. The method is simple but needs care: use the queen to cut off squares, drive the enemy king to the edge, then bring your own king close to support the final blow.`,
      `The danger is stalemate. When the enemy king is on the edge and has no moves, make sure he is in check before you deliver the final move. A queen a knight's move away from the king is a safe way to restrict him without stalemating.`,
      `In the diagram, White's king on g6 protects the queen on g7. The move <strong>Qg7#</strong> covers h8, h7 and g8, and the black king cannot capture the queen because White's king defends it.`
    ],
    points: [
      `Drive the lone king to the edge.`,
      `Bring your king close before the final mate.`,
      `Watch for stalemate when the king has no moves.`
    ],
    diagram: { fen: `7k/8/6K1/8/8/8/1Q6/8 w - - 0 1`, caption: `White mates with Qg7#.` },
    line: {
      startFen: `7k/8/6K1/8/8/8/1Q6/8 w - - 0 1`,
      moves: [{ san: `Qg7#`, note: `The queen covers g8, h7 and h8; the white king protects her.` }]
    }
  },
  {
    id: `end-rook-mate`,
    category: `endgames`,
    title: `King and rook checkmate`,
    summary: `Use the rook to cut the king off, then take the opposition with your king.`,
    level: `Beginner`,
    minutes: 6,
    tags: [`basic mates`, `rook`, `technique`],
    body: [
      `King and rook against a lone king is a forced win, but it takes more moves than the queen mate. The rook cuts off the enemy king along a rank or file; your king takes the opposition and pushes the defender to the edge.`,
      `A useful pattern is the <strong>ladder</strong>: one rook controls the seventh rank, the other delivers mate on the eighth. With a single rook, use your king to cover the escape squares and deliver the final check on the edge.`,
      `In the diagram, White's king on g6 covers g7 and h7, and the rook swings to a8. The black king is trapped on h8 and has no escape.`
    ],
    points: [
      `Cut the king off with the rook.`,
      `Use your king to take the opposition.`,
      `Deliver the final check on the edge of the board.`
    ],
    diagram: { fen: `7k/8/6K1/8/8/8/8/R7 w - - 0 1`, caption: `White mates with Ra8#.` },
    line: {
      startFen: `7k/8/6K1/8/8/8/8/R7 w - - 0 1`,
      moves: [{ san: `Ra8#`, note: `The rook covers the eighth rank; the king covers g7 and h7.` }]
    }
  },
  {
    id: `end-opposition`,
    category: `endgames`,
    title: `King and pawn: opposition and key squares`,
    summary: `The king must lead. Opposition decides who has to give way.`,
    level: `Intermediate`,
    minutes: 6,
    tags: [`pawn endgames`, `opposition`, `key squares`],
    body: [
      `In king and pawn endgames, the king is the most important piece. A pawn cannot promote without the king's support. The side whose king reaches the key squares in front of the pawn usually wins.`,
      `<strong>Opposition</strong> means the two kings face each other with one square between them, and the side to move must give way. If you can take the opposition, you can often force your king forward and win.`,
      `In the diagram, White's king on d3 and pawn on e4 face Black's king on d6. White wants to reach e5 or f5 and support the pawn. Black wants to hold the opposition and prevent the king from advancing.`
    ],
    points: [
      `The king must lead the pawn.`,
      `Opposition forces the enemy king to give way.`,
      `Know the key squares in front of the pawn.`
    ],
    diagram: { fen: `8/8/3k4/8/4P3/3K4/8/8 w - - 0 1`, caption: `White to move: the king must find a way to support the e-pawn.` }
  },
  {
    id: `end-lucena`,
    category: `endgames`,
    title: `The Lucena position`,
    summary: `The most important winning rook endgame: build a bridge and promote.`,
    level: `Advanced`,
    minutes: 7,
    tags: [`rook endgames`, `Lucena`, `technique`],
    body: [
      `The Lucena position is the standard winning method in rook and pawn endgames. White has a pawn on the seventh rank and a rook, but the enemy king blocks the pawn and the enemy rook checks from behind.`,
      `The winning idea is the <strong>bridge</strong>. White uses the rook to shield the king from checks, then walks the king out and promotes. The rook often goes to the fourth rank to build that shelter.`,
      `In the diagram, White's king is on b8, the pawn on b7 and the rook on c1; Black's king is on d8 and the rook on a2. White must first stop the checks, then free the king.`
    ],
    points: [
      `The Lucena position is a forced win.`,
      `Build a bridge with the rook to block checks.`,
      `Free the king, then promote the pawn.`
    ],
    diagram: { fen: `1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1`, caption: `The Lucena position: White wins by building a bridge.` }
  },
  {
    id: `end-philidor`,
    category: `endgames`,
    title: `The Philidor position`,
    summary: `The standard drawing method: keep the rook on the third rank.`,
    level: `Advanced`,
    minutes: 6,
    tags: [`rook endgames`, `Philidor`, `defence`],
    body: [
      `The Philidor position is the most important drawing method in rook and pawn endgames. The defender keeps the rook on the third rank, preventing the enemy king from advancing. When the pawn advances, the rook checks from behind.`,
      `The key is not to trade rooks. If the attacker offers a rook trade, the defender must avoid it unless the resulting pawn endgame is drawn. The rook must stay active enough to give checks.`,
      `In the diagram, Black's king is on e8, White's king on e6 and pawn on e5. Black's rook on h1 is ready to swing to h6 and give checks from behind.`
    ],
    points: [
      `Keep the rook on the third rank.`,
      `Do not trade rooks if the pawn endgame is lost.`,
      `Check from behind when the pawn advances.`
    ],
    diagram: { fen: `4k3/8/4K3/4P3/8/8/8/7r b - - 0 1`, caption: `The Philidor position: Black draws with the third-rank defence.` },
    line: {
      startFen: `4k3/8/4K3/4P3/8/8/8/7r b - - 0 1`,
      moves: [{ san: `Rh6+`, note: `The rook takes the third rank and checks. White cannot make progress without allowing more checks.` }]
    }
  },
  {
    id: `end-rook-pawn`,
    category: `endgames`,
    title: `Put the rook behind the passed pawn`,
    summary: `A passed pawn is strongest when a rook supports it from behind.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`rook endgames`, `passed pawns`, `technique`],
    body: [
      `In rook endgames, the rook belongs <strong>behind</strong> the passed pawn — yours or your opponent's. Behind your own pawn, the rook supports its advance and has room to manoeuvre. Behind the enemy pawn, the rook attacks it and stops it from advancing.`,
      `A rook in front of a passed pawn is passive: it blocks the pawn and has fewer squares. If you have to choose, put the rook behind the pawn, even if it means giving up a file.`,
      `In the diagram, Black's rook on d8 is behind the passed d4 pawn. The rook supports the pawn's advance and controls the d-file.`
    ],
    points: [
      `Rooks belong behind passed pawns.`,
      `A rook in front of a pawn is passive.`,
      `Support the pawn's advance from behind.`
    ],
    diagram: { fen: `3r2k1/8/8/8/3p4/8/8/4K3 b - - 0 1`, caption: `Black's rook stands behind the passed d-pawn.` }
  },
  {
    id: `end-outside-pawn`,
    category: `endgames`,
    title: `The outside passed pawn`,
    summary: `A distant passed pawn drags the enemy king away from the main battlefield.`,
    level: `Advanced`,
    minutes: 5,
    tags: [`pawn endgames`, `passed pawns`, `strategy`],
    body: [
      `An <strong>outside passed pawn</strong> is a passed pawn far from the main group of pawns, usually on the a- or h-file. Its value is not only promotion: it can lure the enemy king away, leaving your king free to win pawns on the other side.`,
      `In king and pawn endgames, the outside passed pawn is often decisive. The defender must choose between stopping the pawn and defending the kingside. Whichever choice he makes, the attacker advances on the other wing.`,
      `In the diagram, White's b-pawn is the outside passer. White's king can use the distraction to approach the kingside pawns.`
    ],
    points: [
      `An outside passed pawn stretches the defence.`,
      `Use it to lure the enemy king away.`,
      `The attacker wins on the other wing.`
    ],
    diagram: { fen: `8/5p1p/8/8/8/8/1P3P1P/5K1k w - - 0 1`, caption: `White has an outside passed pawn on b2.` }
  },
  {
    id: `end-bishop-knight`,
    category: `endgames`,
    title: `Bishop or knight in the endgame`,
    summary: `Bishops like open positions; knights like closed ones and fixed pawns.`,
    level: `Advanced`,
    minutes: 5,
    tags: [`minor pieces`, `endgames`, `evaluation`],
    body: [
      `In the endgame, the bishop and knight have different characters. A bishop is fast on an open board and can attack both wings at once. A knight is stronger in closed positions, where it can hop over pawns and occupy outposts.`,
      `Bishops need open diagonals. If your pawns are fixed on the same colour as your bishop, it becomes a "bad bishop" — a piece behind its own pawns. Knights need stable squares; they are poor at stopping passed pawns from a distance.`,
      `In the diagram, the bishop on c1 has a long diagonal if the pawns move, while the knight on f1 needs a central outpost. The evaluation depends on the pawn structure, not just the pieces.`
    ],
    points: [
      `Bishops prefer open positions and long diagonals.`,
      `Knights prefer closed positions and outposts.`,
      `Avoid pawns fixed on your bishop's colour.`
    ],
    diagram: { fen: `8/8/4k3/8/8/4K3/8/2B2N2 w - - 0 1`, caption: `Bishop and knight: their value depends on the pawn structure.` }
  },
  {
    id: `end-zugzwang`,
    category: `endgames`,
    title: `Zugzwang`,
    summary: `Sometimes having to move is the problem. Force the opponent to weaken.`,
    level: `Advanced`,
    minutes: 5,
    tags: [`zugzwang`, `pawn endgames`, `technique`],
    body: [
      `<strong>Zugzwang</strong> means a player is forced to move and every move makes the position worse. It is most common in king and pawn endgames, where a single king move can lose the opposition or allow a pawn to advance.`,
      `To create zugzwang, improve your position until your opponent has only losing moves. The classic method is to take the opposition and force the enemy king to step aside.`,
      `In the diagram, Black is to move. White's king on e3 and pawn on e4 control the key squares. Black must give way, and White's king can advance.`
    ],
    points: [
      `Zugzwang means every move is bad.`,
      `It is common in king and pawn endgames.`,
      `Take the opposition to force the enemy king back.`
    ],
    diagram: { fen: `8/8/4k3/8/4P3/4K3/8/8 b - - 0 1`, caption: `Black to move: the king must give way.` }
  }
];

const tactics = [
  {
    id: `tac-fork`,
    category: `tactics`,
    title: `The knight fork`,
    summary: `One knight attacks two targets at once. The king is the perfect first target.`,
    level: `Beginner`,
    minutes: 5,
    tags: [`fork`, `knight`, `tactics`],
    body: [
      `A <strong>fork</strong> is one piece attacking two or more enemy pieces at the same time. A knight fork is especially dangerous because the knight's L-shaped jump is hard to see and cannot be blocked.`,
      `The strongest fork usually includes a check. If the knight checks the king and also attacks the queen, the opponent must answer the check first, and then you take the queen.`,
      `In the diagram, White's knight on f5 jumps to e7. The knight checks the king on g8 and attacks the queen on c6. Black must move the king, and White captures the queen next.`
    ],
    points: [
      `A fork attacks two targets with one piece.`,
      `A check in the fork forces the opponent to respond.`,
      `Knights are the most common forking piece.`
    ],
    diagram: { fen: `6k1/5ppp/2q5/5N2/8/8/5PPP/6K1 w - - 0 1`, caption: `White to move: find the knight fork.` },
    line: {
      startFen: `6k1/5ppp/2q5/5N2/8/8/5PPP/6K1 w - - 0 1`,
      moves: [
        { san: `Ne7+`, note: `The knight checks the king on g8 and attacks the queen on c6.` },
        { san: `Kf8`, note: `Black must answer the check.` },
        { san: `Nxc6`, note: `White wins the queen.` }
      ]
    }
  },
  {
    id: `tac-queen-fork`,
    category: `tactics`,
    title: `The queen fork`,
    summary: `A queen check can attack a loose rook or piece on the other side of the board.`,
    level: `Beginner`,
    minutes: 5,
    tags: [`fork`, `queen`, `tactics`],
    body: [
      `The queen is the best forking piece because she can attack in eight directions. A queen check that also attacks a rook or an undefended piece is often decisive.`,
      `Look for loose pieces — pieces that are not defended. A queen can attack a king and a rook on the same move, and the opponent cannot save both.`,
      `In the diagram, White's queen on d4 checks the king on e8 with Qe5+ and eyes the rook on h8 along the diagonal. After the king moves, the queen takes the rook with check.`
    ],
    points: [
      `The queen can fork along ranks, files and diagonals.`,
      `Look for loose rooks and undefended pieces.`,
      `A check forces the opponent to deal with the king first.`
    ],
    diagram: { fen: `4k2r/5p1p/8/8/3Q4/8/5PPP/6K1 w - - 0 1`, caption: `White to move: the queen can fork the king and rook.` },
    line: {
      startFen: `4k2r/5p1p/8/8/3Q4/8/5PPP/6K1 w - - 0 1`,
      moves: [
        { san: `Qe5+`, note: `The queen checks the king on e8 and attacks the rook on h8 along the diagonal.` },
        { san: `Kd8`, note: `Black moves the king out of check.` },
        { san: `Qxh8+`, note: `White captures the rook with check and wins material.` }
      ]
    }
  },
  {
    id: `tac-pin`,
    category: `tactics`,
    title: `The pin`,
    summary: `A pinned piece cannot move without exposing something more valuable.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`pin`, `tactics`, `pieces`],
    body: [
      `A <strong>pin</strong> is an attack on a piece that cannot move because a more valuable piece stands behind it. If the king is behind the pinned piece, the pin is <strong>absolute</strong>: the piece may not legally move. If a queen or rook is behind it, the pin is <strong>relative</strong>: the piece can move, but at a cost.`,
      `Pins are powerful because they freeze a piece. You can then attack the pinned piece with pawns or pieces, or use the fact that it cannot defend a key square.`,
      `In the diagram, White's bishop on g5 pins the knight on f6 to the king on d8. The knight cannot move, and White can add pressure with e4–e5 or a knight on d5.`
    ],
    points: [
      `A pin restricts a piece by attacking something behind it.`,
      `An absolute pin is to the king and cannot be broken by moving.`,
      `Attack a pinned piece with pawns or pieces.`
    ],
    diagram: { fen: `3k4/8/5n2/6B1/8/8/8/4K3 w - - 0 1`, caption: `The knight on f6 is pinned to the king on d8.` }
  },
  {
    id: `tac-skewer`,
    category: `tactics`,
    title: `The skewer`,
    summary: `A reverse pin: attack the king first, then win the piece behind it.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`skewer`, `rook`, `tactics`],
    body: [
      `A <strong>skewer</strong> is like a pin in reverse. You attack a valuable piece — usually the king — and a less valuable piece stands behind it on the same line. The valuable piece must move, and then you capture the piece behind it.`,
      `Rooks, bishops and queens are the usual skewering pieces. Look for a king and a queen or rook on the same rank, file or diagonal, with no pieces between them.`,
      `In the diagram, White's rook swings to a1 and checks the king on a5. The black queen on a8 is trapped behind the king. After the king moves, White takes the queen.`
    ],
    points: [
      `A skewer attacks a valuable piece with another behind it.`,
      `The valuable piece must move, exposing the one behind.`,
      `Rooks, bishops and queens are the main skewering pieces.`
    ],
    diagram: { fen: `q7/8/8/k7/8/8/6PP/1R4K1 w - - 0 1`, caption: `White to move: the rook can skewer the king and queen.` },
    line: {
      startFen: `q7/8/8/k7/8/8/6PP/1R4K1 w - - 0 1`,
      moves: [
        { san: `Ra1+`, note: `The rook checks the king on a5 along the a-file.` },
        { san: `Kb4`, note: `The king must move; the queen on a8 is still behind it.` },
        { san: `Rxa8`, note: `White wins the queen.` }
      ]
    }
  },
  {
    id: `tac-discovered`,
    category: `tactics`,
    title: `Discovered attack and discovered check`,
    summary: `Move one piece and let the piece behind it do the damage.`,
    level: `Intermediate`,
    minutes: 6,
    tags: [`discovered attack`, `discovered check`, `tactics`],
    body: [
      `A <strong>discovered attack</strong> happens when you move a piece and reveal an attack from a piece behind it. If the revealed attack is a check, it is a <strong>discovered check</strong>. The moving piece is free to create a second threat because the opponent must answer the check.`,
      `Discovered checks are especially strong: the opponent must deal with the king, and the piece that moved can capture something or create a fork.`,
      `In the diagram, White's knight on e5 blocks the rook on e1. The knight jumps to c6 with check, revealing the rook's attack on the king. The knight also attacks the queen on d8. Black must move the king, and White takes the queen.`
    ],
    points: [
      `A discovered attack is revealed by moving a blocking piece.`,
      `A discovered check forces the opponent to answer the king.`,
      `The moving piece can create a second threat.`
    ],
    diagram: { fen: `3qk3/5ppp/8/4N3/2B5/8/5PPP/4R1K1 w - - 0 1`, caption: `White to move: the knight can uncover a rook check.` },
    line: {
      startFen: `3qk3/5ppp/8/4N3/2B5/8/5PPP/4R1K1 w - - 0 1`,
      moves: [
        { san: `Nc6+`, note: `The knight moves away and reveals the rook check on e8. It also attacks the queen on d8.` },
        { san: `Kd7`, note: `Black must move the king.` },
        { san: `Nxd8`, note: `White wins the queen.` },
        { san: `Kxd8`, note: `Black recaptures the knight, but the queen is gone.` }
      ]
    }
  },
  {
    id: `tac-double-check`,
    category: `tactics`,
    title: `Double check`,
    summary: `Two pieces check the king at once. Only a king move can answer it.`,
    level: `Advanced`,
    minutes: 5,
    tags: [`double check`, `discovered check`, `tactics`],
    body: [
      `A <strong>double check</strong> occurs when two pieces give check at the same time. The opponent cannot block or capture both attackers, so the only legal answer is to move the king.`,
      `Double check is usually created by a discovered check where the moving piece also gives check. It is one of the most forcing tactics in chess, because the defender has no choice about the reply.`,
      `In the diagram, White's rook on e1 and bishop on b5 both attack the black king on e8. Black is in double check and must move the king; no block or capture can answer both checks.`
    ],
    points: [
      `Two pieces check the king at once.`,
      `Only a king move can answer a double check.`,
      `Discovered checks often create double checks.`
    ],
    diagram: { fen: `4k3/8/8/1B6/8/8/8/4R1K1 b - - 0 1`, caption: `Black is in double check from the rook and bishop.` }
  },
  {
    id: `tac-remove-defender`,
    category: `tactics`,
    title: `Remove the defender`,
    summary: `If a piece is defended, take away its defender and then take the piece.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`removing the defender`, `trades`, `tactics`],
    body: [
      `Many tactics work by removing a defender. If a piece is protected by one piece, you can capture or deflect that defender, then win the piece it was guarding.`,
      `The sacrifice does not have to be large. Sometimes you give up a rook to remove a defender and win a queen, or give up a bishop to expose a king. Count the material after the sequence, not just the first move.`,
      `In the diagram, Black's rook on d7 is defended by the queen on d8. White can capture the rook with Qxd7. Black recaptures with Qxd7, and White's rook on d1 recaptures with Rxd7. White has given up a queen but won a rook and a queen, so the sequence wins a rook.`
    ],
    points: [
      `Find the defender of the piece you want.`,
      `Remove or deflect the defender.`,
      `Count the material at the end of the sequence.`
    ],
    diagram: { fen: `3q3k/3r2pp/8/8/3Q4/8/5PPP/3R2K1 w - - 0 1`, caption: `White to move: remove the defender and win material.` },
    line: {
      startFen: `3q3k/3r2pp/8/8/3Q4/8/5PPP/3R2K1 w - - 0 1`,
      moves: [
        { san: `Qxd7`, note: `White's queen captures the rook and attacks the queen behind it.` },
        { san: `Qxd7`, note: `Black recaptures with the queen.` },
        { san: `Rxd7`, note: `White's rook recaptures; White has won a rook.` }
      ]
    }
  },
  {
    id: `tac-back-rank`,
    category: `tactics`,
    title: `Back-rank weakness`,
    summary: `A castled king with no escape square can be mated by a rook or queen.`,
    level: `Beginner`,
    minutes: 5,
    tags: [`back rank`, `mate`, `king safety`],
    body: [
      `A castled king often sits behind three pawns. If those pawns have not moved, the king has no escape square on the back rank. A rook or queen that reaches the eighth rank can deliver mate.`,
      `The defender can prevent this by making <strong>luft</strong> — a pawn move such as h3 or g3 that gives the king a square. The attacker looks for a way to deflect the defending rook or remove the pawn shield.`,
      `In the diagram, Black's king on g8 is boxed in by its own pawns. White's rook on d1 delivers mate on d8. The black king cannot escape to f8, g7 or h7 because the rook controls the eighth rank and the pawns block the rest.`
    ],
    points: [
      `A back-rank mate needs an open eighth rank.`,
      `Make luft with h3 or g3 to prevent it.`,
      `Deflect the defending rook before you invade.`
    ],
    diagram: { fen: `6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1`, caption: `White to move: the back rank is fatally weak.` },
    line: {
      startFen: `6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1`,
      moves: [{ san: `Rd8#`, note: `The rook mates on the back rank; the black king has no escape.` }]
    }
  }
];

const positional = [
  {
    id: `pos-isolated`,
    category: `positional`,
    title: `The isolated pawn`,
    summary: `A pawn with no friendly pawns on adjacent files: active piece play, but a target.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`pawn structure`, `isolated pawn`, `plans`],
    body: [
      `An <strong>isolated pawn</strong> has no friendly pawns on the adjacent files. It cannot be defended by another pawn, so it often becomes a target in the endgame. In the middlegame, however, the side with the isolated pawn usually has more space and open lines for its pieces.`,
      `The owner of the isolated pawn should attack. Use the open files and diagonals, bring rooks to the centre and look for a kingside attack. The defender should trade pieces, blockade the pawn and aim for an endgame where the pawn is weak.`,
      `In the diagram, White's d4 pawn is isolated. White has active pieces and the c- and e-files may open; Black's plan is to blockade d5 and trade pieces.`
    ],
    points: [
      `An isolated pawn cannot be defended by a pawn.`,
      `The owner should seek activity, not an endgame.`,
      `The defender should blockade and trade pieces.`
    ],
    diagram: { fen: `r1bq1rk1/pp3ppp/2n1pn2/3p4/3P4/2N2N2/PP3PPP/R1BQ1RK1 w - - 0 1`, caption: `White's d4 pawn is isolated: active pieces compensate for the structural weakness.` }
  },
  {
    id: `pos-doubled`,
    category: `positional`,
    title: `Doubled pawns`,
    summary: `Two pawns on one file block each other but can control valuable squares.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`pawn structure`, `doubled pawns`, `Ruy Lopez`],
    body: [
      `Doubled pawns stand on the same file. They cannot defend each other, and the front pawn blocks the back pawn's advance. On the other hand, doubled pawns can open a file for a rook and control important central squares.`,
      `In the Ruy Lopez Exchange variation, Black recaptures on c6 with the d-pawn and gets doubled c-pawns. Black gains the bishop pair and a half-open d-file, but the c-pawns are static. White's plan is to use the extra pawn on the kingside; Black's plan is to activate the bishops.`,
      `Do not treat doubled pawns as automatically bad. Ask what they control and what lines they open.`
    ],
    points: [
      `Doubled pawns cannot defend each other.`,
      `They can open a file and control central squares.`,
      `Judge the structure by the resulting plans.`
    ],
    diagram: { fen: `r1bqkbnr/1pp2ppp/p1p5/4p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 5`, caption: `Black has doubled c-pawns after 4...dxc6.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White opens.` },
        { san: `e5`, note: `Black replies.` },
        { san: `Nf3`, note: `White develops.` },
        { san: `Nc6`, note: `Black develops.` },
        { san: `Bb5`, note: `The Ruy Lopez.` },
        { san: `a6`, note: `Black questions the bishop.` },
        { san: `Bxc6`, note: `White trades.` },
        { san: `dxc6`, note: `Black recaptures and accepts doubled c-pawns.` }
      ]
    }
  },
  {
    id: `pos-passed`,
    category: `positional`,
    title: `The passed pawn`,
    summary: `A pawn with no enemy pawns in front or beside it can become a queen.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`pawn structure`, `passed pawn`, `endgame`],
    body: [
      `A <strong>passed pawn</strong> has no enemy pawns on its file or on the adjacent files in front of it. Nothing can stop it except a piece. In the endgame, a passed pawn is a major asset; in the middlegame, it can be a target or a distraction.`,
      `Passed pawns are strongest when they are supported by a rook from behind and when the enemy king is far away. The defender must blockade the pawn with a piece and keep the king close.`,
      `In the diagram, White's c4 and d4 pawns are passed. They give White space and a long-term plan: advance them with piece support.`
    ],
    points: [
      `A passed pawn has no enemy pawns to stop it.`,
      `Support it with a rook from behind.`,
      `Blockade it with a piece, not a pawn.`
    ],
    diagram: { fen: `r1bq1rk1/pp3ppp/2n1pn2/8/2PP4/2N2N2/PP3PPP/R1BQ1RK1 w - - 0 1`, caption: `White's c4 and d4 pawns are passed and give long-term pressure.` }
  },
  {
    id: `pos-backward`,
    category: `positional`,
    title: `The backward pawn`,
    summary: `A pawn left behind on an open file is a permanent target.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`pawn structure`, `backward pawn`, `weaknesses`],
    body: [
      `A <strong>backward pawn</strong> is behind its neighbouring pawns and cannot advance safely because the square in front of it is controlled by the enemy. It often sits on a half-open file, where enemy rooks can attack it.`,
      `The defender should try to advance the pawn or trade it. The attacker should blockade the square in front of it and pile up pressure with rooks and the queen.`,
      `In the diagram, Black's d6 pawn is backward: White's e4 pawn controls d5, so the pawn cannot advance without being captured. White's rooks can aim at the d-file.`
    ],
    points: [
      `A backward pawn cannot advance safely.`,
      `It is a target on a half-open file.`,
      `Blockade the square in front of it.`
    ],
    diagram: { fen: `r1bq1rk1/pp3ppp/2np1n2/8/3PP3/2N2N2/PP3PPP/R1BQ1RK1 w - - 0 1`, caption: `Black's d6 pawn is backward; White controls d5.` }
  },
  {
    id: `pos-weak-squares`,
    category: `positional`,
    title: `Weak squares and colour complexes`,
    summary: `Squares that no pawn can defend become permanent homes for pieces.`,
    level: `Advanced`,
    minutes: 6,
    tags: [`weak squares`, `colour complexes`, `positional`],
    body: [
      `A <strong>weak square</strong> is a square that cannot be defended by a pawn. If a knight or bishop occupies it, it can be very hard to remove. A <strong>colour complex</strong> is a group of weak squares of the same colour, often caused by trading the bishop that controlled that colour.`,
      `When you trade a bishop, look at the squares it controlled. If you give up the dark-squared bishop, your dark squares may become weak. This is why the bishop pair is valuable: two bishops cover both colour complexes.`,
      `In the Queen's Gambit structure, White's dark-squared bishop is active on g5/h4, while Black's light-squared bishop is often blocked by its own pawns. The fight is about which bishop can find a good diagonal.`
    ],
    points: [
      `A weak square cannot be defended by a pawn.`,
      `Trading a bishop can weaken a whole colour complex.`,
      `Occupy weak squares with pieces, especially knights.`
    ],
    diagram: { fen: `rnbq1rk1/p1p1bpp1/1p2pn1p/3p4/2PP3B/2N1PN2/PP3PPP/R2QKB1R w KQ - 0 8`, caption: `White's bishop on h4 controls dark squares; Black's light bishop is still passive.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `d4`, note: `White takes the centre.` },
        { san: `d5`, note: `Black blocks.` },
        { san: `c4`, note: `White challenges d5.` },
        { san: `e6`, note: `Black keeps the centre solid.` },
        { san: `Nc3`, note: `White develops.` },
        { san: `Nf6`, note: `Black develops.` },
        { san: `Bg5`, note: `White pins the knight.` },
        { san: `Be7`, note: `Black breaks the pin.` },
        { san: `e3`, note: `White supports d4.` },
        { san: `O-O`, note: `Black castles.` },
        { san: `Nf3`, note: `White develops.` },
        { san: `h6`, note: `Black questions the bishop.` },
        { san: `Bh4`, note: `White keeps the bishop on the h4–d8 diagonal.` },
        { san: `b6`, note: `Black prepares ...Bb7.` }
      ]
    }
  },
  {
    id: `pos-bishop-pair`,
    category: `positional`,
    title: `The bishop pair`,
    summary: `Two bishops cover both colours and shine in open positions.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`bishop pair`, `minor pieces`, `positional`],
    body: [
      `The <strong>bishop pair</strong> means having both bishops while the opponent has a bishop and a knight, or two knights. The two bishops cover both colour complexes and can dominate an open board.`,
      `The bishop pair is strongest in open positions with pawns on both wings. It is less useful in closed positions, where the bishops are blocked by pawns. If you have the bishop pair, keep the position open; if you face it, close the position and trade one bishop.`,
      `In the line, Black trades a bishop for a knight, leaving White with the bishop pair. White should aim to open the position and avoid fixing pawns on the bishops' colours.`
    ],
    points: [
      `Two bishops cover both colour complexes.`,
      `The bishop pair likes open positions.`,
      `Trade one bishop if you are on the wrong side of it.`
    ],
    diagram: { fen: `r1bqk2r/pppp1ppp/2n2n2/8/2BPP3/5N2/PP1N1PPP/R2QK2R b KQkq - 0 8`, caption: `White has the bishop pair after Black traded a bishop for a knight.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White opens.` },
        { san: `e5`, note: `Black replies.` },
        { san: `Nf3`, note: `White develops.` },
        { san: `Nc6`, note: `Black develops.` },
        { san: `Bc4`, note: `White develops.` },
        { san: `Bc5`, note: `Black develops.` },
        { san: `c3`, note: `White prepares d4.` },
        { san: `Nf6`, note: `Black develops.` },
        { san: `d4`, note: `White builds the centre.` },
        { san: `exd4`, note: `Black trades.` },
        { san: `cxd4`, note: `White recaptures.` },
        { san: `Bb4+`, note: `Black checks.` },
        { san: `Bd2`, note: `White blocks.` },
        { san: `Bxd2+`, note: `Black trades the bishop for the bishop.` },
        { san: `Nbxd2`, note: `White recaptures with the knight. White keeps the bishop pair.` }
      ]
    }
  },
  {
    id: `pos-open-files`,
    category: `positional`,
    title: `Open files and rooks`,
    summary: `Rooks need open roads. Find the file that will open and claim it.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`rooks`, `open files`, `positional`],
    body: [
      `A rook on an open file can attack a pawn, pin a piece or invade the seventh rank. A rook on a closed file is nearly useless. The difference is often worth more than a pawn.`,
      `Before you trade pawns, ask which file will open and who can occupy it first. Doubling rooks on an open file increases the pressure and can force a weakness.`,
      `In the line, White opens the c-file with cxd5 and later places the queen and rooks on the open lines. Black's rooks remain passive until the position opens.`
    ],
    points: [
      `Open files give rooks targets and entry squares.`,
      `Predict the file before you trade pawns.`,
      `Double rooks to increase pressure.`
    ],
    diagram: { fen: `r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P4/2NBPN2/PP3PPP/R1BQ1RK1 w - - 0 1`, caption: `White can contest the c- and e-files; Black's rooks are still passive.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `d4`, note: `White takes the centre.` },
        { san: `d5`, note: `Black blocks.` },
        { san: `c4`, note: `White challenges d5.` },
        { san: `e6`, note: `Black keeps the centre solid.` },
        { san: `Nc3`, note: `White develops.` },
        { san: `Nf6`, note: `Black develops.` },
        { san: `cxd5`, note: `White opens the c-file.` },
        { san: `exd5`, note: `Black recaptures.` },
        { san: `Bg5`, note: `White develops with a pin.` },
        { san: `Be7`, note: `Black breaks the pin.` },
        { san: `e3`, note: `White supports d4.` },
        { san: `c6`, note: `Black solidifies d5.` },
        { san: `Bd3`, note: `White points at h7.` },
        { san: `Nbd7`, note: `Black develops.` },
        { san: `Qc2`, note: `White prepares to double on the c-file.` },
        { san: `O-O`, note: `Black castles.` },
        { san: `Nf3`, note: `White completes development.` },
        { san: `Re8`, note: `Black contests the e-file.` },
        { san: `O-O`, note: `White castles and the rooks are ready.` }
      ]
    }
  },
  {
    id: `pos-space`,
    category: `positional`,
    title: `Space and the pawn chain`,
    summary: `More space means more squares for your pieces — if you can defend it.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`space`, `pawn chains`, `French Defence`],
    body: [
      `Space is the amount of room your pieces have. A pawn chain such as e5/d4/c3 gives White more squares on the kingside and restricts Black's pieces. Space is an advantage when your pieces can use it.`,
      `A pawn chain has a base and a tip. The base is the pawn at the back of the chain; the tip is the most advanced pawn. Attack the base, not the tip, because the base supports the whole chain.`,
      `In the French structure, Black attacks d4 with ...c5 and ...Qb6. White defends d4 and looks for f4–f5 or a queenside plan. Both sides are playing against the same structure.`
    ],
    points: [
      `Space gives your pieces more squares.`,
      `Attack the base of a pawn chain.`,
      `Do not overextend without support.`
    ],
    diagram: { fen: `r1b1kbnr/pp3ppp/1qn1p3/2ppP3/3P4/P1P2N2/1P3PPP/RNBQKB1R b KQkq - 0 6`, caption: `The French chain: White has space, Black attacks the base on d4.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White opens.` },
        { san: `e6`, note: `French Defence.` },
        { san: `d4`, note: `White builds.` },
        { san: `d5`, note: `Black challenges.` },
        { san: `e5`, note: `White closes the centre.` },
        { san: `c5`, note: `Black attacks the base.` },
        { san: `c3`, note: `White supports d4.` },
        { san: `Nc6`, note: `Black adds pressure.` },
        { san: `Nf3`, note: `White develops.` },
        { san: `Qb6`, note: `Black attacks d4 again.` },
        { san: `a3`, note: `White prepares b4.` }
      ]
    }
  },
  {
    id: `pos-tempo`,
    category: `positional`,
    title: `Tempo and the initiative`,
    summary: `A tempo is one move. The initiative is the ability to make your opponent react.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`tempo`, `initiative`, `development`],
    body: [
      `A <strong>tempo</strong> is one move. You gain a tempo when you develop with a threat or force your opponent to move a piece again. The <strong>initiative</strong> means your opponent must respond to your ideas instead of following their own plan.`,
      `In the opening, develop with threats when you can. A bishop that attacks a knight while developing is better than a bishop that merely develops. But do not chase tempi at the cost of your structure or king safety.`,
      `In the Italian line, both sides develop with purpose. White's c3 and d4 gain space; Black's ...Nf6 attacks e4 and forces White to defend. The side that creates more threats usually gets the initiative.`
    ],
    points: [
      `A tempo is one move; do not waste it.`,
      `Develop with threats to gain the initiative.`,
      `Do not sacrifice structure just to gain a tempo.`
    ],
    diagram: { fen: `r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 w - - 1 7`, caption: `Both sides have developed with purpose; the initiative is still balanced.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White opens.` },
        { san: `e5`, note: `Black replies.` },
        { san: `Nf3`, note: `White develops and attacks e5.` },
        { san: `Nc6`, note: `Black develops and defends.` },
        { san: `Bc4`, note: `White develops and eyes f7.` },
        { san: `Bc5`, note: `Black develops and eyes f2.` },
        { san: `d3`, note: `White supports e4.` },
        { san: `Nf6`, note: `Black develops and attacks e4.` },
        { san: `O-O`, note: `White castles.` },
        { san: `d6`, note: `Black solidifies.` },
        { san: `c3`, note: `White prepares d4.` },
        { san: `O-O`, note: `Black castles.` }
      ]
    }
  }
];

const games = [
  {
    id: `game-opera`,
    category: `games`,
    title: `The Opera Game`,
    summary: `Morphy sacrifices his queen and mates with a rook in 17 moves. A lesson in development.`,
    level: `Beginner`,
    minutes: 10,
    tags: [`Morphy`, `romantic`, `development`, `mate`],
    body: [
      `Paris, 1858. Paul Morphy, the strongest player of his time, plays a casual game against the Duke of Brunswick and Count Isouard. The game is famous for its clarity: Morphy develops every piece, opens the centre and never lets Black castle.`,
      `The finish is a model of coordination. Morphy gives up his queen with <strong>16.Qb8+</strong>, forcing the knight to capture, and then mates with the rook on d8. Every white piece takes part.`,
      `Use the replay controls to step through the game. The marked moments explain the key decisions.`
    ],
    points: [
      `Develop all your pieces before you attack.`,
      `Open lines against an uncastled king.`,
      `A queen sacrifice can be correct when it forces mate.`
    ],
    game: {
      pgn: `[Event "Casual game"]\n[Site "Paris FRA"]\n[Date "1858.??.??"]\n[White "Paul Morphy"]\n[Black "Duke Karl / Count Isouard"]\n[Result "1-0"]\n\n1.e4 e5 2.Nf3 d6 3.d4 Bg4 4.dxe5 Bxf3 5.Qxf3 dxe5 6.Bc4 Nf6 7.Qb3 Qe7 8.Nc3 c6 9.Bg5 b5 10.Nxb5 cxb5 11.Bxb5+ Nbd7 12.O-O-O Rd8 13.Rxd7 Rxd7 14.Rd1 Qe6 15.Bxd7+ Nxd7 16.Qb8+ Nxb8 17.Rd8# 1-0`,
      white: `Paul Morphy`,
      black: `Duke Karl / Count Isouard`,
      event: `Casual game`,
      site: `Paris`,
      date: `1858`,
      result: `1-0`,
      source: `Public-domain historical game record.`,
      highlights: [
        { ply: 23, text: `12.O-O-O: Morphy castles queenside and puts the rook on the d-file. Black never gets to castle.` },
        { ply: 29, text: `15.Bxd7+: the bishop removes the last defender of the dark squares.` },
        { ply: 31, text: `16.Qb8+!!: the queen sacrifice deflects the knight and clears d8 for the rook.` },
        { ply: 33, text: `17.Rd8#: the rook mates. Every white piece has done its job.` }
      ]
    }
  },
  {
    id: `game-immortal`,
    category: `games`,
    title: `The Immortal Game`,
    summary: `Anderssen gives up both rooks, a bishop and his queen — and still mates.`,
    level: `Advanced`,
    minutes: 12,
    tags: [`Anderssen`, `Kieseritzky`, `sacrifice`, `romantic`],
    body: [
      `London, 1851. Adolf Anderssen and Lionel Kieseritzky play a casual game that became known as the Immortal Game. Anderssen sacrifices both rooks, a bishop and his queen, yet finishes with a quiet bishop mate.`,
      `The game is not a model of modern defence. It is a model of attacking energy: every move creates a threat, and the white pieces coordinate even as they are given away.`,
      `The final position is a famous mating net. Step through the game and watch how the bishop on e7 seals the king's fate.`
    ],
    points: [
      `Attacking play needs coordination, not just sacrifices.`,
      `Open lines against the king are worth more than material.`,
      `The final mate can be delivered by a quiet piece.`
    ],
    game: {
      pgn: `[Event "London"]\n[Site "London ENG"]\n[Date "1851.06.21"]\n[White "Adolf Anderssen"]\n[Black "Lionel Kieseritzky"]\n[Result "1-0"]\n\n1.e4 e5 2.f4 exf4 3.Bc4 Qh4+ 4.Kf1 b5 5.Bxb5 Nf6 6.Nf3 Qh6 7.d3 Nh5 8.Nh4 Qg5 9.Nf5 c6 10.g4 Nf6 11.Rg1 cxb5 12.h4 Qg6 13.h5 Qg5 14.Qf3 Ng8 15.Bxf4 Qf6 16.Nc3 Bc5 17.Nd5 Qxb2 18.Bd6 Bxg1 19.e5 Qxa1+ 20.Ke2 Na6 21.Nxg7+ Kd8 22.Qf6+ Nxf6 23.Be7# 1-0`,
      white: `Adolf Anderssen`,
      black: `Lionel Kieseritzky`,
      event: `Casual game`,
      site: `London`,
      date: `1851`,
      result: `1-0`,
      source: `Public-domain historical game record.`,
      highlights: [
        { ply: 21, text: `11.Rg1: Anderssen offers a rook to keep the g-file open.` },
        { ply: 33, text: `17.Nd5: the knight joins the attack and offers the rook on a1.` },
        { ply: 35, text: `18.Bd6!!: a quiet bishop move that prepares the mating net.` },
        { ply: 43, text: `22.Qf6+!!: the queen sacrifice forces the knight to block the king's escape.` },
        { ply: 45, text: `23.Be7#: the bishop delivers mate. The king is smothered by his own pieces.` }
      ]
    }
  },
  {
    id: `game-evergreen`,
    category: `games`,
    title: `The Evergreen Game`,
    summary: `Anderssen defeats Dufresne with a queen sacrifice and a bishop mate.`,
    level: `Advanced`,
    minutes: 12,
    tags: [`Anderssen`, `Dufresne`, `sacrifice`, `mate`],
    body: [
      `Berlin, 1852. Anderssen and Jean Dufresne produce another Romantic classic. The game is called the Evergreen because its combination has stayed fresh for more than a century and a half.`,
      `The key moment is <strong>19.Rad1</strong>, a quiet move that brings the last piece into the attack. Anderssen then sacrifices his queen with <strong>21.Qxd7+</strong> and mates with the bishops.`,
      `The game shows the difference between a random attack and a coordinated one: every piece has a role, and the final mate uses the bishops' long diagonals.`
    ],
    points: [
      `Bring every piece into the attack before you strike.`,
      `A quiet move can be stronger than a check.`,
      `Bishops can dominate the long diagonals around a king.`
    ],
    game: {
      pgn: `[Event "Berlin"]\n[Site "Berlin GER"]\n[Date "1852.??.??"]\n[White "Adolf Anderssen"]\n[Black "Jean Dufresne"]\n[Result "1-0"]\n\n1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.b4 Bxb4 5.c3 Ba5 6.d4 exd4 7.O-O d3 8.Qb3 Qf6 9.e5 Qg6 10.Re1 Nge7 11.Ba3 b5 12.Qxb5 Rb8 13.Qa4 Bb6 14.Nbd2 Bb7 15.Ne4 Qf5 16.Bxd3 Qh5 17.Nf6+ gxf6 18.exf6 Rg8 19.Rad1 Qxf3 20.Rxe7+ Nxe7 21.Qxd7+ Kxd7 22.Bf5+ Ke8 23.Bd7+ Kf8 24.Bxe7# 1-0`,
      white: `Adolf Anderssen`,
      black: `Jean Dufresne`,
      event: `Casual game`,
      site: `Berlin`,
      date: `1852`,
      result: `1-0`,
      source: `Public-domain historical game record.`,
      highlights: [
        { ply: 33, text: `17.Nf6+!: the knight sacrifices itself to tear open the king's position.` },
        { ply: 37, text: `19.Rad1: the last piece joins the attack. Black's queen is still on f3.` },
        { ply: 41, text: `21.Qxd7+!!: the queen sacrifice forces the king into the bishops' crossfire.` },
        { ply: 47, text: `24.Bxe7#: the bishop mates. The king has no escape.` }
      ]
    }
  },
  {
    id: `game-century`,
    category: `games`,
    title: `The Game of the Century`,
    summary: `A 13-year-old Bobby Fischer sacrifices his queen against Donald Byrne.`,
    level: `Advanced`,
    minutes: 14,
    tags: [`Fischer`, `Byrne`, `queen sacrifice`, `combination`],
    body: [
      `New York, 1956. Donald Byrne, a strong international master, faces 13-year-old Robert James Fischer in the Third Rosenwald Trophy. Fischer produces a combination that became known as the Game of the Century.`,
      `The famous move is <strong>17...Be6!!</strong>, offering the queen on b6. Byrne accepts, and Fischer's bishops and knights weave a mating net. The game is a lesson in piece activity and king safety.`,
      `Fischer was not yet a grandmaster when he played this game. The combination made his name known around the chess world.`
    ],
    points: [
      `A queen can be sacrificed for lasting activity.`,
      `Bishops on long diagonals are deadly against an exposed king.`,
      `Calculate the opponent's best defence, not just your own idea.`
    ],
    game: {
      pgn: `[Event "Third Rosenwald Trophy"]\n[Site "New York, NY USA"]\n[Date "1956.10.17"]\n[White "Donald Byrne"]\n[Black "Robert James Fischer"]\n[Result "0-1"]\n\n1.Nf3 Nf6 2.c4 g6 3.Nc3 Bg7 4.d4 O-O 5.Bf4 d5 6.Qb3 dxc4 7.Qxc4 c6 8.e4 Nbd7 9.Rd1 Nb6 10.Qc5 Bg4 11.Bg5 Na4 12.Qa3 Nxc3 13.bxc3 Nxe4 14.Bxe7 Qb6 15.Bc4 Nxc3 16.Bc5 Rfe8+ 17.Kf1 Be6 18.Bxb6 Bxc4+ 19.Kg1 Ne2+ 20.Kf1 Nxd4+ 21.Kg1 Ne2+ 22.Kf1 Nc3+ 23.Kg1 axb6 24.Qb4 Ra4 25.Qxb6 Nxd1 26.h3 Rxa2 27.Kh2 Nxf2 28.Re1 Rxe1 29.Qd8+ Bf8 30.Nxe1 Bd5 31.Nf3 Ne4 32.Qb8 b5 33.h4 h6 34.Ne5 Kg7 35.Kg1 Bc5+ 36.Kf1 Ng3+ 37.Ke1 Bb4+ 38.Kd1 Bb3+ 39.Kc1 Ne2+ 40.Kb1 Nc3+ 41.Kc1 Rc2# 0-1`,
      white: `Donald Byrne`,
      black: `Robert James Fischer`,
      event: `Third Rosenwald Trophy`,
      site: `New York`,
      date: `1956`,
      result: `0-1`,
      source: `Public-domain historical game record.`,
      highlights: [
        { ply: 34, text: `17...Be6!!: Fischer offers the queen on b6 and opens the c4–g8 diagonal.` },
        { ply: 38, text: `19...Ne2+: the knight fork begins a forced king hunt.` },
        { ply: 46, text: `23...axb6: Black is material down, but White's king is exposed and Black's pieces dominate.` },
        { ply: 82, text: `41...Rc2#: the rook mates. The king has no escape.` }
      ]
    }
  },
  {
    id: `game-fischer-spassky`,
    category: `games`,
    title: `Fischer–Spassky, 1972, game 6`,
    summary: `Fischer's Queen's Gambit masterpiece in the world championship match.`,
    level: `Advanced`,
    minutes: 14,
    tags: [`Fischer`, `Spassky`, `world championship`, `Queen's Gambit`],
    body: [
      `Reykjavik, 1972. The world championship match between Boris Spassky and Bobby Fischer is one of the most famous in history. Game 6 is often called Fischer's best game.`,
      `Fischer plays the Queen's Gambit with White and builds a small but lasting advantage. The game is not a tactical fireworks display; it is a demonstration of pressure, space and the conversion of a positional edge.`,
      `Spassky resigned after 41.Qf4. The game is a model for players who want to learn how to play with a quiet advantage.`
    ],
    points: [
      `A small space advantage can be enough to win.`,
      `Improve your pieces before you open the position.`,
      `World championship games are often decided by technique, not tricks.`
    ],
    game: {
      pgn: `[Event "World Championship 28th"]\n[Site "Reykjavik ISL"]\n[Date "1972.07.23"]\n[Round "6"]\n[White "Robert James Fischer"]\n[Black "Boris Spassky"]\n[Result "1-0"]\n\n1.c4 e6 2.Nf3 d5 3.d4 Nf6 4.Nc3 Be7 5.Bg5 O-O 6.e3 h6 7.Bh4 b6 8.cxd5 Nxd5 9.Bxe7 Qxe7 10.Nxd5 exd5 11.Rc1 Be6 12.Qa4 c5 13.Qa3 Rc8 14.Bb5 a6 15.dxc5 bxc5 16.O-O Ra7 17.Be2 Nd7 18.Nd4 Qf8 19.Nxe6 fxe6 20.e4 d4 21.f4 Qe7 22.e5 Rb8 23.Bc4 Kh8 24.Qh3 Nf8 25.b3 a5 26.f5 exf5 27.Rxf5 Nh7 28.Rcf1 Qd8 29.Qg3 Re7 30.h4 Rbb7 31.e6 Rbc7 32.Qe5 Qe8 33.a4 Qd8 34.R1f2 Qe8 35.R2f3 Qd8 36.Bd3 Qe8 37.Qe4 Nf6 38.Rxf6 gxf6 39.Rxf6 Kg7 40.Bc4 Kh8 41.Qf4 1-0`,
      white: `Robert James Fischer`,
      black: `Boris Spassky`,
      event: `World Championship, game 6`,
      site: `Reykjavik`,
      date: `1972`,
      result: `1-0`,
      source: `Public-domain historical game record.`,
      highlights: [
        { ply: 37, text: `19.Nxe6!: Fischer gives up the bishop to damage Black's pawn structure and open lines.` },
        { ply: 39, text: `20.e4!: the central break gives White the initiative.` },
        { ply: 55, text: `28.Rcf1: White doubles rooks on the f-file and increases the pressure.` },
        { ply: 81, text: `41.Qf4: Spassky resigned. White's pieces dominate and the e-pawn is a monster.` }
      ]
    }
  },
  {
    id: `game-deep-blue`,
    category: `games`,
    title: `Deep Blue–Kasparov, 1997, game 6`,
    summary: `The machine wins the decisive game of the first match won by a computer under match conditions.`,
    level: `Intermediate`,
    minutes: 8,
    tags: [`Kasparov`, `Deep Blue`, `computer chess`, `Caro-Kann`],
    body: [
      `New York, 1997. Deep Blue, IBM's chess machine, defeats Garry Kasparov in the final game of their six-game match. It was the first time a computer won a match against a reigning world champion under standard match conditions.`,
      `The game is short and sharp. Deep Blue sacrifices a knight on e6, exposes Kasparov's king and wins material. Kasparov resigned after 19.c4.`,
      `The game is a useful reminder that tactical accuracy matters more than reputation. The machine did not play like a human, but every move had a concrete purpose.`
    ],
    points: [
      `A sacrifice can be correct if the follow-up is calculated.`,
      `Exposing the king is often worth more than a piece.`,
      `Computers are strong in concrete, forcing positions.`
    ],
    game: {
      pgn: `[Event "IBM Man-Machine"]\n[Site "New York, NY USA"]\n[Date "1997.05.11"]\n[Round "6"]\n[White "Deep Blue"]\n[Black "Garry Kasparov"]\n[Result "1-0"]\n\n1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nd7 5.Ng5 Ngf6 6.Bd3 e6 7.N1f3 h6 8.Nxe6 Qe7 9.O-O fxe6 10.Bg6+ Kd8 11.Bf4 b5 12.a4 Bb7 13.Re1 Nd5 14.Bg3 Kc8 15.axb5 cxb5 16.Qd3 Bc6 17.Bf5 exf5 18.Rxe7 Bxe7 19.c4 1-0`,
      white: `Deep Blue`,
      black: `Garry Kasparov`,
      event: `IBM Man-Machine match, game 6`,
      site: `New York`,
      date: `1997`,
      result: `1-0`,
      source: `Public-domain historical game record.`,
      highlights: [
        { ply: 15, text: `8.Nxe6!: Deep Blue sacrifices a knight to expose the black king.` },
        { ply: 19, text: `10.Bg6+: the bishop check forces the king to d8 and keeps the attack alive.` },
        { ply: 35, text: `18.Rxe7: White wins the queen for a rook and keeps the initiative.` },
        { ply: 37, text: `19.c4: Kasparov resigned. Black's position is lost.` }
      ]
    }
  },
  {
    id: `game-reti`,
    category: `games`,
    title: `Réti–Tartakower, 1910`,
    summary: `A six-move miniature and one of the cleanest knight mates in chess history.`,
    level: `Beginner`,
    minutes: 5,
    tags: [`Réti`, `Tartakower`, `miniature`, `smothered mate`],
    body: [
      `Vienna, 1910. Richard Réti defeats Savielly Tartakower in only six moves. The game is a famous miniature and a perfect introduction to the smothered mate.`,
      `After <strong>5.Qe2</strong>, Black plays <strong>5...Ngf6??</strong> and allows <strong>6.Nd6#</strong>. The black king is smothered by his own pieces, and the knight delivers the mate.`,
      `The game is a warning: do not develop automatically. Black's last move looks natural, but it ignores the knight's jump to d6.`
    ],
    points: [
      `A natural-looking move can lose immediately.`,
      `The smothered mate uses the enemy pieces as a cage.`,
      `Check every knight jump near your king.`
    ],
    game: {
      pgn: `[Event "Vienna"]\n[Site "Vienna AUT"]\n[Date "1910.??.??"]\n[White "Richard Reti"]\n[Black "Savielly Tartakower"]\n[Result "1-0"]\n\n1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nd7 5.Qe2 Ngf6 6.Nd6# 1-0`,
      white: `Richard Réti`,
      black: `Savielly Tartakower`,
      event: `Casual game`,
      site: `Vienna`,
      date: `1910`,
      result: `1-0`,
      source: `Public-domain historical game record.`,
      highlights: [
        { ply: 9, text: `5.Qe2: White prepares the knight jump to d6.` },
        { ply: 10, text: `5...Ngf6??: a natural developing move that allows mate.` },
        { ply: 11, text: `6.Nd6#: the knight mates. The black king is smothered by his own pieces.` }
      ]
    }
  },
  {
    id: `game-legal`,
    category: `games`,
    title: `Légal–Saint Brie, 1750`,
    summary: `The original Légal's mate: a queen sacrifice followed by a knight mate.`,
    level: `Intermediate`,
    minutes: 6,
    tags: [`Légal`, `trap`, `queen sacrifice`, `mate`],
    body: [
      `Paris, around 1750. François Antoine de Légal plays a game that gave its name to a famous mating pattern. The exact date and opponent are traditional; the moves are the classic version of Légal's mate.`,
      `White allows the black bishop to take the queen on d1, then mates with the knights and bishop: <strong>6.Bxf7+ Ke7 7.Nd5#</strong>.`,
      `The game is a trap, not a model opening. It shows how quickly a greedy capture can lose to a coordinated attack.`
    ],
    points: [
      `A queen can be sacrificed for a forced mate.`,
      `Two knights and a bishop can create a mating net.`,
      `Do not grab material if your king is exposed.`
    ],
    game: {
      pgn: `[Event "Paris"]\n[Site "Paris FRA"]\n[Date "1750.??.??"]\n[White "Francois Antoine de Legal"]\n[Black "Saint Brie"]\n[Result "1-0"]\n\n1.e4 e5 2.Nf3 d6 3.Bc4 Bg4 4.Nc3 g6 5.Nxe5 Bxd1 6.Bxf7+ Ke7 7.Nd5# 1-0`,
      white: `François Antoine de Légal`,
      black: `Saint Brie`,
      event: `Casual game`,
      site: `Paris`,
      date: `c. 1750`,
      result: `1-0`,
      source: `Traditional game record; date and opponent are historical attributions.`,
      highlights: [
        { ply: 9, text: `5.Nxe5!: White allows ...Bxd1, the famous queen sacrifice.` },
        { ply: 11, text: `6.Bxf7+: the bishop check drives the king to e7.` },
        { ply: 13, text: `7.Nd5#: the knight mates. The king is trapped in the centre.` }
      ]
    }
  }
];

const players = [
  {
    id: `player-morphy`,
    category: `players`,
    title: `Paul Morphy`,
    summary: `1837–1884 · American · the strongest player of the pre-championship era.`,
    level: `Beginner`,
    minutes: 6,
    tags: [`Morphy`, `romantic`, `development`],
    body: [
      `Paul Morphy was born in New Orleans in 1837. He learned chess as a child, became one of the strongest players in the United States, and in 1858 travelled to Europe, where he defeated the leading masters of the day.`,
      `Morphy did not hold an official world title — the title was not formalised until 1886 — but his results made him the unofficial strongest player in the world. His style was based on rapid development, open lines and direct attacks on the king.`,
      `He retired from serious chess in the early 1860s and died in 1884. His games remain a model for anyone learning to develop with purpose.`
    ],
    points: [
      `Unofficial world's strongest player in the late 1850s.`,
      `Known for rapid development and open-line attacks.`,
      `The Opera Game is his most famous miniature.`
    ],
    diagram: { fen: `1n1Rkb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/2K5 b k - 1 17`, caption: `The final position of the Opera Game: Morphy mates with Rd8#.` },
    facts: [
      { label: `Born`, value: `1837, New Orleans` },
      { label: `Died`, value: `1884, New Orleans` },
      { label: `Peak era`, value: `1857–1859` },
      { label: `Known for`, value: `Development and direct attack` }
    ]
  },
  {
    id: `player-anderssen`,
    category: `players`,
    title: `Adolf Anderssen`,
    summary: `1818–1879 · German · winner of the great London tournaments and author of the Immortal and Evergreen games.`,
    level: `Intermediate`,
    minutes: 6,
    tags: [`Anderssen`, `romantic`, `sacrifice`],
    body: [
      `Adolf Anderssen was born in Breslau in 1818. He won the first great international tournament in London in 1851 and remained one of the strongest players in the world for two decades.`,
      `Anderssen is remembered for his Romantic attacking style and for two games that became legends: the Immortal Game (1851) and the Evergreen Game (1852). Both are full of sacrifices and coordinated attacks.`,
      `He was not an official world champion — the title did not exist in his prime — but his influence on attacking chess is permanent.`
    ],
    points: [
      `Won the London 1851 tournament.`,
      `Famous for the Immortal and Evergreen games.`,
      `A leading representative of Romantic attacking chess.`
    ],
    diagram: { fen: `1r3kr1/pbpBBp1p/1b3P2/8/8/2P2q2/P4PPP/3R2K1 b - - 0 24`, caption: `The final position of the Evergreen Game: 24.Bxe7#.` },
    facts: [
      { label: `Born`, value: `1818, Breslau` },
      { label: `Died`, value: `1879, Breslau` },
      { label: `Major win`, value: `London 1851` },
      { label: `Known for`, value: `Romantic attacks and sacrifices` }
    ]
  },
  {
    id: `player-steinitz`,
    category: `players`,
    title: `Wilhelm Steinitz`,
    summary: `1836–1900 · Austrian-American · the first official World Champion, 1886–1894.`,
    level: `Intermediate`,
    minutes: 6,
    tags: [`Steinitz`, `world champion`, `positional`],
    body: [
      `Wilhelm Steinitz was born in Prague in 1836 and later moved to the United States. He became the first official World Chess Champion in 1886, when he defeated Johannes Zukertort in a match.`,
      `Steinitz is often called the father of modern positional chess. He argued that a player should accumulate small advantages and only attack when the position justifies it. His ideas were controversial in his time and are standard today.`,
      `He held the title until 1894, when Emanuel Lasker defeated him. Steinitz died in 1900.`
    ],
    points: [
      `First official World Champion, 1886–1894.`,
      `Developed the principles of positional play.`,
      `Argued for accumulating small advantages.`
    ],
    diagram: { fen: `r1bq1rk1/pp3ppp/2n1pn2/3p4/3P4/2N1PN2/PP3PPP/R1BQ1RK1 w - - 0 1`, caption: `Illustrative position: Steinitz taught that small advantages can be accumulated.` },
    facts: [
      { label: `Born`, value: `1836, Prague` },
      { label: `Died`, value: `1900, New York` },
      { label: `World Champion`, value: `1886–1894` },
      { label: `Known for`, value: `Positional principles` }
    ]
  },
  {
    id: `player-lasker`,
    category: `players`,
    title: `Emanuel Lasker`,
    summary: `1868–1941 · German · World Champion for 27 years, the longest reign in history.`,
    level: `Intermediate`,
    minutes: 6,
    tags: [`Lasker`, `world champion`, `practical play`],
    body: [
      `Emanuel Lasker was born in Berlin in 1868. He defeated Wilhelm Steinitz in 1894 and held the World Championship until 1921 — the longest reign in the history of the title.`,
      `Lasker was a practical player. He was willing to play objectively inferior moves if they made the position difficult for his opponent. He was also a mathematician and philosopher.`,
      `He lost the title to José Raúl Capablanca in 1921 but continued to play strong chess for decades. He died in New York in 1941.`
    ],
    points: [
      `World Champion from 1894 to 1921.`,
      `Known for practical, psychological play.`,
      `Also a mathematician and writer.`
    ],
    diagram: { fen: `8/8/4k3/8/4P3/4K3/8/8 w - - 0 1`, caption: `Illustrative king-and-pawn endgame: Lasker excelled at practical endgame play.` },
    facts: [
      { label: `Born`, value: `1868, Berlin` },
      { label: `Died`, value: `1941, New York` },
      { label: `World Champion`, value: `1894–1921` },
      { label: `Known for`, value: `Practical play and endgame technique` }
    ]
  },
  {
    id: `player-capablanca`,
    category: `players`,
    title: `José Raúl Capablanca`,
    summary: `1888–1942 · Cuban · World Champion 1921–1927 and a master of technique.`,
    level: `Intermediate`,
    minutes: 6,
    tags: [`Capablanca`, `world champion`, `endgame`, `technique`],
    body: [
      `José Raúl Capablanca was born in Havana in 1888. He was a prodigy, learned chess at a very young age and became one of the strongest players in the world before he was 20.`,
      `Capablanca defeated Emanuel Lasker in 1921 to become World Champion. His style was clear and economical: he avoided unnecessary complications and converted small advantages with precise technique, especially in the endgame.`,
      `He lost the title to Alexander Alekhine in 1927. Capablanca died in New York in 1942.`
    ],
    points: [
      `World Champion 1921–1927.`,
      `Famous for clean technique and endgame precision.`,
      `One of the youngest strong players of his era.`
    ],
    diagram: { fen: `1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1`, caption: `Illustrative Lucena position: a standard rook-and-pawn win Capablanca knew perfectly.` },
    facts: [
      { label: `Born`, value: `1888, Havana` },
      { label: `Died`, value: `1942, New York` },
      { label: `World Champion`, value: `1921–1927` },
      { label: `Known for`, value: `Technique and endgames` }
    ]
  },
  {
    id: `player-alekhine`,
    category: `players`,
    title: `Alexander Alekhine`,
    summary: `1892–1946 · Russian-French · World Champion 1927–1935 and 1937–1946.`,
    level: `Advanced`,
    minutes: 6,
    tags: [`Alekhine`, `world champion`, `combination`],
    body: [
      `Alexander Alekhine was born in Moscow in 1892. He became a French citizen in 1927, the same year he defeated José Raúl Capablanca to win the World Championship.`,
      `Alekhine was famous for deep combinations and aggressive play. He lost the title to Max Euwe in 1935 but won it back in 1937. He held the title until his death in 1946.`,
      `His games are still studied for their tactical imagination and for his willingness to take risks.`
    ],
    points: [
      `World Champion 1927–1935 and 1937–1946.`,
      `Known for deep combinations and attacking play.`,
      `Defeated Capablanca in a famous 1927 match.`
    ],
    diagram: { fen: `r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P4/2PBPN2/PP1N1PPP/R1BQ1RK1 w - - 0 1`, caption: `Illustrative middlegame: Alekhine excelled at creating active piece play.` },
    facts: [
      { label: `Born`, value: `1892, Moscow` },
      { label: `Died`, value: `1946, Estoril` },
      { label: `World Champion`, value: `1927–1935, 1937–1946` },
      { label: `Known for`, value: `Combinations and attacking play` }
    ]
  },
  {
    id: `player-tal`,
    category: `players`,
    title: `Mikhail Tal`,
    summary: `1936–1992 · Latvian · World Champion 1960–1961, the "Magician from Riga".`,
    level: `Advanced`,
    minutes: 6,
    tags: [`Tal`, `world champion`, `sacrifice`, `attack`],
    body: [
      `Mikhail Tal was born in Riga in 1936. He became World Champion in 1960 by defeating Mikhail Botvinnik, and he was known as the "Magician from Riga" for his imaginative sacrifices and attacking play.`,
      `Tal's style was risky and concrete. He often sacrificed material for the initiative and calculated complicated positions better than his opponents. His games are a great source of attacking ideas.`,
      `He lost the return match to Botvinnik in 1961 but remained one of the strongest and most popular players in the world. He died in 1992.`
    ],
    points: [
      `World Champion 1960–1961.`,
      `Known for sacrifices and attacking imagination.`,
      `Nicknamed the Magician from Riga.`
    ],
    diagram: { fen: `r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P3Q/2PBPN2/PP1N1PPP/R1B2RK1 w - - 0 1`, caption: `Illustrative attacking position: Tal loved to build a direct attack on the king.` },
    facts: [
      { label: `Born`, value: `1936, Riga` },
      { label: `Died`, value: `1992, Moscow` },
      { label: `World Champion`, value: `1960–1961` },
      { label: `Known for`, value: `Sacrifices and attacking play` }
    ]
  },
  {
    id: `player-fischer`,
    category: `players`,
    title: `Bobby Fischer`,
    summary: `1943–2008 · American · World Champion 1972–1975 and author of the Game of the Century.`,
    level: `Intermediate`,
    minutes: 6,
    tags: [`Fischer`, `world champion`, `Game of the Century`],
    body: [
      `Robert James Fischer was born in Chicago in 1943 and grew up in New York. He became the youngest grandmaster in the world at the time and won the US Championship eight times.`,
      `In 1972 he defeated Boris Spassky in Reykjavik to become World Champion. The match was one of the most famous cultural events of the Cold War. Fischer did not defend the title in 1975, and Anatoly Karpov became champion by default.`,
      `Fischer's games are known for their clarity, fighting spirit and deep preparation. He died in Reykjavik in 2008.`
    ],
    points: [
      `World Champion 1972–1975.`,
      `Won the 1972 match against Spassky.`,
      `Famous for the Game of the Century at age 13.`
    ],
    diagram: { fen: `1Q6/5pk1/2p3pp/1p2N3/1b5P/1bn5/2r3P1/2K5 w - - 16 42`, caption: `The final position of the Game of the Century: 41...Rc2#.` },
    facts: [
      { label: `Born`, value: `1943, Chicago` },
      { label: `Died`, value: `2008, Reykjavik` },
      { label: `World Champion`, value: `1972–1975` },
      { label: `Known for`, value: `Clarity, preparation and fighting chess` }
    ]
  },
  {
    id: `player-kasparov`,
    category: `players`,
    title: `Garry Kasparov`,
    summary: `1963– · Russian · World Champion 1985–2000 and former highest-rated player.`,
    level: `Intermediate`,
    minutes: 6,
    tags: [`Kasparov`, `world champion`, `Deep Blue`],
    body: [
      `Garry Kasparov was born in Baku in 1963. He became World Champion in 1985 by defeating Anatoly Karpov, and he held the title until 2000, when he lost to Vladimir Kramnik.`,
      `Kasparov dominated the rating list for many years and reached a peak rating of 2851 in 1999. He is known for his aggressive, deeply prepared play and for his matches against the computer Deep Blue.`,
      `After retiring from competitive chess in 2005, he became a writer and political commentator. His games remain a benchmark for ambitious, dynamic play.`
    ],
    points: [
      `World Champion 1985–2000.`,
      `Peak rating of 2851 in 1999.`,
      `Famous for the 1997 match against Deep Blue.`
    ],
    diagram: { fen: `r1k4r/p2nb1p1/2b4p/1p1n1p2/2PP4/3Q1NB1/1P3PPP/R5K1 b - - 0 19`, caption: `The final position of Deep Blue–Kasparov, 1997, game 6.` },
    facts: [
      { label: `Born`, value: `1963, Baku` },
      { label: `World Champion`, value: `1985–2000` },
      { label: `Peak rating`, value: `2851 (1999)` },
      { label: `Known for`, value: `Dynamic play and preparation` }
    ]
  },
  {
    id: `player-polgar`,
    category: `players`,
    title: `Judit Polgár`,
    summary: `1976– · Hungarian · the strongest female player in history.`,
    level: `Intermediate`,
    minutes: 6,
    tags: [`Polgár`, `women in chess`, `tactics`],
    body: [
      `Judit Polgár was born in Budapest in 1976. She and her sisters were educated at home by their parents, who believed in intensive early training. Judit became a grandmaster at 15, breaking Bobby Fischer's record as the youngest at the time.`,
      `She chose to compete in open events rather than women-only events. She defeated many world champions, including Kasparov, Karpov and Anand, and reached a peak rating of 2735 in 2005.`,
      `Polgár is widely regarded as the strongest female chess player in history. Her tactical style and competitive record made her a pioneer.`
    ],
    points: [
      `Grandmaster at 15, a record at the time.`,
      `Peak rating of 2735 in 2005.`,
      `Defeated multiple world champions in open play.`
    ],
    diagram: { fen: `6k1/5ppp/2q5/5N2/8/8/5PPP/6K1 w - - 0 1`, caption: `Illustrative tactical position: Polgár was famous for sharp, concrete calculation.` },
    facts: [
      { label: `Born`, value: `1976, Budapest` },
      { label: `Peak rating`, value: `2735 (2005)` },
      { label: `Title`, value: `Grandmaster` },
      { label: `Known for`, value: `Tactical play and open competition` }
    ]
  },
  {
    id: `player-carlsen`,
    category: `players`,
    title: `Magnus Carlsen`,
    summary: `1990– · Norwegian · World Champion 2013–2023 and peak rating 2882.`,
    level: `Intermediate`,
    minutes: 6,
    tags: [`Carlsen`, `world champion`, `endgame`],
    body: [
      `Magnus Carlsen was born in Tønsberg, Norway, in 1990. He became a grandmaster at 13 and defeated Viswanathan Anand in 2013 to become World Champion.`,
      `Carlsen is known for his universal style, exceptional endgame technique and ability to squeeze small advantages. He reached a peak rating of 2882 in 2014, the highest ever recorded.`,
      `He held the World Championship until 2023, when he chose not to defend the title. He remains one of the strongest players in the world and a dominant figure in online chess.`
    ],
    points: [
      `World Champion 2013–2023.`,
      `Peak rating of 2882 in 2014.`,
      `Known for endgame technique and universal style.`
    ],
    diagram: { fen: `8/5p1p/8/8/8/8/1P3P1P/5K1k w - - 0 1`, caption: `Illustrative endgame: Carlsen excels at converting small endgame advantages.` },
    facts: [
      { label: `Born`, value: `1990, Tønsberg` },
      { label: `World Champion`, value: `2013–2023` },
      { label: `Peak rating`, value: `2882 (2014)` },
      { label: `Known for`, value: `Endgame technique and universal play` }
    ]
  }
];

const traps = [
  {
    id: `trap-fools`,
    category: `traps`,
    title: "Fool's mate",
    summary: `The fastest checkmate in chess: two careless pawn moves and a queen check.`,
    level: `Beginner`,
    minutes: 3,
    tags: [`mate`, `beginner`, `f2`, `f7`],
    body: [
      `Fool's mate is the quickest possible checkmate. White weakens the diagonal to the king with f3 and g4, and Black delivers Qh4#.`,
      `The trap works only if White cooperates. It is a reminder that the squares f2 and f7 are weak at the start of the game, and that the king's diagonal must be respected.`,
      `If you are White, do not push the f- and g-pawns before you have developed. If you are Black, watch for the same pattern against your own king.`
    ],
    points: [
      `f2 and f7 are weak at the start.`,
      `Do not weaken your king's diagonal without a reason.`,
      `The fastest mate is a warning, not a plan.`
    ],
    diagram: { fen: START_FEN, caption: `The starting position: two careless pawn moves can lose at once.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `f3`, note: `White weakens the e1–h4 diagonal.` },
        { san: `e5`, note: `Black opens the centre.` },
        { san: `g4`, note: `White weakens the diagonal further.` },
        { san: `Qh4#`, note: `Black mates immediately.` }
      ]
    }
  },
  {
    id: `trap-scholars`,
    category: `traps`,
    title: "Scholar's mate",
    summary: `The four-move mate that catches beginners — and how to defend against it.`,
    level: `Beginner`,
    minutes: 4,
    tags: [`mate`, `f7`, `defence`],
    body: [
      `Scholar's mate is the most common beginner trap: 1.e4 e5 2.Qh5 Nc6 3.Bc4 Nf6?? 4.Qxf7#. The queen and bishop both attack f7, and Black's last move does not defend it.`,
      `The defence is simple. After 2.Qh5, play ...Nc6 and then ...g6, kicking the queen. If White plays Qf3, develop with ...Nf6 and Black is fine. Do not defend f7 with a knight that can be pinned or deflected.`,
      `The trap is not a good opening for White. If Black knows the defence, White's queen loses time and Black gets a comfortable game.`
    ],
    points: [
      `f7 is the target; defend it or kick the queen.`,
      `After 2.Qh5, ...Nc6 and ...g6 are safe.`,
      `Do not rely on a trap against a prepared opponent.`
    ],
    diagram: { fen: START_FEN, caption: `The starting position: the trap begins with 2.Qh5.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White opens.` },
        { san: `e5`, note: `Black replies.` },
        { san: `Qh5`, note: `The queen attacks f7 and e5.` },
        { san: `Nc6`, note: `Black develops and defends e5.` },
        { san: `Bc4`, note: `White adds a second attacker to f7.` },
        { san: `Nf6`, note: `Black develops but does not defend f7.` },
        { san: `Qxf7#`, note: `White mates. The lesson: defend f7 or kick the queen with ...g6.` }
      ]
    }
  },
  {
    id: `trap-legal`,
    category: `traps`,
    title: "Légal's mate",
    summary: `A queen sacrifice on d1 followed by a knight mate on d5.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`Légal`, `queen sacrifice`, `mate`, `trap`],
    body: [
      `Légal's mate is a classic trap in the Philidor Defence. White develops the bishop to c4 and the knight to c3, then plays Nxe5. If Black greedily takes the queen with ...Bxd1, White mates with Bxf7+ and Nd5#.`,
      `The trap works because Black's king is still in the centre and White's pieces are perfectly placed. The queen is a fair price for a forced mate.`,
      `If you are Black, do not take the queen unless you have calculated the follow-up. If you are White, use the pattern only when the king is exposed.`
    ],
    points: [
      `A queen sacrifice can be correct for a forced mate.`,
      `The bishop on c4 and knights on c3/e5 create the net.`,
      `Calculate the king's escape squares before you grab material.`
    ],
    diagram: { fen: START_FEN, caption: `The starting position: the trap begins with 3.Bc4 and 4.Nc3.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White opens.` },
        { san: `e5`, note: `Black replies.` },
        { san: `Nf3`, note: `White develops.` },
        { san: `d6`, note: `The Philidor Defence.` },
        { san: `Bc4`, note: `The bishop eyes f7.` },
        { san: `Bg4`, note: `Black pins the knight.` },
        { san: `Nc3`, note: `White develops and prepares Nxe5.` },
        { san: `g6`, note: `Black weakens the dark squares.` },
        { san: `Nxe5`, note: `White offers the queen.` },
        { san: `Bxd1`, note: `Black accepts.` },
        { san: `Bxf7+`, note: `The bishop check drives the king to e7.` },
        { san: `Ke7`, note: `The king is forced to e7.` },
        { san: `Nd5#`, note: `The knight mates. The king is trapped.` }
      ]
    }
  },
  {
    id: `trap-fried-liver`,
    category: `traps`,
    title: `The Fried Liver Attack`,
    summary: `A knight sacrifice on f7 that drags the king into the open.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`Fried Liver`, `Two Knights`, `sacrifice`],
    body: [
      `The Fried Liver Attack arises in the Two Knights Defence: 1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Nxd5 6.Nxf7. White sacrifices a knight to expose the black king.`,
      `After 6...Kxf7 7.Qf3+, White has a strong attack. Black must be careful; the position is sharp and not suitable for players who have not studied it.`,
      `The trap is a good example of the power of the f7 square. If Black defends correctly with ...Na5 or ...Nd4, the attack can be contained.`
    ],
    points: [
      `The knight sacrifice on f7 exposes the king.`,
      `White gets a strong attack but not a forced win.`,
      `Black must know the defence, not just the trap.`
    ],
    diagram: { fen: `r1bq1b1r/ppp2kpp/2n5/3np3/2B5/5Q2/PPPP1PPP/RNB1K2R b KQ - 1 7`, caption: `After 7.Qf3+: the black king is exposed and White has attacking chances.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White opens.` },
        { san: `e5`, note: `Black replies.` },
        { san: `Nf3`, note: `White develops.` },
        { san: `Nc6`, note: `Black develops.` },
        { san: `Bc4`, note: `The Italian bishop.` },
        { san: `Nf6`, note: `The Two Knights Defence.` },
        { san: `Ng5`, note: `White attacks f7.` },
        { san: `d5`, note: `Black counters in the centre.` },
        { san: `exd5`, note: `White captures.` },
        { san: `Nxd5`, note: `Black recaptures.` },
        { san: `Nxf7`, note: `The Fried Liver sacrifice.` },
        { san: `Kxf7`, note: `Black accepts.` },
        { san: `Qf3+`, note: `White checks and attacks the knight on d5.` }
      ]
    }
  },
  {
    id: `trap-blackburne`,
    category: `traps`,
    title: `The Blackburne Shilling Gambit`,
    summary: `A queen sortie that looks greedy but sets a mating net on f3.`,
    level: `Advanced`,
    minutes: 5,
    tags: [`Blackburne`, `gambit`, `mate`, `trap`],
    body: [
      `The Blackburne Shilling Gambit begins 1.e4 e5 2.Nf3 Nc6 3.Bc4 Nd4. Black offers a pawn on e5. If White takes it, Black plays ...Qg5 and ...Qxg2, creating threats against the rook and the king.`,
      `The famous line ends with ...Nf3#, a smothered mate. The trap is named after Joseph Henry Blackburne, who reportedly used it to win shillings from amateurs.`,
      `The opening is not sound against correct play, but the mating pattern is worth knowing. If you are White, do not grab the pawn without calculating.`
    ],
    points: [
      `The ...Nd4 move offers a pawn as bait.`,
      `The queen sortie creates threats on g2 and e4.`,
      `The final mate is a smothered mate on f3.`
    ],
    diagram: { fen: START_FEN, caption: `The starting position: the trap begins with 3...Nd4.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White opens.` },
        { san: `e5`, note: `Black replies.` },
        { san: `Nf3`, note: `White develops.` },
        { san: `Nc6`, note: `Black develops.` },
        { san: `Bc4`, note: `White develops.` },
        { san: `Nd4`, note: `Black offers the e5 pawn.` },
        { san: `Nxe5`, note: `White accepts.` },
        { san: `Qg5`, note: `Black attacks g2 and e5.` },
        { san: `Nxf7`, note: `White grabs more material.` },
        { san: `Qxg2`, note: `Black wins the g2 pawn and threatens the rook.` },
        { san: `Rf1`, note: `White defends the rook.` },
        { san: `Qxe4+`, note: `Black checks and attacks the bishop.` },
        { san: `Be2`, note: `White blocks.` },
        { san: `Nf3#`, note: `Black mates with the knight. The king is smothered.` }
      ]
    }
  },
  {
    id: `trap-englund`,
    category: `traps`,
    title: `The Englund Gambit: the greedy queen`,
    summary: `A queen that grabs the a1 rook can get trapped on the edge of the board.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`Englund Gambit`, `queen trap`, `gambit`],
    body: [
      `The Englund Gambit begins 1.d4 e5. Black gives up a pawn for quick piece play. A common trap is the greedy queen sortie: ...Qb4+ and ...Qxb2, followed by ...Qxa1.`,
      `The problem is that the black queen can become trapped. After 6.Bc3 Qxa1, White plays 7.Bxa1 and wins the queen. Black has won a rook but lost the most valuable piece.`,
      `The lesson is simple: a queen on the edge of the board is often a target. Count the material after the whole sequence, not after the first capture.`
    ],
    points: [
      `A queen that grabs corner pawns can get trapped.`,
      `Count the material at the end of the line.`,
      `Do not confuse a rook with a queen.`
    ],
    diagram: { fen: `r1b1kbnr/pppp1ppp/2n5/4P3/8/2B2N2/P1P1PPPP/qN1QKB1R w Kkq - 0 7`, caption: `After 6...Qxa1: the black queen is deep in White territory.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `d4`, note: `White opens with the queen's pawn.` },
        { san: `e5`, note: `The Englund Gambit.` },
        { san: `dxe5`, note: `White accepts the pawn.` },
        { san: `Nc6`, note: `Black develops and attacks e5.` },
        { san: `Nf3`, note: `White defends e5.` },
        { san: `Qe7`, note: `Black prepares ...Qb4+.` },
        { san: `Bf4`, note: `White develops.` },
        { san: `Qb4+`, note: `Black checks.` },
        { san: `Bd2`, note: `White blocks.` },
        { san: `Qxb2`, note: `Black grabs a pawn.` },
        { san: `Bc3`, note: `White traps the queen.` },
        { san: `Qxa1`, note: `Black takes the rook, but the queen is lost.` }
      ]
    }
  },
  {
    id: `trap-noahs-ark`,
    category: `traps`,
    title: "Noah's Ark trap",
    summary: `A Ruy Lopez trap that strands the white bishop on b3.`,
    level: `Advanced`,
    minutes: 6,
    tags: [`Ruy Lopez`, `bishop trap`, `Noah's Ark`],
    body: [
      `Noah's Ark is a Ruy Lopez trap in which Black plays ...c5 and ...c4 to trap the white bishop on b3. The bishop has no safe square and can be lost.`,
      `The trap begins with 1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 d6 5.d4 b5 6.Bb3 Nxd4 7.Nxd4 exd4 8.Qxd4 c5 9.Qd5 Be6 10.Qc6+ Bd7 11.Qd5 c4.`,
      `The bishop on b3 is attacked by ...c4 and has no retreat. White must be careful with the early d4 push in this line.`
    ],
    points: [
      `A bishop can be trapped by pawns on the edge.`,
      `The ...c5–...c4 plan is the key.`,
      `Check the bishop's retreat squares before you advance.`
    ],
    diagram: { fen: `r2qkbnr/3b1ppp/p2p4/1p1Q4/2p1P3/1B6/PPP2PPP/RNB1K2R w KQkq - 0 12`, caption: `After 11...c4: the bishop on b3 is trapped.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White opens.` },
        { san: `e5`, note: `Black replies.` },
        { san: `Nf3`, note: `White develops.` },
        { san: `Nc6`, note: `Black develops.` },
        { san: `Bb5`, note: `The Ruy Lopez.` },
        { san: `a6`, note: `Black questions the bishop.` },
        { san: `Ba4`, note: `White keeps the pin.` },
        { san: `d6`, note: `Black solidifies e5.` },
        { san: `d4`, note: `White opens the centre.` },
        { san: `b5`, note: `Black gains space.` },
        { san: `Bb3`, note: `The bishop retreats to b3.` },
        { san: `Nxd4`, note: `Black takes the pawn.` },
        { san: `Nxd4`, note: `White recaptures.` },
        { san: `exd4`, note: `Black recaptures.` },
        { san: `Qxd4`, note: `White regains the pawn.` },
        { san: `c5`, note: `Black attacks the queen and prepares ...c4.` },
        { san: `Qd5`, note: `White centralises the queen.` },
        { san: `Be6`, note: `Black develops and attacks the queen.` },
        { san: `Qc6+`, note: `White checks.` },
        { san: `Bd7`, note: `Black blocks.` },
        { san: `Qd5`, note: `White retreats.` },
        { san: `c4`, note: `The bishop on b3 is trapped.` }
      ]
    }
  },
  {
    id: `trap-lasker`,
    category: `traps`,
    title: `The Lasker trap`,
    summary: `An Albin Countergambit trap with an underpromotion to a knight.`,
    level: `Advanced`,
    minutes: 6,
    tags: [`Lasker`, `Albin Countergambit`, `underpromotion`],
    body: [
      `The Lasker trap arises in the Albin Countergambit: 1.d4 d5 2.c4 e5 3.dxe5 d4 4.e3 Bb4+ 5.Bd2 dxe3 6.Bxb4 exf2+ 7.Ke2 fxg1=N+!.`,
      `Black promotes to a knight, not a queen. The knight gives check and opens the g1 square for the rook. After 8.Rxg1 Bg4+, Black has a strong attack.`,
      `The trap is a reminder that underpromotion can be the strongest move. It is rare, but it is legal and sometimes decisive.`
    ],
    points: [
      `Underpromotion can give a check a queen cannot give.`,
      `The Albin Countergambit creates tactical chances.`,
      `Calculate the follow-up before you promote.`
    ],
    diagram: { fen: `rn1qk1nr/ppp2ppp/8/4P3/1BP3b1/8/PP2K1PP/RN1Q1BR1 w kq - 1 9`, caption: `After 8...Bg4+: Black has a strong attack.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `d4`, note: `White opens with the queen's pawn.` },
        { san: `d5`, note: `Black blocks.` },
        { san: `c4`, note: `White challenges d5.` },
        { san: `e5`, note: `The Albin Countergambit.` },
        { san: `dxe5`, note: `White accepts.` },
        { san: `d4`, note: `Black advances the passed pawn.` },
        { san: `e3`, note: `White challenges the pawn.` },
        { san: `Bb4+`, note: `Black checks.` },
        { san: `Bd2`, note: `White blocks.` },
        { san: `dxe3`, note: `Black captures.` },
        { san: `Bxb4`, note: `White takes the bishop.` },
        { san: `exf2+`, note: `Black checks.` },
        { san: `Ke2`, note: `White must move the king.` },
        { san: `fxg1=N+`, note: `Underpromotion to a knight with check.` },
        { san: `Rxg1`, note: `White captures the knight.` },
        { san: `Bg4+`, note: `Black checks and has a strong attack.` }
      ]
    }
  }
];

const mates = [
  {
    id: `mate-back-rank`,
    category: `mates`,
    title: `Back-rank mate`,
    summary: `A rook or queen mates along the eighth rank while the king is boxed in by pawns.`,
    level: `Beginner`,
    minutes: 4,
    tags: [`back rank`, `rook`, `mate`],
    body: [
      `The back-rank mate happens when the king is trapped behind its own pawns on the back rank. A rook or queen delivers check along the rank, and the king has no escape.`,
      `The defender can prevent it by making luft with a pawn move such as h3 or g3. The attacker can also deflect the defending rook or remove the pawn shield.`,
      `In the diagram, Black's king on g8 is boxed in by the f7, g7 and h7 pawns. White's rook on d1 mates on d8.`
    ],
    points: [
      `The king needs an escape square.`,
      `Make luft with h3 or g3.`,
      `Deflect the defending rook before you invade.`
    ],
    diagram: { fen: `6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1`, caption: `White mates with Rd8#.` },
    line: {
      startFen: `6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1`,
      moves: [{ san: `Rd8#`, note: `The rook mates on the back rank.` }]
    }
  },
  {
    id: `mate-smothered`,
    category: `mates`,
    title: `Smothered mate`,
    summary: `A knight mates a king who is surrounded by his own pieces.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`smothered mate`, `knight`, `queen sacrifice`],
    body: [
      `A smothered mate is delivered by a knight against a king who is surrounded by his own pieces. The king cannot move because his own army blocks every square.`,
      `The classic pattern uses a queen sacrifice to force the rook to block the king's escape, followed by a knight mate. The queen is given up to create the cage.`,
      `In the diagram, White plays Qg8+! and Black must recapture with the rook. Then Nf7# mates; the king is smothered by the rook and pawns.`
    ],
    points: [
      `The knight delivers the mate.`,
      `The enemy pieces block the king's escape.`,
      `A queen sacrifice often sets up the cage.`
    ],
    diagram: { fen: `5r1k/4N1pp/8/6N1/8/1Q6/5PPP/6K1 w - - 0 1`, caption: `White mates with Qg8+! Rxg8 Nf7#.` },
    line: {
      startFen: `5r1k/4N1pp/8/6N1/8/1Q6/5PPP/6K1 w - - 0 1`,
      moves: [
        { san: `Qg8+`, note: `The queen sacrifices herself on g8. The knight on e7 protects her, so the king cannot capture.` },
        { san: `Rxg8`, note: `The rook is forced to capture and blocks the king's escape.` },
        { san: `Nf7#`, note: `The knight mates. The king is smothered.` }
      ]
    }
  },
  {
    id: `mate-anastasia`,
    category: `mates`,
    title: "Anastasia's mate",
    summary: `A knight controls the escape squares while a rook mates on the h-file.`,
    level: `Advanced`,
    minutes: 5,
    tags: [`Anastasia`, `rook`, `knight`, `mate`],
    body: [
      `Anastasia's mate uses a knight to control the king's escape squares on g8 and g6, while a rook delivers mate along the h-file.`,
      `The pattern is named after a character in a novel by Wilhelm Heinse, not a player. It appears in many attacking games.`,
      `In the diagram, the black king is on h7, the white rook on h5 gives check along the h-file, and the knight on e7 controls g8 and g6. The king has no escape.`
    ],
    points: [
      `The knight controls g8 and g6.`,
      `The rook mates along the h-file.`,
      `The king is trapped on the edge.`
    ],
    diagram: { fen: `8/4N1pk/8/7R/8/8/5PPP/6K1 b - - 0 1`, caption: `Anastasia's mate: the rook on h5 and the knight on e7 trap the king.` }
  },
  {
    id: `mate-arabian`,
    category: `mates`,
    title: `Arabian mate`,
    summary: `A rook and knight combine on the edge: the rook checks, the knight protects.`,
    level: `Intermediate`,
    minutes: 4,
    tags: [`Arabian mate`, `rook`, `knight`],
    body: [
      `The Arabian mate uses a rook and a knight. The rook delivers check on the edge, and the knight protects the rook and covers the king's escape squares.`,
      `The pattern is one of the oldest recorded mates. It appears in Arabian chess literature and is still common in modern games.`,
      `In the diagram, White plays Rh7#. The rook checks the king on h8, the knight on f6 protects the rook, and the king has no escape.`
    ],
    points: [
      `The rook checks on the edge.`,
      `The knight protects the rook and covers escapes.`,
      `The king is trapped in the corner.`
    ],
    diagram: { fen: `7k/6p1/5N2/8/8/8/5P2/6KR w - - 0 1`, caption: `White mates with Rh7#.` },
    line: {
      startFen: `7k/6p1/5N2/8/8/8/5P2/6KR w - - 0 1`,
      moves: [{ san: `Rh7#`, note: `The rook mates; the knight on f6 protects it and covers g8.` }]
    }
  },
  {
    id: `mate-boden`,
    category: `mates`,
    title: "Boden's mate",
    summary: `Two bishops crossfire after a queen sacrifice on c6.`,
    level: `Advanced`,
    minutes: 5,
    tags: [`Boden`, `bishops`, `queen sacrifice`],
    body: [
      `Boden's mate is delivered by two bishops attacking the king from different diagonals. The king is usually on c8, with his own pieces blocking the escape squares.`,
      `The classic sequence is Qxc6+! bxc6 Ba6#. The queen sacrifice removes the pawn on c6 and opens the a6–c8 diagonal for the bishop.`,
      `In the diagram, White's bishop on f4 controls b8 and c7, while the bishop on f1 delivers the final check on a6.`
    ],
    points: [
      `Two bishops cover different diagonals.`,
      `The queen sacrifice opens the a6–c8 diagonal.`,
      `The king is boxed in by his own pieces.`
    ],
    diagram: { fen: `2kr4/pp1p2pp/2p5/8/5B2/2Q5/5PPP/5BK1 w - - 0 1`, caption: `White mates with Qxc6+! bxc6 Ba6#.` },
    line: {
      startFen: `2kr4/pp1p2pp/2p5/8/5B2/2Q5/5PPP/5BK1 w - - 0 1`,
      moves: [
        { san: `Qxc6+`, note: `The queen sacrifices herself on c6 and checks the king.` },
        { san: `bxc6`, note: `Black is forced to recapture and opens the a6–c8 diagonal.` },
        { san: `Ba6#`, note: `The bishop mates. The other bishop covers b8 and c7.` }
      ]
    }
  },
  {
    id: `mate-legal`,
    category: `mates`,
    title: "Légal's mate",
    summary: `A queen sacrifice and a knight mate on d5.`,
    level: `Intermediate`,
    minutes: 5,
    tags: [`Légal`, `knight`, `queen sacrifice`],
    body: [
      `Légal's mate is a mating pattern that begins with a queen sacrifice. White allows ...Bxd1, then uses the bishop and two knights to mate the exposed king.`,
      `The pattern is named after François Antoine de Légal, an 18th-century French player. It is a classic example of the power of active pieces against an uncastled king.`,
      `In the line, White plays Nxe5, Black takes the queen, and White mates with Bxf7+ and Nd5#.`
    ],
    points: [
      `The queen is sacrificed to expose the king.`,
      `The bishop and knights coordinate.`,
      `The king is trapped in the centre.`
    ],
    diagram: { fen: START_FEN, caption: `The starting position: the pattern begins with 3.Bc4 and 4.Nc3.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White opens.` },
        { san: `e5`, note: `Black replies.` },
        { san: `Nf3`, note: `White develops.` },
        { san: `d6`, note: `The Philidor Defence.` },
        { san: `Bc4`, note: `The bishop eyes f7.` },
        { san: `Bg4`, note: `Black pins the knight.` },
        { san: `Nc3`, note: `White develops.` },
        { san: `g6`, note: `Black weakens the dark squares.` },
        { san: `Nxe5`, note: `White offers the queen.` },
        { san: `Bxd1`, note: `Black accepts.` },
        { san: `Bxf7+`, note: `The bishop checks.` },
        { san: `Ke7`, note: `The king is forced to e7.` },
        { san: `Nd5#`, note: `The knight mates.` }
      ]
    }
  },
  {
    id: `mate-scholars`,
    category: `mates`,
    title: "Scholar's mate",
    summary: `The queen and bishop attack f7 together. Learn it to defend against it.`,
    level: `Beginner`,
    minutes: 4,
    tags: [`Scholar's mate`, `f7`, `queen`, `bishop`],
    body: [
      `Scholar's mate is a four-move checkmate: 1.e4 e5 2.Qh5 Nc6 3.Bc4 Nf6?? 4.Qxf7#. The queen and bishop both attack f7, and Black's last move does not defend it.`,
      `The mate is easy to stop. After 2.Qh5, play ...Nc6 and ...g6. The queen must move again, and Black develops comfortably.`,
      `The pattern is worth knowing because it appears in beginner games all the time. Do not play it as your main opening, but know how to defend it.`
    ],
    points: [
      `The queen and bishop attack f7 together.`,
      `Defend with ...Nc6 and ...g6.`,
      `Do not rely on traps against prepared opponents.`
    ],
    diagram: { fen: START_FEN, caption: `The starting position: the mate begins with 2.Qh5.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `e4`, note: `White opens.` },
        { san: `e5`, note: `Black replies.` },
        { san: `Qh5`, note: `The queen attacks f7.` },
        { san: `Nc6`, note: `Black develops.` },
        { san: `Bc4`, note: `White adds a second attacker.` },
        { san: `Nf6`, note: `Black develops but does not defend f7.` },
        { san: `Qxf7#`, note: `White mates.` }
      ]
    }
  },
  {
    id: `mate-fools`,
    category: `mates`,
    title: "Fool's mate",
    summary: `The fastest mate in chess: two pawn moves and a queen check.`,
    level: `Beginner`,
    minutes: 3,
    tags: [`Fool's mate`, `queen`, `f2`, `f7`],
    body: [
      `Fool's mate is the fastest possible checkmate: 1.f3 e5 2.g4 Qh4#. White weakens the diagonal to the king, and Black delivers mate with the queen.`,
      `The mate is rare in serious play, but it is a useful reminder of the weakness of f2 and f7. Do not push the pawns in front of your king without a reason.`,
      `If you are Black, watch for the same pattern against your own king. If you are White, develop your pieces before you push pawns on the kingside.`
    ],
    points: [
      `f2 and f7 are weak squares at the start.`,
      `Do not weaken the king's diagonal.`,
      `The fastest mate is a warning, not a plan.`
    ],
    diagram: { fen: START_FEN, caption: `The starting position: two careless pawn moves can lose at once.` },
    line: {
      startFen: START_FEN,
      moves: [
        { san: `f3`, note: `White weakens the e1–h4 diagonal.` },
        { san: `e5`, note: `Black opens the centre.` },
        { san: `g4`, note: `White weakens the diagonal further.` },
        { san: `Qh4#`, note: `Black mates.` }
      ]
    }
  },
  {
    id: `mate-ladder`,
    category: `mates`,
    title: `Ladder mate`,
    summary: `Two rooks or a rook and queen climb the board and mate on the edge.`,
    level: `Beginner`,
    minutes: 4,
    tags: [`ladder mate`, `rooks`, `mate`],
    body: [
      `The ladder mate uses two heavy pieces to drive the king to the edge. One piece controls the rank or file in front of the king, and the other delivers the final check.`,
      `It is one of the easiest mates to execute with two rooks or a rook and queen. The key is to keep the pieces safe and to avoid stalemate.`,
      `In the diagram, White's rook on a7 controls the seventh rank, and the rook on b1 mates on b8.`
    ],
    points: [
      `Two heavy pieces can force the king to the edge.`,
      `Keep the pieces protected.`,
      `Avoid stalemate when the king has no moves.`
    ],
    diagram: { fen: `7k/R7/8/8/8/8/6PP/1R4K1 w - - 0 1`, caption: `White mates with Rb8#.` },
    line: {
      startFen: `7k/R7/8/8/8/8/6PP/1R4K1 w - - 0 1`,
      moves: [{ san: `Rb8#`, note: `The rook mates on the eighth rank; the other rook covers the seventh.` }]
    }
  },
  {
    id: `mate-queen`,
    category: `mates`,
    title: `King and queen mate`,
    summary: `The basic queen mate: restrict the king, bring your king, deliver the final check.`,
    level: `Beginner`,
    minutes: 4,
    tags: [`queen`, `basic mate`, `technique`],
    body: [
      `The king and queen mate is the most common basic mate. The queen cuts off squares, the king approaches, and the final check is delivered on the edge.`,
      `The danger is stalemate. When the enemy king is on the edge and has no moves, make sure he is in check before you deliver the final move.`,
      `In the diagram, White's king on g6 protects the queen on g7. The move Qg7# covers g8, h7 and h8.`
    ],
    points: [
      `Use the queen to cut off squares.`,
      `Bring your king close before the final mate.`,
      `Watch for stalemate.`
    ],
    diagram: { fen: `7k/8/6K1/8/8/8/1Q6/8 w - - 0 1`, caption: `White mates with Qg7#.` },
    line: {
      startFen: `7k/8/6K1/8/8/8/1Q6/8 w - - 0 1`,
      moves: [{ san: `Qg7#`, note: `The queen mates; the white king protects her.` }]
    }
  }
];

export const LESSONS = [...rules, ...openings, ...middlegame, ...endgames, ...tactics, ...positional, ...games, ...players, ...traps, ...mates];

export const SOURCES = [
  { label: `chess.js`, text: `Move generation and validation for every line and game in this library.`, url: `https://github.com/jhlywa/chess.js` },
  { label: `Historical games`, text: `Public-domain game scores. Dates and attributions follow the traditional record; uncertain details are marked in the text.`, url: `` },
  { label: `Piece artwork`, text: `Cburnett, Staunty, Merida and Alpha piece sets from Lichess/Wikimedia; see the credits in Settings.`, url: `https://github.com/lichess-org/lila/tree/master/public/piece` }
];

export function getLesson(id) {
  return LESSONS.find((lesson) => lesson.id === id) || null;
}

export function lessonsByCategory(categoryId) {
  return LESSONS.filter((lesson) => lesson.category === categoryId);
}

export function categoryById(id) {
  return CATEGORIES.find((category) => category.id === id) || null;
}

