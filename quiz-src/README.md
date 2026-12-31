# Quizmas

A family quiz with the questions on the telly and the answers on your phones.

**Live:** https://sfxhewitt.github.io/xmas-gift-tracker/quiz/

Open that address on the TV (a Fire TV's Silk browser is fine). It shows a QR code. Everyone scans it with their phone camera, taps their name, and the first one in is the Quizmaster, who presses Start.

## What's in a game

- **The TV shows only the question.** The choices are on the phones, and appear on the TV with the right answer once everyone is in.
- **Rounds:** General Knowledge, Movie Quotes, The Music Round, Zoomed In, Family Vote and a Double Points Finale, plus a random pick of Emoji Cinema, Flag Day, Word Up, Odd One Out and Head to Head. A Christmas round can turn up in December only.
- **Over 1,300 questions** in the style of British teatime quizzes: one clear answer, no trick wording, no politics. Nothing is asked twice in one session (games less than five hours apart, even past midnight). After that the ones asked longest ago come back first.
- **The Music Round** plays real recordings to name, plus short pieces in 36 styles from opera to grime, and mixes in song and artist questions. Clips are played only when the TV has sound.
- **Zoomed In** starts very close up on a photo and slowly pulls back.
- **A voice reads each question out** when recordings are in `quiz/voice` (`clips.json` plus one mp3 each, see `voice.mjs`). Answers open when it finishes. The recordings are made ahead of time, so no API key is ever in this public site.
- **Three lengths:** Quick (21 questions), Classic (31) and Marathon (44 or more).
- **Scoring:** 500 for a right answer plus up to 500 for speed. Three right in a row adds 100, five adds 200. Family Vote pays everyone who voted with the majority.
- **One Joker each** per game: play it before answering to double that question.
- **Twelve characters** to play as, reactions that float up the TV, a scoreboard after every round, and a podium with awards at the end.
- Up to 12 players. Latecomers can scan in mid-game. If a phone reloads it comes straight back as the same player.

The Quizmaster's phone has a ☰ menu to pause, skip ahead or end the game. In the lobby anyone can tap "Make me Quizmaster".

## The family list

The TV can show a seat and a character for each person before anybody scans in. Hand it the list once in the address:

```
https://sfxhewitt.github.io/xmas-gift-tracker/quiz/#tv=1&names=Sam:santa,Alex:elf,Jo
```

The TV keeps the list in its own browser storage and tidies it out of the address straight away. No names are stored in this code. Characters: `santa`, `mrsclaus`, `reindeer`, `robin`, `penguin`, `elf`, `snowman`, `polarbear`, `gingerbread`, `pudding`, `nutcracker`, `tree`. Leave the character off and the next free one is used.

If the TV has no list, open the same address without `tv=1` on a phone. That phone keeps the list and passes it to the TV the first time it joins. With no list at all, people just type their name.

## How it works

The TV's browser runs the game. Nothing is stored on a server. Phones and TV talk through three free public MQTT relays at once (shiftr.io, EMQX, HiveMQ); any one of them working is enough. The TV sends the whole game state every time something changes and every two seconds, and a phone re-sends its answer until the TV's state shows it arrived.

Room messages carry first names, characters and answers. Public relays and a four-letter room code are not private, so don't put anything personal in a name.

The TV saves the game as it goes, so if its page reloads it picks up where it was.

## Layout

- `../quiz/`: the built site that GitHub Pages serves. Don't edit it by hand.
- `src/js/host.js`: the game engine (no page access, so it runs under Node for tests)
- `src/js/questions.js`: the question bank and the round plans
- `src/js/tv.js`, `src/js/phone.js`: the two screens
- `src/js/avatars.js`: the characters, drawn as SVG
- `src/js/net.js`, `src/js/mqtt-lite.js`: the relay link
- `src/js/audio.js`: sound effects, background music, the voice and the music clips
- `src/js/pictures.js`, `src/js/tunes.js`, `src/js/bank4.js`: the picture and music rounds
- `media.py`: turns downloaded photos and recordings into `../quiz/pictures` and `../quiz/music`, with their credits
- `voice.mjs plan` and `voice-tools/`: list what the voice still has to say, then cut the recordings up and check every clip
- `src/css/app.css`: one stylesheet for both screens

## Build and test

```bash
npm install          # esbuild and the emoji pictures
npm run build        # writes ../quiz
npm test             # plays whole games through the engine with a fake clock
```

The build names the script and stylesheet after their contents and keeps the previous pair, so a phone holding an old page never mixes old and new.

Browser tests need a local relay and Chrome (`npm i --no-save playwright-core aedes@0.51 websocket-stream`):

```bash
node tests/broker.cjs &                 # relay on ws://127.0.0.1:9001
node tests/static.cjs .. 18099 &        # serves the repo root
node tests/e2e.cjs short 3              # a TV and six phones play a whole game
node tests/e2e-extras.cjs               # typed names, quizmaster swap, late joiner
node tests/layout.cjs 12                # photographs every TV screen with 12 players
```

`?speed=3` on the TV address runs the clock three times faster. `?broker=ws://127.0.0.1:9001` swaps the public relays for your own.

## Credits

- Emoji pictures: [Twemoji](https://github.com/jdecked/twemoji), CC-BY 4.0
- Font: [Fredoka](https://fonts.google.com/specimen/Fredoka), SIL Open Font License
- QR codes: qrcode-generator by Kazuhiko Arase, MIT
- Keep-awake: NoSleep.js by Rich Tibbett, MIT
- Photos and recordings: openly licensed or public domain, mostly from Wikimedia Commons. Each one is listed in [`quiz/credits.html`](https://sfxhewitt.github.io/xmas-gift-tracker/quiz/credits.html) (which gives answers away) and credited on the TV with its answer.
- Voice, style clips and background music: made with ElevenLabs

With a family list set, the first name on it is always the Quizmaster. Adding `reset=1` to the TV's address drops a game in progress and returns to the lobby with everyone still in.
