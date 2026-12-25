// Tunes for the Name That Tune questions. The TV plays these itself, so
// there are no sound files. Every melody here is long out of copyright:
// classical pieces, folk songs and carols.
//
// A tune is written as notes separated by spaces: "e4" is the note E in
// octave 4 for one beat, "g4:2" lasts two beats, "f#4" and "bb3" are sharps
// and flats, "r:1" is a rest. Bar lines (|) are only there to help reading.
const SEMIS = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

export function parseTune(text) {
  return text.split(/\s+/).filter((tok) => tok && tok !== '|').map((tok) => {
    const [name, len] = tok.split(':');
    const beats = len === undefined ? 1 : Number(len);
    if (!(beats > 0)) throw new Error('bad length in "' + tok + '"');
    if (name === 'r') return [null, beats];
    const m = /^([a-g])([#b]?)(\d)$/.exec(name);
    if (!m) throw new Error('bad note "' + tok + '"');
    return [12 * (Number(m[3]) + 1) + SEMIS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0), beats];
  });
}

// [id, title, group, beats per minute, notes, fact]
const RAW = [
  ['ode', 'Ode to Joy', 'classical', 132, 'e4 e4 f4 g4 | g4 f4 e4 d4 | c4 c4 d4 e4 | e4:1.5 d4:.5 d4:2', 'From Beethoven’s Ninth Symphony.'],
  ['fifth', 'Beethoven’s Fifth Symphony', 'classical', 108, 'r:.5 g4:.5 g4:.5 g4:.5 eb4:2.5 | r:.5 f4:.5 f4:.5 f4:.5 d4:3 | r:.5 g4:.5 g4:.5 g4:.5 eb4:.5 ab4:.5 ab4:.5 ab4:.5 g4:.5 eb5:.5 eb5:.5 eb5:.5 c5:2', 'Four notes, and perhaps the most famous opening in all of music.'],
  ['elise', 'Für Elise', 'classical', 144, 'e5:.5 d#5:.5 | e5:.5 d#5:.5 e5:.5 b4:.5 d5:.5 c5:.5 | a4:1 r:.5 c4:.5 e4:.5 a4:.5 | b4:1 r:.5 e4:.5 g#4:.5 b4:.5 | c5:1 r:.5 e4:.5 e5:.5 d#5:.5 | e5:.5 d#5:.5 e5:.5 b4:.5 d5:.5 c5:.5 | a4:1 r:.5 c4:.5 e4:.5 a4:.5 | b4:1 r:.5 e4:.5 c5:.5 b4:.5 | a4:2', 'Beethoven again. Nobody is quite sure who Elise was.'],
  ['bride', 'Here Comes the Bride', 'classical', 100, 'c4:1 f4:1.5 f4:.5 f4:2 | c4:1 g4:1.5 e4:.5 f4:2 | c4:1 f4:1.5 bb4:.5 bb4:1.5 a4:.5 | g4:1 f4:1.5 e4:.5 f4:2', 'Wagner’s Bridal Chorus, from his opera Lohengrin.'],
  ['nacht', 'Eine kleine Nachtmusik', 'classical', 132, 'g4:1 r:.5 d4:.5 g4:1 r:.5 d4:.5 | g4:.5 d4:.5 g4:.5 b4:.5 d5:1 r:1 | c5:1 r:.5 a4:.5 c5:1 r:.5 a4:.5 | c5:.5 a4:.5 f#4:.5 a4:.5 d4:2', 'Mozart. The name means ‘a little night music’.'],
  ['lullaby', 'Brahms’s Lullaby', 'classical', 92, 'e4:.5 e4:.5 | g4:2 e4:.5 e4:.5 | g4:2 e4:.5 g4:.5 | c5:1 b4:1.5 a4:.5 | a4:1 g4:2', 'The tune inside a million musical cot toys.'],
  ['danube', 'The Blue Danube', 'classical', 172, 'd4:1 | d4 f#4 a4 | a4:2 a5:1 | a5:1 r:1 f#5:1 | f#5:1 r:1 d4:1 | d4 f#4 a4 | a4:2 a5:1 | a5:1 r:1 g5:1 | g5:2', 'Johann Strauss’s waltz. It plays as the spaceships turn in 2001: A Space Odyssey.'],
  ['mountain', 'In the Hall of the Mountain King', 'classical', 132, 'a3:.5 b3:.5 c4:.5 d4:.5 e4:.5 c4:.5 e4:1 | d#4:.5 b3:.5 d#4:1 d4:.5 bb3:.5 d4:1 | a3:.5 b3:.5 c4:.5 d4:.5 e4:.5 c4:.5 e4:.5 a4:.5 | g4:.5 e4:.5 c4:.5 e4:.5 g4:2', 'By Grieg, from Peer Gynt. You may know it from the Alton Towers adverts.'],
  ['swan', 'Swan Lake', 'classical', 92, 'f#5:2 b4:.5 c#5:.5 d5:.5 e5:.5 | f#5:1.5 d5:.5 f#5:1.5 d5:.5 | f#5:1.5 b4:.5 d5:.5 b4:.5 g4:.5 d5:.5 | b4:3', 'From Tchaikovsky’s ballet.'],
  ['cancan', 'The Can-Can', 'classical', 168, 'c4:2 d4:.5 f4:.5 e4:.5 d4:.5 | g4 g4 g4:.5 a4:.5 e4:.5 f4:.5 | d4 d4 d4:.5 f4:.5 e4:.5 d4:.5 | c4:.5 c5:.5 b4:.5 a4:.5 g4:.5 f4:.5 e4:.5 d4:.5 | c4:2', 'Offenbach wrote it for his opera Orpheus in the Underworld.'],
  ['tell', 'The William Tell Overture', 'classical', 152, 'g4:.25 g4:.25 g4:.5 g4:.25 g4:.25 g4:.5 g4:.25 g4:.25 c5:.5 d5:.5 e5:.5 | g4:.25 g4:.25 g4:.5 g4:.25 g4:.25 c5:.5 e5:.25 e5:.25 d5:.5 b4:.5 g4:.5 | g4:.25 g4:.25 g4:.5 g4:.25 g4:.25 g4:.5 g4:.25 g4:.25 c5:.5 d5:.5 e5:.5 | g4:.25 g4:.25 c5:.5 e5:.5 g5:1 f5:.25 e5:.25 d5:.5 c5:1', 'By Rossini, and the theme to The Lone Ranger.'],
  ['toreador', 'The Toreador Song', 'classical', 112, 'g4:1 a4:.75 g4:.25 e4 e4 | e4:.75 d4:.25 e4:.75 f4:.25 e4:2 | f4:1 d4:.75 g4:.25 e4:2 | c4:1 a3:.75 d4:.25 g3:2', 'From Bizet’s opera Carmen.'],
  ['hope', 'Land of Hope and Glory', 'classical', 96, 'c5:2 b4:.5 c5:.5 d5:1 | a4:2 g4:2 | f4:2 e4:.5 f4:.5 g4:1 | d4:4', 'Elgar’s tune, sung every year at the Last Night of the Proms.'],
  ['funeral', 'Chopin’s Funeral March', 'classical', 100, 'bb3:2 bb3:1.5 bb3:.5 | bb3:2 db4:1.5 c4:.5 | c4:1.5 bb3:.5 bb3:1.5 a3:.5 | bb3:3', ''],
  ['entertainer', 'The Entertainer', 'classical', 144, 'd4:.5 d#4:.5 | e4:.5 c5:1 e4:.5 c5:1 e4:.5 c5:2.5 | c5:.5 d5:.5 d#5:.5 e5:.5 c5:.5 d5:.5 e5:1 b4:.5 d5:1 c5:2', 'Scott Joplin’s ragtime hit from 1902, and a favourite of ice-cream vans.'],
  ['morning', 'Morning Mood', 'classical', 126, 'g4:.5 e4:.5 d4:.5 c4:.5 d4:.5 e4:.5 | g4:.5 e4:.5 d4:.5 c4:.5 d4:.5 e4:.5 | g4:.5 e4:.5 g4:.5 a4:.5 e4:.5 a4:.5 | g4:.5 e4:.5 d4:.5 c4:1.5', 'By Grieg. The sound of every sunrise in every advert.'],
  ['spring', 'Spring from The Four Seasons', 'classical', 104, 'c4:.5 | e4:.5 e4:.5 e4:.5 d4:.25 c4:.25 g4:1.5 g4:.25 f4:.25 | e4:.5 e4:.5 e4:.5 d4:.25 c4:.25 g4:1.5 g4:.25 f4:.25 | e4:.5 f4:.25 g4:.25 f4:.5 e4:.5 d4:2', 'By Vivaldi.'],
  ['minuet', 'Minuet in G', 'classical', 132, 'd5:1 g4:.5 a4:.5 b4:.5 c5:.5 | d5 g4 g4 | e5:1 c5:.5 d5:.5 e5:.5 f#5:.5 | g5 g4 g4', 'Long credited to Bach, though Christian Petzold wrote it.'],

  ['twinkle', 'Twinkle, Twinkle, Little Star', 'trad', 126, 'c4 c4 g4 g4 a4 a4 g4:2 | f4 f4 e4 e4 d4 d4 c4:2', 'The alphabet song and Baa, Baa, Black Sheep share the same tune.'],
  ['birthday', 'Happy Birthday to You', 'trad', 116, 'g4:.75 g4:.25 a4 g4 c5 b4:2 | g4:.75 g4:.25 a4 g4 d5 c5:2', ''],
  ['frere', 'Frère Jacques', 'trad', 126, 'c4 d4 e4 c4 | c4 d4 e4 c4 | e4 f4 g4:2 | e4 f4 g4:2', ''],
  ['london', 'London Bridge Is Falling Down', 'trad', 132, 'g4:1.5 a4:.5 g4 f4 | e4 f4 g4:2 | d4 e4 f4:2 | e4 f4 g4:2', ''],
  ['row', 'Row, Row, Row Your Boat', 'trad', 176, 'c4:1.5 c4:1.5 | c4:1 d4:.5 e4:1.5 | e4:1 d4:.5 e4:1 f4:.5 | g4:3 | c5:.5 c5:.5 c5:.5 g4:.5 g4:.5 g4:.5 | e4:.5 e4:.5 e4:.5 c4:.5 c4:.5 c4:.5 | g4:1 f4:.5 e4:1 d4:.5 | c4:3', ''],
  ['king', 'God Save the King', 'trad', 108, 'g4 g4 a4 | f#4:1.5 g4:.5 a4 | b4 b4 c5 | b4:1.5 a4:.5 g4 | a4 g4 f#4 | g4:3', ''],
  ['auld', 'Auld Lang Syne', 'trad', 100, 'c4:1 | f4:1.5 f4:.5 f4 a4 | g4:1.5 f4:.5 g4 a4 | f4:1.5 f4:.5 a4 c5 | d5:3', 'The words are by Robert Burns.'],
  ['grace', 'Amazing Grace', 'trad', 96, 'd4:1 | g4:2 b4:.5 g4:.5 | b4:2 a4:1 | g4:2 e4:1 | d4:3', ''],
  ['saints', 'When the Saints Go Marching In', 'trad', 184, 'c4 e4 f4 g4:4 r:1 | c4 e4 f4 g4:4 r:1 | c4 e4 f4 g4:2 e4:2 c4:2 e4:2 d4:4', ''],
  ['yankee', 'Yankee Doodle', 'trad', 138, 'c4 c4 d4 e4 | c4 e4 d4 g3 | c4 c4 d4 e4 | c4:2 b3:2', ''],
  ['macdonald', 'Old MacDonald Had a Farm', 'trad', 132, 'g4 g4 g4 d4 | e4 e4 d4:2 | b4 b4 a4 a4 | g4:3', ''],
  ['sailor', 'Drunken Sailor', 'trad', 138, 'a4:1 a4:.5 a4:.5 a4:1 a4:.5 a4:.5 | a4 d4 f4 a4 | g4:1 g4:.5 g4:.5 g4:1 g4:.5 g4:.5 | g4 c4 e4 g4', ''],
  ['green', 'Greensleeves', 'trad', 160, 'a4:1 | c5:2 d5:1 | e5:1.5 f5:.5 e5:1 | d5:2 b4:1 | g4:1.5 a4:.5 b4:1 | c5:2 a4:1 | a4:1.5 g#4:.5 a4:1 | b4:2 g#4:1 | e4:2', 'Around since Tudor times, and another ice-cream van favourite.'],
  ['weasel', 'Pop Goes the Weasel', 'trad', 176, 'c4:1 c4:.5 d4:1 d4:.5 | e4:.5 g4:.5 e4:.5 c4:1.5 | c4:1 c4:.5 d4:1 d4:.5 | e4:1.5 c4:1.5 | c4:1 c4:.5 d4:1 d4:.5 | e4:.5 g4:.5 e4:.5 c4:1.5 | a4:1.5 d4:1 f4:.5 | e4:1.5 c4:1.5', ''],
  ['cucaracha', 'La Cucaracha', 'trad', 138, 'c4:.5 c4:.5 c4:.5 f4:1.5 a4:1 | c4:.5 c4:.5 c4:.5 f4:1.5 a4:1 | f4:1 f4:.5 e4:.5 e4:.5 d4:.5 d4:.5 c4:1.5', 'The title is Spanish for ‘the cockroach’.'],
  ['susanna', 'Oh! Susanna', 'trad', 132, 'c4:.5 d4:.5 | e4 g4 g4:1.5 a4:.5 | g4 e4 c4:1.5 d4:.5 | e4 e4 d4 c4 | d4:3', ''],
  ['camptown', 'Camptown Races', 'trad', 138, 'g4 g4 e4 g4 | a4 g4 e4:2 | e4 d4:3 | e4 d4:3', ''],
  ['dannyboy', 'Danny Boy', 'trad', 96, 'b3:.5 c4:.5 d4:.5 | e4:1.5 d4:.5 e4:.5 a4:.5 g4:.5 e4:.5 | d4:.5 c4:.5 a3:1.5 c4:.5 e4:.5 f4:.5 | g4:1.5 a4:.5 g4:.5 e4:.5 c4:.5 e4:.5 | d4:2.5', 'The tune is the Londonderry Air.'],
  ['daisy', 'Daisy Bell', 'trad', 104, 'g5:1.5 e5:1.5 c5:1.5 g4:1.5 | a4:.5 b4:.5 c5:.5 a4:1 c5:.5 g4:3', 'Better known by its chorus about a bicycle made for two.'],
  ['ballgame', 'Take Me Out to the Ball Game', 'trad', 176, 'c4:2 c5:1 | a4 g4 e4 | g4:3 | d4:3 | c4:2 c5:1 | a4 g4 e4 | g4:4', ''],

  ['jingle', 'Jingle Bells', 'carol', 168, 'e4 e4 e4:2 | e4 e4 e4:2 | e4 g4 c4:1.5 d4:.5 | e4:4', ''],
  ['joy', 'Joy to the World', 'carol', 108, 'c5:1 b4:.75 a4:.25 g4:1.5 f4:.5 | e4 d4 c4:1.5 g4:.5 | a4:1.5 a4:.5 b4:1.5 b4:.5 | c5:2', ''],
  ['deck', 'Deck the Halls', 'carol', 144, 'g4:1.5 f4:.5 e4 d4 | c4 d4 e4 c4 | d4:.5 e4:.5 f4:.5 d4:.5 e4:1.5 d4:.5 | c4 b3 c4:2', ''],
  ['wewish', 'We Wish You a Merry Christmas', 'carol', 160, 'd4:1 | g4:1 g4:.5 a4:.5 g4:.5 f#4:.5 | e4 e4 e4 | a4:1 a4:.5 b4:.5 a4:.5 g4:.5 | f#4 d4 d4 | b4:1 b4:.5 c5:.5 b4:.5 a4:.5 | g4:1 e4:1 d4:.5 d4:.5 | e4 a4 f#4 | g4:2', ''],
  ['silent', 'Silent Night', 'carol', 96, 'g4:1.5 a4:.5 g4:1 | e4:3 | g4:1.5 a4:.5 g4:1 | e4:3', ''],
  ['wenceslas', 'Good King Wenceslas', 'carol', 132, 'g4 g4 g4 a4 | g4 g4 d4:2 | e4 d4 e4 f#4 | g4:2 g4:2', ''],
];

export const TUNES = RAW.map(([id, title, group, bpm, notes, fact]) => {
  const parsed = parseTune(notes);
  const beats = parsed.reduce((n, x) => n + x[1], 0);
  return { id, title, group, bpm, notes: parsed, fact, secs: (beats * 60) / bpm };
});

export const tuneById = (id) => TUNES.find((t) => t.id === id);
