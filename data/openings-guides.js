// Curated instructional guides for 17 major opening families.
// Every move sequence is validated by scripts/build-openings.mjs with chess.js.
// The opening-name database itself comes from lichess-org/chess-openings (CC0).

export const GUIDES = {};

GUIDES["italian-game"] = {
  id: "italian-game",
  family: "Italian Game",
  aliases: ["italian game", "giuoco piano", "two knights defense", "two knights defence", "evans gambit"],
  eco: "C50–C59",
  character: "Open, classical, tactical",
  summary: "White develops the bishop to c4, aiming at the weak f7 square, then builds a broad pawn centre with c3 and d4. Black answers with the symmetrical ...Bc5 and ...Nf6. The Italian is the oldest practical school of development: fast pieces, king safety, and a slow build before the centre opens.",
  mainLineName: "Giuoco Piano",
  mainLine: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d3", "d6", "O-O", "O-O"],
  variations: [
    { name: "Giuoco Pianissimo", moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "d3", "Bc5", "c3", "d6", "O-O", "O-O"], note: "The modern quiet treatment. Both sides keep the tension and manoeuvre before committing pawns." },
    { name: "Evans Gambit", moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "b4", "Bxb4", "c3", "Ba5", "d4"], note: "White gives a pawn for time and a huge centre. Black must return material at the right moment." },
    { name: "Two Knights Defence", moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "d5", "exd5", "Na5"], note: "Black invites the knight fork on f7 but gives it up for rapid development and the two bishops." }
  ],
  objectives: {
    white: "Build the e4–d4 pawn duo, develop every piece, castle early, and create pressure on f7 and the black king.",
    black: "Challenge the e4 pawn, develop with ...Nf6 and ...Bc5, castle, and use ...d5 or ...Na5 to blunt White's initiative."
  },
  ideas: [
    "Play c3 and d4 only when the centre can be held; otherwise use d3 and Re1 for a slow build.",
    "The bishop on c4 watches f7, so a knight on g5 or a sacrifice on f7 is always in the air.",
    "Black often equalises with ...Na5, hitting the bishop, followed by ...c6 and ...d5.",
    "Keep the tension: early pawn exchanges usually help the side with less space."
  ],
  structures: [
    "Symmetric e4/e5 chains with c3/d3 against ...d6 and ...Bc5.",
    "White can create an isolated queen's pawn after d4 exd4 cxd4.",
    "Closed Italian centres where both sides manoeuvre behind the pawns."
  ],
  tactics: [
    "Bxf7+ followed by Ng5+ or Qb3+ in careless positions.",
    "The Fried Liver Attack after Ng5 and Nxf7.",
    "Evans Gambit lines where Black must survive a rapid d4–d5 push.",
    "Pins on the c6 knight that make ...d5 difficult."
  ],
  advantages: ["Easy, natural development", "Rich tactical chances for both sides", "Good for learning classical principles"],
  disadvantages: ["The quiet main line can become drawish", "White must avoid a premature d4", "Black can equalise with accurate play"],
  mistakes: [
    "Playing Ng5 before Black has committed to ...Nf6.",
    "Trading the c4 bishop for a knight without a concrete reason.",
    "Pushing d4 while the e4 pawn is loose.",
    "Forgetting that f7 is defended after ...Be7 and ...O-O."
  ],
  responses: {
    white: ["Meet ...Bc5 with c3 and d3, then Re1 and Nbd2.", "Against ...Nf6, consider d3 and O-O before d4.", "If Black plays ...Na5, retreat the bishop to b3 and prepare d4."],
    black: ["Answer c3 with ...Nf6 and ...d6, then castle.", "Use ...Na5 to challenge the c4 bishop.", "Play ...d5 when White's centre is overextended."]
  }
};

GUIDES["ruy-lopez"] = {
  id: "ruy-lopez",
  family: "Ruy Lopez",
  aliases: ["ruy lopez", "spanish opening", "spanish game"],
  eco: "C60–C99",
  character: "Strategic, long manoeuvring battle",
  summary: "White pins the c6 knight and pressures e5 indirectly. Black's main answer, ...a6, questions the bishop at once. The Ruy Lopez is the deepest classical opening: both sides fight for the centre over many moves, and small structural details decide the game.",
  mainLineName: "Closed Ruy Lopez",
  mainLine: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "d6", "c3", "O-O"],
  variations: [
    { name: "Berlin Defence", moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "Nf6", "O-O", "Nxe4", "d4", "Nd6", "Bxc6", "dxc6", "dxe5", "Nf5"], note: "The famous endgame line. Black gives up castling rights but gets a sound structure and the bishop pair." },
    { name: "Exchange Variation", moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Bxc6", "dxc6"], note: "White damages Black's structure; Black gets the bishop pair and open lines. A clear structural battle." },
    { name: "Marshall Attack", moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "O-O", "c3", "d5"], note: "Black sacrifices a pawn for a lasting kingside attack. White must know the theory or defend precisely." }
  ],
  objectives: {
    white: "Pressure e5, build c3 and d4, use the b1 knight via d2–f1–g3, and keep a small but lasting space advantage.",
    black: "Defend e5 solidly, expand on the queenside with ...b5, develop the c8 bishop, and free the position with ...d5 or ...c5."
  },
  ideas: [
    "The bishop on b3 is safe from ...Na5 and keeps an eye on f7.",
    "White often reroutes Nb1–d2–f1–g3, where the knight supports a kingside attack.",
    "Black's ...b5 and ...c5 expansion can create queenside play, but it weakens c6 and a6.",
    "The fight often revolves around whether White can play d4 under good conditions."
  ],
  structures: [
    "White pawns on c3, d4 and e4 against Black's e5 and d6.",
    "Black's queenside pawn majority after ...b5 and ...c5.",
    "The Berlin endgame structure with doubled c-pawns for Black."
  ],
  tactics: [
    "Bxc6 followed by Nxe5 tricks when Black's queen is misplaced.",
    "Pins along the e-file after Re1 and ...Be7.",
    "The Marshall Attack's ...Ng4 and ...Qh4 mating ideas.",
    "Queenside pawn storms with ...b4 and ...c4."
  ],
  advantages: ["Long-lasting pressure", "Excellent for learning strategy", "Flexible move orders"],
  disadvantages: ["Heavy theory load", "Black has many equalising systems", "One careless move can hand over the initiative"],
  mistakes: [
    "Playing Bxc6 too early without a follow-up.",
    "Allowing ...d5 with an easy game for Black.",
    "Leaving the e4 pawn underdefended while manoeuvring.",
    "Trading the light-squared bishop for no structural gain."
  ],
  responses: {
    white: ["Meet ...a6 with Ba4, keeping the pin.", "Against ...Nf6, castle and prepare Re1 and c3.", "If Black plays ...d6, choose between d4 and the slow Nbd2–f1 plan."],
    black: ["Use ...a6 and ...b5 to gain queenside space.", "Develop the c8 bishop with ...Bg4 or ...Bb7.", "Strike with ...d5 when White's centre is not fully coordinated."]
  }
};

GUIDES["sicilian-defence"] = {
  id: "sicilian-defence",
  family: "Sicilian Defence",
  aliases: ["sicilian defense", "sicilian defence"],
  eco: "B20–B99",
  character: "Asymmetric, sharp, counterattacking",
  summary: "Black answers 1.e4 with 1...c5, refusing a symmetric centre. The result is the most combative opening in chess: Black gets a half-open c-file and queenside play, White gets space and attacking chances. Both sides usually castle on opposite wings and race.",
  mainLineName: "Najdorf Variation",
  mainLine: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6"],
  variations: [
    { name: "Najdorf, English Attack", moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Be3", "e5", "Nb3", "Be6", "f3", "Be7", "Qd2", "O-O"], note: "White castles queenside and storms the kingside. Black counters on the c-file and with ...b5." },
    { name: "Dragon Variation", moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "g6", "Be3", "Bg7", "f3", "O-O", "Qd2", "Nc6"], note: "Black's bishop on g7 cuts across the board. White often castles long and attacks with h4–h5." },
    { name: "Sveshnikov Variation", moves: ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "e5", "Ndb5", "d6"], note: "Black accepts a backward d6 pawn and a hole on d5 in return for active pieces and the bishop pair." }
  ],
  objectives: {
    white: "Use the extra space, develop quickly, castle away from Black's pawn storm, and attack on the kingside or in the centre.",
    black: "Trade the c-pawn for White's d-pawn, use the c-file, develop the bishop actively, and create counterplay before White's attack lands."
  },
  ideas: [
    "Opposite-side castling turns the game into a race; every tempo matters.",
    "Black's ...a6 and ...e5 in the Najdorf control key squares and prepare ...b5.",
    "White's English Attack uses Be3, f3, Qd2 and long castling.",
    "The d5 square is a permanent theme: White wants a knight there, Black wants to control it."
  ],
  structures: [
    "Half-open c-file for Black after ...cxd4.",
    "Sicilian chains with Black pawns on d6 and e6 or e5.",
    "Dragon fianchetto with a kingside pawn storm on both wings."
  ],
  tactics: [
    "Exchange sacrifices on c3 to expose the white king.",
    "Bxf6 followed by Nd5 or e5 breakthroughs.",
    "The Dragon's ...Rxc3 and ...Qa5 attacking patterns.",
    "Tactics on the a6–f1 diagonal and the h8–a1 long diagonal."
  ],
  advantages: ["Unbalanced positions with winning chances for both sides", "Black avoids a drawish symmetrical game", "Rich strategic and tactical content"],
  disadvantages: ["Large theory burden", "White often gets a dangerous attack", "One slow move can lose by force"],
  mistakes: [
    "Playing too slowly while White builds a kingside attack.",
    "Trading the dark-squared bishop without a concrete plan.",
    "Allowing White's knight to settle on d5.",
    "Castling into a prepared pawn storm."
  ],
  responses: {
    white: ["Choose a system you know: English Attack, Alapin or Open Sicilian.", "Castle long only when the centre is stable.", "Use the d5 square and the f5 break to blunt Black's counterplay."],
    black: ["Develop the bishop before committing the king.", "Use ...a6 and ...b5 to create queenside play.", "Watch for White's h4–h5 and g4–g5 plans and meet them with ...h5 or ...e5."]
  }
};

GUIDES["french-defence"] = {
  id: "french-defence",
  family: "French Defence",
  aliases: ["french defense", "french defence"],
  eco: "C00–C19",
  character: "Closed, strategic, counterattacking",
  summary: "Black builds a solid pawn chain with ...e6 and ...d5, accepting a cramped light-squared bishop. White gains space with e5 and attacks on the kingside; Black attacks the base of White's chain with ...c5 and ...f6. The French rewards patience and structure.",
  mainLineName: "Classical Steinitz",
  mainLine: ["e4", "e6", "d4", "d5", "Nc3", "Nf6", "e5", "Nfd7", "f4", "c5", "Nf3", "Nc6", "Be3"],
  variations: [
    { name: "Winawer Variation", moves: ["e4", "e6", "d4", "d5", "Nc3", "Bb4", "e5", "c5", "a3", "Bxc3+", "bxc3"], note: "Black gives up the bishop pair to damage White's structure and attack the c3 pawn." },
    { name: "Tarrasch Variation", moves: ["e4", "e6", "d4", "d5", "Nd2", "c5", "exd5", "exd5", "Ngf3", "Nc6"], note: "White avoids ...Bb4 and keeps a flexible knight on d2. Black gets an isolated queen's pawn but active pieces." },
    { name: "Advance Variation", moves: ["e4", "e6", "d4", "d5", "e5", "c5", "c3", "Nc6", "Nf3", "Qb6"], note: "White fixes the centre early. Black immediately pressures d4 and the b2 pawn." }
  ],
  objectives: {
    white: "Use the e5 space advantage, attack on the kingside, and defend the d4 base while Black's bishop stays passive.",
    black: "Undermine d4 with ...c5, develop the c8 bishop via ...b6 or ...Bd7–b5, and create queenside play."
  },
  ideas: [
    "Black's light-squared bishop is the main problem; solve it with ...b6, ...Ba6 or ...Bd7–b5.",
    "The ...f6 break attacks the head of White's chain but can expose the king.",
    "White often plays f4 and Nf3, then pushes g4–g5 or f5.",
    "The c5 and d4 tension is the heart of most French positions."
  ],
  structures: [
    "White pawns on e5 and d4 against Black's e6 and d5.",
    "Locked chains where Black attacks d4 with ...c5 and ...Qb6.",
    "Isolated queen's pawn positions after ...cxd4 and ...exd5."
  ],
  tactics: [
    "Pins on the d4 pawn along the d-file.",
    "Sacrifices on f6 or g6 to open the king.",
    "The ...Qb6 and ...Bxb4+ tactical motifs.",
    "Back-rank ideas after both kings castle short."
  ],
  advantages: ["Solid and hard to crack", "Clear strategic plans", "Good winning chances with Black"],
  disadvantages: ["Cramped position", "The light-squared bishop can be a problem piece", "White can build a dangerous kingside attack"],
  mistakes: [
    "Developing the bishop to d7 without a plan to free it.",
    "Playing ...f6 too early and weakening the king.",
    "Ignoring the c5 break and allowing White a free hand.",
    "Trading into a passive endgame without compensation."
  ],
  responses: {
    white: ["Meet ...c5 with c3 and Nf3, keeping d4 defended.", "Use f4 and g4 to attack on the kingside.", "Trade the bad black bishop only when it helps your structure."],
    black: ["Play ...c5 before White consolidates.", "Free the bishop with ...b6 and ...Ba6 or ...Bd7–b5.", "Use ...f6 only when the king is safe."]
  }
};

GUIDES["caro-kann-defence"] = {
  id: "caro-kann-defence",
  family: "Caro-Kann Defence",
  aliases: ["caro-kann defense", "caro-kann defence", "caro kann"],
  eco: "B10–B19",
  character: "Solid, positional, resilient",
  summary: "Black supports ...d5 with ...c6 instead of ...e6, keeping the c8 bishop free. The Caro-Kann is one of the most reliable defences: Black accepts a slightly cramped position in return for a sound pawn structure and good endgames.",
  mainLineName: "Classical Variation",
  mainLine: ["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Bf5", "Ng3", "Bg6", "h4", "h6", "Nf3", "Nd7", "h5", "Bh7", "Bd3", "Bxd3", "Qxd3"],
  variations: [
    { name: "Advance Variation", moves: ["e4", "c6", "d4", "d5", "e5", "Bf5", "Nf3", "e6", "Be2", "c5"], note: "White fixes the centre; Black develops the bishop outside the chain and attacks e5 with ...c5." },
    { name: "Exchange Variation", moves: ["e4", "c6", "d4", "d5", "exd5", "cxd5", "Bd3", "Nc6", "c3", "Nf6"], note: "A symmetrical structure. White gets a small space edge and a clear plan with Bf4 and Nf3." },
    { name: "Panov-Botvinnik Attack", moves: ["e4", "c6", "d4", "d5", "exd5", "cxd5", "c4", "Nf6", "Nc3", "e6"], note: "White accepts an isolated queen's pawn for active pieces and attacking chances." }
  ],
  objectives: {
    white: "Use the extra space, develop actively, and attack the slightly passive black position before it equalises.",
    black: "Complete development, trade the light-squared bishop for a good white bishop, and reach a sound endgame."
  },
  ideas: [
    "Black's main achievement is developing ...Bf5 before playing ...e6.",
    "White often plays h4–h5 to gain kingside space and restrict the bishop.",
    "The ...c5 break is Black's standard way to challenge White's centre.",
    "Endgames are usually comfortable for Black because the pawn structure is healthy."
  ],
  structures: [
    "Black pawns on c6 and d5 against White's e4 and d4.",
    "Advance chains with White on e5 and Black on e6.",
    "Isolated queen's pawn positions in the Panov."
  ],
  tactics: [
    "Pins on the e-file after ...e6 and ...Be7.",
    "...Qa5+ and ...Qb6 hitting loose pawns.",
    "Knight jumps to e4 or b4 in the endgame.",
    "Tactics around the h5 pawn after h4–h5."
  ],
  advantages: ["Very solid structure", "Good endgame prospects", "Few theoretical forcing lines"],
  disadvantages: ["Slightly cramped", "White can build a long initiative", "The c8 bishop can be traded too early"],
  mistakes: [
    "Playing ...e6 too early and shutting in the bishop.",
    "Trading on e4 without a plan for the resulting structure.",
    "Allowing White a free h4–h5 clamp.",
    "Leaving the king in the centre too long."
  ],
  responses: {
    white: ["Use h4–h5 to restrict the bishop.", "Meet ...c5 with a timely dxc5 or a central push.", "Develop the dark-squared bishop actively before the endgame."],
    black: ["Develop ...Bf5 before ...e6.", "Use ...c5 to challenge the centre.", "Aim for a healthy endgame if the middlegame offers no advantage."]
  }
};

GUIDES["queens-gambit"] = {
  id: "queens-gambit",
  family: "Queen's Gambit",
  aliases: ["queen's gambit", "queens gambit", "queen's gambit declined", "queen's gambit accepted", "albin countergambit", "tarrasch defense", "tarrasch defence"],
  eco: "D06–D69",
  character: "Classical, strategic, structural",
  summary: "White offers the c4 pawn to deflect Black's d5 pawn and gain central control. Black can accept, decline, or counter with ...e5. The Queen's Gambit is the foundation of classical queen's pawn play and a masterclass in tension and structure.",
  mainLineName: "Queen's Gambit Declined, Tartakower",
  mainLine: ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5", "Be7", "e3", "O-O", "Nf3", "h6", "Bh4", "b6"],
  variations: [
    { name: "Queen's Gambit Accepted", moves: ["d4", "d5", "c4", "dxc4", "Nf3", "Nf6", "e3", "e6", "Bxc4", "c5", "O-O", "a6"], note: "Black gives up the centre but gets free development. White must regain the pawn without falling behind." },
    { name: "Chigorin Defence", moves: ["d4", "d5", "c4", "Nc6", "Nf3", "Bg4", "e3", "e6"], note: "Black develops the knight to c6 and pins with ...Bg4, accepting a slightly awkward structure for activity." },
    { name: "Albin Countergambit", moves: ["d4", "d5", "c4", "e5", "dxe5", "d4"], note: "Black sacrifices a pawn for a protected passed d4 pawn and rapid piece play." },
    { name: "Exchange Variation", moves: ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "cxd5", "exd5"], note: "A symmetrical structure where White plays the minority attack with b4–b5." }
  ],
  objectives: {
    white: "Control the centre, develop harmoniously, and use the c-file or a minority attack on the queenside.",
    black: "Hold d5, solve the c8 bishop, develop, and free the position with ...c5 or ...e5."
  },
  ideas: [
    "The c4 pawn is a gambit only in name: White can usually regain it.",
    "Black's c8 bishop is the key problem piece in the Orthodox QGD.",
    "White's minority attack with b4–b5 targets the c6 weakness.",
    "In the QGA, Black often plays ...c5 and ...a6 to hold the extra pawn or gain activity."
  ],
  structures: [
    "White pawns on d4 and e3 against Black's d5 and e6.",
    "Isolated queen's pawn positions after ...cxd4 or ...exd5.",
    "Hanging pawns on c5 and d5 in Tarrasch lines."
  ],
  tactics: [
    "Pins along the c-file and on the f6 knight.",
    "Qa4+ checks that win the c4 pawn or disrupt development.",
    "The Albin's ...d3 pawn wedge and tactical tricks on b2.",
    "Minority-attack breakthroughs with b5."
  ],
  advantages: ["Sound classical development", "Clear strategic plans", "Good endgame structures"],
  disadvantages: ["Can be passive for Black", "White often gets a small lasting edge", "Theory-heavy main lines"],
  mistakes: [
    "Releasing the central tension too early.",
    "Grabbing c4 and trying to hold it at all costs.",
    "Developing the c8 bishop to d7 without a plan.",
    "Ignoring the minority attack on the queenside."
  ],
  responses: {
    white: ["Meet ...dxc4 with e3 and Bxc4, then castle.", "Against the Orthodox QGD, use the minority attack.", "If Black plays ...c5, consider d5 or dxc5 depending on the structure."],
    black: ["Free the position with ...c5 or ...e5.", "Develop the c8 bishop via ...b6 and ...Bb7 or ...Bd7–b5.", "Trade pieces to relieve the cramped position."]
  }
};

GUIDES["kings-indian-defence"] = {
  id: "kings-indian-defence",
  family: "King's Indian Defence",
  aliases: ["king's indian defense", "kings indian defense", "king's indian defence", "kings indian defence"],
  eco: "E60–E99",
  character: "Hypermodern, dynamic, double-edged",
  summary: "Black lets White build a broad centre, then attacks it with ...e5 and a kingside pawn storm. The King's Indian is a fighting defence: White gets space on the queenside, Black gets a direct attack on the king. Both sides must know their plans.",
  mainLineName: "Classical Variation",
  mainLine: ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "Nf3", "O-O", "Be2", "e5", "O-O", "Nc6", "d5", "Ne7"],
  variations: [
    { name: "Sämisch Variation", moves: ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "f3", "O-O", "Be3", "e5", "d5"], note: "White protects the centre and prepares queenside castling. Black attacks with ...f5 and ...f4." },
    { name: "Fianchetto Variation", moves: ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "Nf3", "O-O", "g3", "Nbd7", "Bg2", "e5"], note: "White mirrors Black's bishop. The game becomes a slow manoeuvring battle with a queenside space edge for White." },
    { name: "Four Pawns Attack", moves: ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "f4", "O-O", "Nf3", "c5"], note: "White grabs maximum space. Black must hit the centre immediately before White overruns the position." }
  ],
  objectives: {
    white: "Use the space advantage, expand on the queenside, and keep the centre stable enough to survive Black's attack.",
    black: "Attack the base of White's centre with ...e5 and ...c5, then launch a kingside pawn storm with ...f5–f4."
  },
  ideas: [
    "Black's ...e5 break is the central idea; without it, Black suffocates.",
    "White often closes the centre with d5 and attacks with b4–b5 and c5.",
    "Black's kingside attack uses ...f5, ...f4, ...g5 and a rook lift to the third rank.",
    "The dark-squared bishops are the most important pieces on the board."
  ],
  structures: [
    "Locked centre with White on d5 and Black on e5.",
    "Black pawns on f5 and g6 with a kingside space advantage.",
    "White's queenside pawn majority after b4 and c5."
  ],
  tactics: [
    "...Nxe4 tricks when White's centre is loose.",
    "...f4 and ...g5 pawn sacrifices to open the king.",
    "...Nf4 and ...Qh4 attacking motifs.",
    "Queenside breakthroughs with b5 and c5."
  ],
  advantages: ["Unbalanced, fighting positions", "Clear attacking plans for Black", "Good winning chances with either colour"],
  disadvantages: ["Black can be crushed if the attack fails", "White often gets a strong queenside bind", "Requires precise move orders"],
  mistakes: [
    "Delaying ...e5 and allowing White a free hand.",
    "Attacking on the kingside without securing the centre.",
    "Trading the dark-squared bishop too early.",
    "Ignoring White's queenside pawn storm."
  ],
  responses: {
    white: ["Close the centre with d5 when Black plays ...e5.", "Attack on the queenside with b4 and c5.", "Keep a knight on the board to defend the king."],
    black: ["Play ...e5 before White consolidates.", "Meet d5 with ...Ne7 and prepare ...f5.", "Use the half-open f-file for the rook after ...f4."]
  }
};

GUIDES["london-system"] = {
  id: "london-system",
  family: "London System",
  aliases: ["london system", "london opening"],
  eco: "D02, A46–A48",
  character: "System-based, solid, easy to learn",
  summary: "White develops the dark-squared bishop to f4 before locking the pawn chain with e3. The London is a complete system: White can play the same setup against almost anything, then choose between a kingside attack and a queenside expansion.",
  mainLineName: "Main line",
  mainLine: ["d4", "d5", "Nf3", "Nf6", "Bf4", "e6", "e3", "c5", "c3", "Nc6", "Nbd2", "Bd6", "Bg3", "O-O", "Bd3"],
  variations: [
    { name: "Against the King's Indian", moves: ["d4", "Nf6", "Nf3", "g6", "Bf4", "Bg7", "e3", "d6", "h3", "O-O", "Be2"], note: "White keeps a flexible setup and avoids an early commitment in the centre." },
    { name: "Against early ...c5", moves: ["d4", "Nf6", "Nf3", "c5", "e3", "d5", "c3", "Nc6", "Nbd2"], note: "White builds the same triangle and meets ...c5 with c3, keeping the centre solid." },
    { name: "Jobava London", moves: ["d4", "d5", "Nc3", "Nf6", "Bf4", "e6", "e3", "c5"], note: "White develops the knight to c3 and keeps open the option of Qd2 and long castling." }
  ],
  objectives: {
    white: "Set up Bf4, e3, Nbd2 and Bd3, castle short, and attack on the kingside or expand with c4.",
    black: "Challenge the d4 pawn with ...c5, develop the dark-squared bishop actively, and avoid a passive position."
  },
  ideas: [
    "The bishop on f4 is outside the pawn chain and cannot be shut in.",
    "White often plays h3 and Ne5 to support a kingside attack.",
    "Black's ...Bd6 can trade the important f4 bishop, so White may play Bg3.",
    "The London is flexible: White can switch to a Stonewall or a queenside plan."
  ],
  structures: [
    "White pawns on d4 and e3 with a bishop on f4.",
    "Stonewall-like setups after c3 and Nbd2.",
    "Closed centres where White attacks on the kingside."
  ],
  tactics: [
    "Bxh7+ sacrifices when Black's king is short of defenders.",
    "Ne5 and Ndf3 attacking the kingside.",
    "Qb3 hitting b7 and d5.",
    "Tactics on the h2–b8 diagonal after Bg3."
  ],
  advantages: ["Easy to learn and play", "Solid against most defences", "Good attacking chances"],
  disadvantages: ["Can be passive if White plays without a plan", "Black can equalise with accurate ...c5 play", "The f4 bishop can be traded"],
  mistakes: [
    "Playing the setup without watching Black's ...Qb6 and ...c5.",
    "Allowing ...Bd6 to trade the f4 bishop for free.",
    "Delaying development while pushing pawns.",
    "Attacking on the kingside without a safe king."
  ],
  responses: {
    white: ["Play Bg3 when Black offers a trade with ...Bd6.", "Use Ne5 and h3 to build a kingside attack.", "Expand with c4 when Black's centre is loose."],
    black: ["Hit d4 with ...c5 as early as possible.", "Develop the dark-squared bishop to d6 or f5.", "Use ...Qb6 to pressure b2 and d4."]
  }
};

GUIDES["english-opening"] = {
  id: "english-opening",
  family: "English Opening",
  aliases: ["english opening", "english game"],
  eco: "A10–A39",
  character: "Flank strategy, flexible, positional",
  summary: "White starts with 1.c4, controlling d5 from the side. The English can become a reversed Sicilian, a symmetrical struggle, or a queen's pawn game in disguise. Its strength is flexibility: White keeps many pawn structures available.",
  mainLineName: "Four Knights, Reversed Sicilian",
  mainLine: ["c4", "e5", "Nc3", "Nf6", "Nf3", "Nc6", "g3", "d5", "cxd5", "Nxd5", "Bg2", "Nb6", "O-O", "Be7"],
  variations: [
    { name: "Symmetrical Variation", moves: ["c4", "c5", "Nf3", "Nf6", "d4", "cxd4", "Nxd4", "e6", "Nc3", "Nc6"], note: "A balanced structure. White often gets a small space edge; Black aims for piece activity." },
    { name: "Reversed Sicilian", moves: ["c4", "e5", "Nc3", "Nc6", "Nf3", "g6", "d4", "exd4", "Nxd4", "Bg7"], note: "White plays a Sicilian with an extra tempo. The plans mirror the Open Sicilian but with colours reversed." },
    { name: "Anglo-Indian", moves: ["c4", "Nf6", "Nc3", "e5", "Nf3", "Nc6", "g3", "d5"], note: "Black builds a classical centre. White fianchettoes and pressures d5 from the flank." }
  ],
  objectives: {
    white: "Control d5, fianchetto the bishop, and choose the right moment for d4 or b4.",
    black: "Build a central presence with ...e5 and ...d5, and avoid being squeezed on the queenside."
  },
  ideas: [
    "The bishop on g2 aims at d5 and the long diagonal.",
    "White often delays d4 to keep the position flexible.",
    "A queenside pawn expansion with b4 and b5 is a common plan.",
    "The English can transpose into a reversed Sicilian, a Catalan or a queen's pawn game."
  ],
  structures: [
    "Symmetrical c4/c5 structures.",
    "Reversed Sicilian chains with White on c4 and e4.",
    "Fianchetto structures with pawns on c4, d4 and e4."
  ],
  tactics: [
    "d4–d5 breakthroughs in the centre.",
    "b4–b5 queenside attacks.",
    "Tactics on the long diagonal after Bg2.",
    "Nd5 jumps when Black's centre is loose."
  ],
  advantages: ["Flexible move orders", "Good for positional players", "Avoids heavy Sicilian theory"],
  disadvantages: ["Black can equalise with a central setup", "White must avoid passive play", "Transpositions can be confusing"],
  mistakes: [
    "Playing only on the flank and ignoring the centre.",
    "Allowing Black a free ...d5 and ...e5 setup.",
    "Fianchettoing without a plan for the bishop.",
    "Pushing b4 too early and weakening c4."
  ],
  responses: {
    white: ["Meet ...e5 with Nc3 and g3, then pressure d5.", "Use d4 when Black's centre is overextended.", "Expand on the queenside with b4 and b5."],
    black: ["Build a central pawn duo with ...e5 and ...d5.", "Develop the bishop before committing the king.", "Use ...Ne7 and ...Nc6 to control d5."]
  }
};

GUIDES["scandinavian-defence"] = {
  id: "scandinavian-defence",
  family: "Scandinavian Defence",
  aliases: ["scandinavian defense", "scandinavian defence", "center counter", "centre counter"],
  eco: "B01",
  character: "Direct, open, easy to learn",
  summary: "Black challenges e4 immediately with 1...d5. After 2.exd5 Qxd5, Black gets a quick development scheme but must move the queen again. The Scandinavian is compact and practical: Black accepts a small space disadvantage for a clear, healthy structure.",
  mainLineName: "Queen to a5",
  mainLine: ["e4", "d5", "exd5", "Qxd5", "Nc3", "Qa5", "d4", "Nf6", "Nf3", "c6", "Bc4", "Bf5"],
  variations: [
    { name: "Modern Scandinavian", moves: ["e4", "d5", "exd5", "Nf6", "d4", "Nxd5", "Nf3", "Bg4", "Be2", "e6"], note: "Black recaptures with the knight and develops quickly. The queen stays home and the c8 bishop gets active." },
    { name: "Queen to d6", moves: ["e4", "d5", "exd5", "Qxd5", "Nc3", "Qd6", "d4", "Nf6", "Nf3", "c6"], note: "A solid queen placement. Black keeps the queen central but safe and prepares ...Nf6 and ...Bf5." },
    { name: "Queen to a5", moves: ["e4", "d5", "exd5", "Qxd5", "Nc3", "Qa5", "d4", "Nf6", "Nf3", "c6"], note: "The classical line. The queen pins the c3 knight and eyes the a5–e1 diagonal." }
  ],
  objectives: {
    white: "Use the extra central space, develop quickly, and attack the black queen's awkward position.",
    black: "Complete development, keep the queen safe, and use the healthy pawn structure to equalise."
  },
  ideas: [
    "Black often plays ...c6 and ...Bf5 to develop the light-squared bishop.",
    "The queen on a5 can be harassed with Bd2 and Nd5.",
    "White's extra space matters most in the middlegame.",
    "Black's structure is sound, so endgames are often comfortable."
  ],
  structures: [
    "Black pawns on c6 and e6 against White's d4 and e4.",
    "Open d-file after the queens come off.",
    "Symmetrical minor-piece setups in the Modern line."
  ],
  tactics: [
    "...Qa5+ checks and pins along the a5–e1 diagonal.",
    "...Bg4 pins on the f3 knight.",
    "...Nxd5 and ...Nxc3 exchanges to relieve the position.",
    "Tactics against the b2 pawn after ...Qb6."
  ],
  advantages: ["Easy to learn", "Healthy pawn structure", "Surprise value at club level"],
  disadvantages: ["Black loses time with the queen", "White gets a space advantage", "The queen can become a target"],
  mistakes: [
    "Moving the queen repeatedly and falling behind in development.",
    "Allowing White a free Bd2 and Nd5 attack.",
    "Trading the light-squared bishop without a plan.",
    "Leaving the king in the centre."
  ],
  responses: {
    white: ["Develop with Nc3 and d4, gaining time on the queen.", "Use Bd2 and Nd5 to challenge the a5 queen.", "Castle quickly and open the centre."],
    black: ["Develop the c8 bishop to f5 or g4.", "Play ...c6 and ...e6 for a solid structure.", "Trade pieces to reach a comfortable endgame."]
  }
};

GUIDES["pirc-defence"] = {
  id: "pirc-defence",
  family: "Pirc Defence",
  aliases: ["pirc defense", "pirc defence"],
  eco: "B07–B09",
  character: "Hypermodern, flexible, counterattacking",
  summary: "Black allows White a broad centre, then attacks it with ...e5 or ...c5. The Pirc is closely related to the King's Indian but with ...d6 played early. Black gets a compact setup and waits for the right moment to strike.",
  mainLineName: "Classical System",
  mainLine: ["e4", "d6", "d4", "Nf6", "Nc3", "g6", "Nf3", "Bg7", "Be2", "O-O", "O-O", "Bg4"],
  variations: [
    { name: "Austrian Attack", moves: ["e4", "d6", "d4", "Nf6", "Nc3", "g6", "f4", "Bg7", "Nf3", "O-O", "Bd3", "Na6"], note: "White grabs maximum space and aims for e5. Black must hit the centre with ...c5 or ...e5 quickly." },
    { name: "Classical Variation", moves: ["e4", "d6", "d4", "Nf6", "Nc3", "g6", "Nf3", "Bg7", "Be2", "O-O", "O-O", "c6"], note: "A solid setup. Black prepares ...b5 and ...Qc7 while White chooses between e5 and Re1." },
    { name: "150 Attack", moves: ["e4", "d6", "d4", "Nf6", "Nc3", "g6", "Be3", "Bg7", "Qd2", "c6"], note: "White develops the bishop to e3 and prepares long castling and a kingside attack." }
  ],
  objectives: {
    white: "Use the space advantage, build a strong centre, and attack before Black's counterplay starts.",
    black: "Stay compact, strike at the centre with ...e5 or ...c5, and use the g7 bishop's long diagonal."
  },
  ideas: [
    "Black's ...e5 break is the main equalising idea.",
    "White often plays f4 and e5 to gain kingside space.",
    "The g7 bishop supports counterplay on the queenside and centre.",
    "Black can choose between a ...c6 setup and an immediate ...e5."
  ],
  structures: [
    "White pawns on e4 and d4 against Black's d6 and g6.",
    "Austrian Attack chains with White on e5 and f4.",
    "Fianchetto structures with Black's king castled short."
  ],
  tactics: [
    "...Nxe4 tricks when White's centre is loose.",
    "...b5 and ...b4 queenside attacks.",
    "...e5 breakthroughs against the white centre.",
    "Tactics on the h6–c1 diagonal after ...Bg4."
  ],
  advantages: ["Compact and flexible", "Good counterattacking chances", "Less theory than the Sicilian"],
  disadvantages: ["White can build a dangerous space advantage", "Black can be passive if the break is delayed", "The king's position can become cramped"],
  mistakes: [
    "Delaying ...e5 or ...c5 and allowing White a free hand.",
    "Trading the g7 bishop without a concrete reason.",
    "Playing ...Bg4 without considering the h6–c1 diagonal.",
    "Castling into a kingside pawn storm."
  ],
  responses: {
    white: ["Play f4 and e5 to gain space.", "Meet ...e5 with dxe5 and Nf3.", "Use the Austrian Attack if you want a sharp game."],
    black: ["Strike with ...e5 before White consolidates.", "Use ...c6 and ...b5 for queenside play.", "Keep the g7 bishop active for the long diagonal."]
  }
};

GUIDES["dutch-defence"] = {
  id: "dutch-defence",
  family: "Dutch Defence",
  aliases: ["dutch defense", "dutch defence", "stonewall dutch"],
  eco: "A80–A99",
  character: "Aggressive, unbalanced, kingside space",
  summary: "Black plays 1...f5, claiming space on the kingside and preparing a direct attack. The Dutch is one of the few defences where Black can play for a win from move one. White often responds with g3 and Bg2, aiming at the weakened e6 and d5 squares.",
  mainLineName: "Leningrad System",
  mainLine: ["d4", "f5", "g3", "Nf6", "Bg2", "e6", "Nf3", "Be7", "O-O", "O-O", "c4", "d6", "Nc3"],
  variations: [
    { name: "Stonewall Variation", moves: ["d4", "f5", "g3", "Nf6", "Bg2", "e6", "Nf3", "d5", "O-O", "Bd6", "c4", "c6"], note: "Black builds a solid wall on d5 and e6 and attacks the kingside. The e6 bishop is the problem piece." },
    { name: "Leningrad Variation", moves: ["d4", "f5", "g3", "Nf6", "Bg2", "g6", "Nf3", "Bg7", "O-O", "O-O", "c4", "d6"], note: "Black fianchettoes and aims for ...e5. The position can become a reversed King's Indian." },
    { name: "Classical Variation", moves: ["d4", "f5", "e4", "fxe4", "Nc3", "Nf6", "f3", "d5"], note: "White sacrifices a pawn for rapid development and open lines. Black must defend accurately." }
  ],
  objectives: {
    white: "Control the centre, exploit the weakened e6 and d5 squares, and keep Black's bishop passive.",
    black: "Build a kingside attack, control e4, and use the f-file and the g7 bishop for counterplay."
  },
  ideas: [
    "Black's ...f5 pawn controls e4 and supports a kingside pawn storm.",
    "White often plays d5 to close the centre and attack on the queenside.",
    "The Stonewall bishop on e6 is Black's main problem piece.",
    "In the Leningrad, Black aims for ...e5 and a kingside attack."
  ],
  structures: [
    "Stonewall with Black pawns on d5, e6 and f5.",
    "Leningrad fianchetto with Black pawns on f5 and g6.",
    "Classical Dutch with an open f-file after ...fxe4."
  ],
  tactics: [
    "...Bxh2+ sacrifices when the white king is exposed.",
    "...f4 and ...g5 pawn storms.",
    "...Ne4 jumps supported by ...f5.",
    "Tactics on the a7–g1 diagonal after ...Qh4."
  ],
  advantages: ["Active, fighting play", "Kingside attacking chances", "Unusual positions for opponents"],
  disadvantages: ["The king can be weakened by ...f5", "The e6 bishop can be passive", "White can gain a strong centre"],
  mistakes: [
    "Playing ...f5 without preparing the king's safety.",
    "Allowing White a free e4–e5 clamp.",
    "Trading the dark-squared bishop too early.",
    "Attacking on the kingside while the centre is unstable."
  ],
  responses: {
    white: ["Play g3 and Bg2 to pressure d5 and e6.", "Use d5 to close the centre and attack on the queenside.", "Meet ...f4 with e4 or Ne2, keeping the king safe."],
    black: ["Develop the bishop to b7 or d7 before ...e6.", "Use the f-file for the rook after ...f4.", "Keep the king safe before launching the pawn storm."]
  }
};

GUIDES["slav-defence"] = {
  id: "slav-defence",
  family: "Slav Defence",
  aliases: ["slav defense", "slav defence", "semi-slav defense", "semi-slav defence", "semi slav"],
  eco: "D10–D19",
  character: "Solid, classical, structural",
  summary: "Black supports ...d5 with ...c6, keeping the c8 bishop free. The Slav is one of the most reliable answers to the Queen's Gambit: Black holds the centre, develops actively, and often expands with ...b5. The Semi-Slav adds ...e6 and sharpens the game.",
  mainLineName: "Main line",
  mainLine: ["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "dxc4", "a4", "Bf5", "e3", "e6", "Bxc4", "Bb4"],
  variations: [
    { name: "Geller Gambit", moves: ["d4", "d5", "c4", "c6", "Nc3", "dxc4", "e4", "b5", "a4", "b4"], note: "White sacrifices a pawn for a strong centre and open lines. Black must survive the initiative." },
    { name: "Semi-Slav, Meran", moves: ["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "e6", "e3", "Nbd7", "Bd3", "dxc4", "Bxc4", "b5"], note: "Black grabs the c4 pawn and expands on the queenside. White gets a central majority and attacking chances." },
    { name: "Exchange Slav", moves: ["d4", "d5", "c4", "c6", "cxd5", "cxd5", "Nc3", "Nf6"], note: "A symmetrical structure. White plays Bf4, e3 and Nf3; Black aims for ...Bf5 and ...e6." }
  ],
  objectives: {
    white: "Use the central space, develop actively, and exploit the weakened b7 and c6 squares.",
    black: "Hold d5, develop the c8 bishop, and expand on the queenside with ...b5."
  },
  ideas: [
    "The Slav bishop on f5 is active before ...e6 closes the position.",
    "Black often plays ...dxc4 followed by ...b5 to hold the pawn.",
    "White's a4 pawn stops ...b5 and fixes the queenside structure.",
    "In the Semi-Slav, Black aims for ...e5 or ...c5 to free the position."
  ],
  structures: [
    "Black pawns on c6 and d5 against White's c4 and d4.",
    "Semi-Slav structures with Black on e6 and d5.",
    "Queenside pawn majorities after ...dxc4 and ...b5."
  ],
  tactics: [
    "...Bxb1 and ...Qa5+ tricks in the Geller.",
    "...Ne4 jumps supported by ...f5.",
    "Tactics on the a4–e8 diagonal after ...Bb4.",
    "Queenside pawn breaks with ...c5 and ...e5."
  ],
  advantages: ["Very solid", "Active bishop play", "Good endgame structures"],
  disadvantages: ["White can build a space advantage", "The c6 pawn can become a target", "Semi-Slav theory is sharp"],
  mistakes: [
    "Playing ...e6 before developing the c8 bishop.",
    "Allowing White a free e4 push.",
    "Trading on c4 without a plan to hold the pawn.",
    "Ignoring the a4–b5 clamp."
  ],
  responses: {
    white: ["Play a4 to stop ...b5.", "Develop with e3 and Bxc4, then castle.", "Use e4 to gain central space in the Geller."],
    black: ["Develop ...Bf5 before ...e6.", "Use ...b5 to expand on the queenside.", "Meet e4 with ...b4 and ...e5 counterplay."]
  }
};

GUIDES["kings-gambit"] = {
  id: "kings-gambit",
  family: "King's Gambit",
  aliases: ["king's gambit", "kings gambit"],
  eco: "C30–C39",
  character: "Romantic, sharp, tactical",
  summary: "White offers the f4 pawn to deflect Black's e5 pawn and open the f-file. The King's Gambit is the most famous romantic opening: White gets rapid development and attacking chances, Black gets an extra pawn and must defend accurately.",
  mainLineName: "Modern Defence",
  mainLine: ["e4", "e5", "f4", "exf4", "Nf3", "d5", "exd5", "Nf6", "Bc4", "Nxd5", "O-O", "Be7", "d4", "O-O"],
  variations: [
    { name: "Kieseritzky Gambit", moves: ["e4", "e5", "f4", "exf4", "Nf3", "g5", "h4", "g4", "Ne5", "Nf6", "Bc4", "d5", "exd5", "Bd6"], note: "One of the sharpest lines in chess. White sacrifices a knight for a strong centre and open lines." },
    { name: "Bishop's Gambit", moves: ["e4", "e5", "f4", "exf4", "Bc4", "Nf6", "Nc3", "c6"], note: "White develops the bishop first and avoids the knight's exposure. Black holds the extra pawn but must be careful." },
    { name: "Falkbeer Countergambit", moves: ["e4", "e5", "f4", "d5", "exd5", "e4"], note: "Black refuses the gambit and strikes in the centre. The position opens quickly and both kings can become exposed." }
  ],
  objectives: {
    white: "Open the f-file, develop rapidly, and attack the black king before Black consolidates the extra pawn.",
    black: "Hold the extra pawn, complete development, and counterattack in the centre."
  },
  ideas: [
    "White's f-file becomes a highway for the rook after castling.",
    "Black often returns the pawn at the right moment to equalise.",
    "The d4 push is White's main central idea.",
    "Black's king can be safer on the queenside in sharp lines."
  ],
  structures: [
    "White pawns on e4 and f4 against Black's e5 and f5.",
    "Open f-file after ...exf4 and ...g5.",
    "Central pawn duels after ...d5."
  ],
  tactics: [
    "Bxf7+ sacrifices to expose the king.",
    "Nxg5 and Nxf7 knight raids.",
    "...Qh4+ checks and mating threats.",
    "The Muzio Gambit's knight sacrifice on f7."
  ],
  advantages: ["Rapid development", "Dangerous attacking chances", "Surprise value"],
  disadvantages: ["White can end up a pawn down", "Black can equalise with accurate defence", "The king can become exposed"],
  mistakes: [
    "Grabbing pawns instead of developing.",
    "Allowing Black a free ...d5 counterattack.",
    "Castling into an open file.",
    "Playing the gambit without knowing the main traps."
  ],
  responses: {
    white: ["Develop with Nf3, Bc4 and d4 before attacking.", "Use the open f-file for the rook.", "Avoid early queen sorties that leave the king exposed."],
    black: ["Return the pawn at the right moment to equalise.", "Counter in the centre with ...d5.", "Keep the king safe and complete development."]
  }
};

GUIDES["vienna-game"] = {
  id: "vienna-game",
  family: "Vienna Game",
  aliases: ["vienna game", "vienna gambit"],
  eco: "C25–C29",
  character: "Aggressive, flexible, tactical",
  summary: "White develops the knight to c3 before committing to f4. The Vienna keeps the King's Gambit attacking spirit but with a safer move order. White can choose a quiet build or the sharp Vienna Gambit.",
  mainLineName: "Quiet Vienna",
  mainLine: ["e4", "e5", "Nc3", "Nf6", "Bc4", "Nc6", "d3", "Bc5", "Nf3", "d6", "O-O", "O-O"],
  variations: [
    { name: "Vienna Gambit", moves: ["e4", "e5", "Nc3", "Nc6", "f4", "exf4", "Nf3", "g5"], note: "White offers the f4 pawn for a strong centre and attacking chances. Black must defend precisely." },
    { name: "Frankenstein-Dracula", moves: ["e4", "e5", "Nc3", "Nf6", "Bc4", "Nxe4", "Qh5", "Nd6", "Bb3", "Nc6", "Nb5", "g6", "Qf3", "f5", "Qd5", "Qe7", "Nxc7+", "Kd8", "Nxa8"], note: "A famous sharp line where White's queen and knight create chaos. Black must know the theory." },
    { name: "Vienna Gambit Declined", moves: ["e4", "e5", "Nc3", "Nf6", "f4", "d5"], note: "Black strikes in the centre instead of accepting the pawn. The position becomes open and tactical." }
  ],
  objectives: {
    white: "Build a strong centre, develop quickly, and attack on the kingside with f4 and Nf3.",
    black: "Challenge the centre, avoid a passive position, and use the extra pawn if White sacrifices it."
  },
  ideas: [
    "The knight on c3 supports e4 and prepares f4.",
    "White often plays Bc4 and d3 for a slow build.",
    "The Vienna Gambit aims for fxe5 and a strong centre.",
    "Black can equalise with ...d5 or ...Nc6 and ...Bc5."
  ],
  structures: [
    "White pawns on e4 and f4 against Black's e5.",
    "Quiet structures with d3 and Bc4.",
    "Open centres after ...d5."
  ],
  tactics: [
    "Qh5 and Nb5 attacking the f7 and c7 squares.",
    "Nxc7+ and Nxa8 knight raids.",
    "Bxf7+ sacrifices.",
    "...Nd4 and ...Bg4 counterattacks."
  ],
  advantages: ["Flexible move order", "Good attacking chances", "Less theory than the King's Gambit"],
  disadvantages: ["Black can equalise with ...d5", "The queen can be exposed in sharp lines", "White must avoid a passive setup"],
  mistakes: [
    "Playing Qh5 too early without support.",
    "Allowing Black a free ...d5.",
    "Attacking on the kingside without developing.",
    "Trading the c4 bishop without a plan."
  ],
  responses: {
    white: ["Use f4 to gain space when Black is passive.", "Develop with Bc4 and Nf3 before attacking.", "Keep the queen safe in sharp lines."],
    black: ["Strike with ...d5 to challenge the centre.", "Develop with ...Nc6 and ...Bc5.", "Avoid grabbing pawns and falling behind in development."]
  }
};

GUIDES["scotch-game"] = {
  id: "scotch-game",
  family: "Scotch Game",
  aliases: ["scotch game", "scotch opening", "scotch gambit"],
  eco: "C44–C45",
  character: "Open, direct, classical",
  summary: "White plays d4 on move three, immediately challenging Black's e5 pawn. The Scotch opens the centre early and leads to free piece play. It is a practical choice for players who want an open game without the theory of the Ruy Lopez.",
  mainLineName: "Classical Variation",
  mainLine: ["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4", "Bc5", "Be3", "Qf6", "c3", "Nge7", "Bc4"],
  variations: [
    { name: "Mieses Variation", moves: ["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4", "Nf6", "Nxc6", "bxc6", "e5", "Qe7", "Qe2", "Nd5", "c4", "Ba6"], note: "Black recaptures with the b-pawn and gets open lines. White must handle the pawn structure carefully." },
    { name: "Scotch Gambit", moves: ["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Bc4", "Nf6", "O-O"], note: "White avoids the knight exchange and develops rapidly. Black can hold the pawn but must be accurate." },
    { name: "Classical, 4...Bc5", moves: ["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4", "Bc5", "Nb3", "Bb6", "Nc3", "Nf6"], note: "A solid setup. White gains space on the queenside; Black develops harmoniously." }
  ],
  objectives: {
    white: "Open the centre, develop actively, and use the space advantage after Nxd4.",
    black: "Equalise with active piece play and use the open lines to create counterplay."
  },
  ideas: [
    "White's knight on d4 is strong but can be challenged with ...Bc5 and ...Qf6.",
    "Black often plays ...Nge7 and ...d6 to complete development.",
    "The open e-file and d-file are the main tactical highways.",
    "White can choose between a quiet build and the Scotch Gambit."
  ],
  structures: [
    "Symmetric e4/e5 structures after the central exchange.",
    "Open d-file and e-file.",
    "White pawns on c3 and e4 against Black's d6 and e5."
  ],
  tactics: [
    "Nxc6 followed by e5 forks.",
    "Bc4 and Qf3 attacking f7.",
    "...Qf6 hitting d4 and b2.",
    "Tactics on the a2–g8 diagonal after ...Ba6."
  ],
  advantages: ["Open, active positions", "Less theory than the Ruy Lopez", "Good development for both sides"],
  disadvantages: ["Black can equalise comfortably", "White's centre can be challenged", "The queen can become exposed"],
  mistakes: [
    "Trading too many pieces and drifting into a draw.",
    "Playing e5 too early and weakening d5.",
    "Ignoring Black's ...Qf6 pressure on d4.",
    "Developing the bishop passively."
  ],
  responses: {
    white: ["Meet ...Bc5 with Be3 and c3, keeping the centre.", "Use the open files for the rooks.", "Choose the Scotch Gambit for a sharper game."],
    black: ["Play ...Bc5 and ...Qf6 to pressure d4.", "Develop with ...Nge7 and ...d6.", "Trade pieces to neutralise White's space."]
  }
};

GUIDES["catalan-opening"] = {
  id: "catalan-opening",
  family: "Catalan Opening",
  aliases: ["catalan opening", "catalan"],
  eco: "E00–E09",
  character: "Positional, long-term pressure",
  summary: "White combines the queen's pawn opening with a kingside fianchetto. The Catalan bishop on g2 exerts long-term pressure on the queenside and the centre. It is a favourite of positional players who want a lasting initiative without early forcing lines.",
  mainLineName: "Closed Catalan",
  mainLine: ["d4", "Nf6", "c4", "e6", "g3", "d5", "Bg2", "Be7", "Nf3", "O-O", "O-O", "dxc4", "Qc2", "a6", "Qxc4", "b5", "Qc2", "Bb7"],
  variations: [
    { name: "Open Catalan", moves: ["d4", "Nf6", "c4", "e6", "g3", "d5", "Bg2", "dxc4", "Nf3", "Be7", "O-O", "O-O"], note: "Black takes the c4 pawn and tries to hold it. White gets a strong centre and pressure on the queenside." },
    { name: "Closed Catalan", moves: ["d4", "Nf6", "c4", "e6", "g3", "d5", "Bg2", "Be7", "Nf3", "O-O", "O-O", "Nbd7", "Qc2", "c6"], note: "A slow manoeuvring battle. White pressures the queenside; Black seeks ...e5 or ...c5." },
    { name: "Against ...Bb4+", moves: ["d4", "Nf6", "c4", "e6", "g3", "d5", "Bg2", "Bb4+", "Bd2", "Be7"], note: "Black checks before developing the bishop. White blocks with Bd2 and keeps the structure flexible." }
  ],
  objectives: {
    white: "Pressure the queenside with the g2 bishop, regain the c4 pawn, and build a lasting positional advantage.",
    black: "Hold the c4 pawn or gain activity, free the position with ...e5 or ...c5, and avoid a passive defence."
  },
  ideas: [
    "The g2 bishop is the soul of the Catalan; keep it active.",
    "White often plays Qc2 and Qxc4 to regain the pawn.",
    "Black's ...b5 and ...Bb7 can hold the extra pawn but weaken the queenside.",
    "The ...e5 break is Black's main route to equality."
  ],
  structures: [
    "White pawns on c4, d4 and g3 with a fianchettoed bishop.",
    "Open Catalan structures with an isolated c4 pawn for Black.",
    "Closed centres with slow queenside pressure."
  ],
  tactics: [
    "Qa4+ checks to regain the c4 pawn.",
    "Ne5 jumps supported by the g2 bishop.",
    "Tactics on the long diagonal after ...b5 and ...Bb7.",
    "Exchange sacrifices on c4 or b5."
  ],
  advantages: ["Long-term pressure", "Safe king position", "Good endgame prospects"],
  disadvantages: ["Black can equalise with ...e5", "The c4 pawn can become a target", "Slow play can allow counterplay"],
  mistakes: [
    "Releasing the central tension too early.",
    "Allowing Black a free ...e5 break.",
    "Trading the g2 bishop without a plan.",
    "Chasing the c4 pawn at the cost of development."
  ],
  responses: {
    white: ["Use Qc2 and Qxc4 to regain the pawn.", "Meet ...e5 with dxe5 and Nf3.", "Keep the g2 bishop active for long-term pressure."],
    black: ["Play ...e5 to free the position.", "Hold c4 with ...b5 and ...Bb7 if you can defend the weaknesses.", "Develop the queen's knight to d7 before committing."]
  }
};

// __APPEND_GUIDES__
