// The question bank and the game planner. No page access here, so the engine
// and its tests can import it under Node.
//
// Multiple choice rows: [question, correct, wrong, wrong, wrong, fact]
// The options are shuffled each time a question is asked.
import { hash, shuffle } from './util.js';
import { QUOTES, SONG_EMOJI, ARTISTS, FLAGS, SCRAMBLE, VOWELS, ODD, VERSUS } from './bank2.js';
import { MIX2, VOTE2, VERSUS2, ODD2, ARTISTS2 } from './bank3.js';
import { GENRES, ARTISTS3 } from './bank4.js';
import { TUNES } from './tunes.js';
import { PICTURES, slug } from './pictures.js';
import { CREDITS } from './credits.js';

const XMAS = [
  ["In the song ‘The Twelve Days of Christmas’, what is given on the fifth day?", "Five gold rings", "Five calling birds", "Five French hens", "Five geese a-laying", "Counting every repeat, the song hands over 364 gifts in total."],
  ["Which country sends the Christmas tree that stands in London’s Trafalgar Square every year?", "Norway", "Sweden", "Canada", "Germany", "It has been a thank-you for Britain’s help in the Second World War since 1947."],
  ["What colour are the berries on mistletoe?", "White", "Red", "Black", "Purple", ""],
  ["In ‘A Christmas Carol’, what is Scrooge’s first name?", "Ebenezer", "Jacob", "Bartholomew", "Tobias", "Jacob is his dead business partner, Marley."],
  ["Which of Santa’s reindeer shares its name with the Roman god of love?", "Cupid", "Comet", "Dasher", "Vixen", ""],
  ["What was traditionally hidden inside a Christmas pudding for luck?", "A silver sixpence", "A walnut", "A bay leaf", "A sugar mouse", ""],
  ["Which plant with bright red leaves is known as the ‘Christmas star’?", "Poinsettia", "Amaryllis", "Cyclamen", "Hellebore", "It comes from Mexico, and the red parts are leaves, not petals."],
  ["In ‘Home Alone’, where is Kevin’s family flying to when they leave him behind?", "Paris", "London", "Rome", "New York", ""],
  ["In the UK, what is a ‘pig in a blanket’?", "A sausage wrapped in bacon", "A sausage baked in pastry", "Ham wrapped in cabbage", "A pork chop in batter", "In the United States the blanket is pastry."],
  ["Which carol did soldiers on both sides famously sing during the Christmas truce of 1914?", "Silent Night", "Jingle Bells", "Away in a Manger", "Good King Wenceslas", "German troops sang it as ‘Stille Nacht’."],
  ["St Nicholas, the real man behind Santa Claus, was born in which modern-day country?", "Turkey", "Finland", "Greece", "Italy", "He was a bishop in Myra, on what is now Turkey’s south coast."],
  ["What is the name of the Grinch’s dog?", "Max", "Rex", "Buddy", "Scamp", ""],
  ["Which monarch gave the UK’s first televised Christmas broadcast, in 1957?", "Elizabeth II", "George VI", "George V", "Edward VIII", ""],
  ["‘Feliz Navidad’ means ‘Merry Christmas’ in which language?", "Spanish", "Italian", "Portuguese", "French", ""],
  ["Which Christmas ballet features the Sugar Plum Fairy?", "The Nutcracker", "Swan Lake", "The Sleeping Beauty", "Coppélia", ""],
  ["How many ghosts visit Scrooge in ‘A Christmas Carol’, counting Jacob Marley?", "Four", "Three", "Two", "Five", "Marley first, then Christmas Past, Present and Yet to Come."],
  ["Which drink’s Christmas lorry advert announces that ‘Holidays are coming’?", "Coca-Cola", "Pepsi", "Irn-Bru", "Fanta", ""],
  ["In the film ‘Elf’, which city does Buddy travel to in search of his dad?", "New York", "Chicago", "Boston", "Los Angeles", ""],
  ["Which is the best-selling Christmas single of all time worldwide?", "White Christmas", "Last Christmas", "All I Want for Christmas Is You", "Do They Know It’s Christmas?", "Bing Crosby’s recording has sold an estimated 50 million copies."],
  ["Which of these reindeer is NOT named in the poem ‘’Twas the Night Before Christmas’?", "Rudolph", "Blitzen", "Prancer", "Comet", "Rudolph only arrived in 1939, more than a century after the poem."],
  ["The Christmas cracker was invented in the 1840s by a sweet maker in which city?", "London", "Paris", "Vienna", "Edinburgh", "Tom Smith added the bang to help sell his bon-bons."],
  ["Which fish is the traditional Christmas Eve dinner in Poland and Czechia?", "Carp", "Cod", "Salmon", "Herring", "Some families keep it swimming in the bath until the big day."],
  ["Which fruit is used to make a Christingle?", "An orange", "An apple", "A lemon", "A pear", "The orange stands for the world and the candle for light."],
  ["Who plays the Prime Minister in the film ‘Love Actually’?", "Hugh Grant", "Colin Firth", "Liam Neeson", "Alan Rickman", ""],
  ["What is the title of Band Aid’s 1984 Christmas number one?", "Do They Know It’s Christmas?", "Feed the World", "Last Christmas", "Merry Christmas Everyone", "Plenty of people think it’s called Feed the World, the slogan on the record sleeve."],
  ["Which country is credited with starting the tradition of the Christmas tree?", "Germany", "England", "Sweden", "The United States", "Prince Albert helped make it fashionable in Britain."],
  ["In the UK, Twelfth Night is traditionally the deadline for doing what?", "Taking down the decorations", "Sending thank-you cards", "Finishing the leftovers", "Opening the last present", ""],
  ["Which of these is NOT a traditional name for one of the Three Wise Men?", "Barnabas", "Caspar", "Melchior", "Balthazar", ""],
  ["What is Father Christmas called in France?", "Père Noël", "Papa Natale", "Sinterklaas", "Weihnachtsmann", ""],
  ["Christmas Island, the Australian territory, is in which ocean?", "The Indian Ocean", "The Pacific Ocean", "The Atlantic Ocean", "The Southern Ocean", "It was named by a ship’s captain who sailed past on Christmas Day 1643."],
  ["Turkeys are native to which continent?", "North America", "Asia", "Africa", "Europe", ""],
  ["Which tub of chocolates contains ‘The Purple One’?", "Quality Street", "Roses", "Heroes", "Celebrations", ""],
  ["How many segments are there in a Terry’s Chocolate Orange?", "20", "12", "16", "24", ""],
  ["Boxing Day is also the feast day of which saint?", "St Stephen", "St Nicholas", "St Andrew", "St Thomas", "Which is why Good King Wenceslas looked out on the Feast of Stephen."],
];

const MIX = {
  general: ['General Knowledge', [
    ["How many sides does a 50p coin have?", "Seven", "Five", "Six", "Eight", ""],
    ["In the phonetic alphabet, which word stands for the letter Q?", "Quebec", "Queen", "Quartz", "Quiver", ""],
    ["What colour is the ‘black box’ flight recorder on an aeroplane?", "Orange", "Black", "Yellow", "Red", "Bright orange makes it easier to find after a crash."],
    ["What is the collective noun for a group of crows?", "A murder", "A parliament", "A gaggle", "A clowder", "A parliament is owls, a gaggle is geese and a clowder is cats."],
    ["Which blood type is known as the universal donor?", "O negative", "AB positive", "A positive", "B negative", ""],
    ["A baker’s dozen is how many?", "13", "11", "12", "14", ""],
    ["How many squares are there on a chessboard?", "64", "49", "81", "100", ""],
    ["What does a Geiger counter measure?", "Radiation", "Earthquakes", "Wind speed", "Sound", ""],
    ["In Roman numerals, what number is XL?", "40", "60", "90", "15", ""],
    ["How many minutes are there in a full day?", "1,440", "1,240", "2,400", "3,600", ""],
    ["Which of these is NOT an anagram of LISTEN?", "LENTIL", "SILENT", "TINSEL", "ENLIST", ""],
    ["What comes next: 1, 1, 2, 3, 5, 8…?", "13", "10", "11", "12", "Each number is the two before it added together."],
    ["How many letters are there in the Greek alphabet?", "24", "22", "26", "28", ""],
    ["What do we call a word or phrase that reads the same backwards as forwards?", "A palindrome", "An anagram", "An acronym", "A homophone", ""],
  ]],
  science: ['Science & Nature', [
    ["Roughly how long does light from the Sun take to reach Earth?", "8 minutes", "8 seconds", "1 hour", "1 day", ""],
    ["How many hearts does an octopus have?", "Three", "One", "Two", "Eight", "Two pump blood through the gills and one sends it round the body."],
    ["What is the chemical symbol for gold?", "Au", "Ag", "Go", "Gd", "It comes from the Latin word aurum."],
    ["Which gas makes up most of the Earth’s atmosphere?", "Nitrogen", "Oxygen", "Carbon dioxide", "Hydrogen", "About 78% of the air is nitrogen."],
    ["What is the largest organ of the human body?", "The skin", "The liver", "The lungs", "The brain", ""],
    ["Which animal has fingerprints so like ours that they have confused crime scene investigators?", "The koala", "The chimpanzee", "The raccoon", "The gorilla", ""],
    ["Which is the only mammal capable of true flight?", "The bat", "The flying squirrel", "The sugar glider", "The flying lemur", "The others only glide."],
    ["Which metal is liquid at room temperature?", "Mercury", "Lead", "Tin", "Zinc", ""],
    ["Which planet has the most known moons?", "Saturn", "Jupiter", "Uranus", "Neptune", ""],
    ["What is the largest species of shark?", "The whale shark", "The great white", "The basking shark", "The tiger shark", ""],
    ["Which bird can fly backwards?", "The hummingbird", "The kingfisher", "The swift", "The kestrel", ""],
    ["What is a baby kangaroo called?", "A joey", "A kit", "A cub", "A calf", ""],
    ["What colour is a polar bear’s skin?", "Black", "White", "Pink", "Grey", "Its fur isn’t white either. Each hair is see-through."],
    ["Which element has the chemical symbol Fe?", "Iron", "Fluorine", "Lead", "Tin", ""],
    ["How many teeth does an adult human normally have, wisdom teeth included?", "32", "28", "30", "36", ""],
    ["Sound travels fastest through which of these?", "Steel", "Water", "Air", "Fog", ""],
    ["Which food never goes off, and has been found still edible in ancient Egyptian tombs?", "Honey", "Vinegar", "Rice", "Olive oil", ""],
    ["At what temperature does water boil at sea level in Fahrenheit?", "212°F", "100°F", "180°F", "200°F", ""],
    ["What is the hardest natural substance on Earth?", "Diamond", "Quartz", "Granite", "Titanium", ""],
  ]],
  geo: ['Geography', [
    ["What is the capital of Australia?", "Canberra", "Sydney", "Melbourne", "Perth", ""],
    ["Which is the longest river in the UK?", "The Severn", "The Thames", "The Trent", "The Mersey", "The Severn is about 220 miles long, just ahead of the Thames."],
    ["Which country is the most visited by tourists?", "France", "Spain", "Italy", "Greece", "It welcomes around 100 million visitors a year."],
    ["What is the smallest country in the world?", "Vatican City", "Monaco", "San Marino", "Malta", ""],
    ["Mount Everest sits on the border of Nepal and which other country?", "China", "India", "Bhutan", "Pakistan", ""],
    ["What is the capital of Canada?", "Ottawa", "Toronto", "Vancouver", "Montreal", ""],
    ["Which country has the most pyramids?", "Sudan", "Egypt", "Mexico", "Peru", "Sudan has more than 200, roughly twice as many as Egypt."],
    ["Which sea has no coastline at all?", "The Sargasso Sea", "The Dead Sea", "The Coral Sea", "The Caspian Sea", "It sits in the Atlantic, hemmed in only by ocean currents."],
    ["Which is the largest hot desert in the world?", "The Sahara", "The Gobi", "The Kalahari", "The Arabian Desert", ""],
    ["Which two countries share the longest land border in the world?", "Canada and the USA", "Russia and China", "Russia and Kazakhstan", "Chile and Argentina", ""],
    ["What is the capital of New Zealand?", "Wellington", "Auckland", "Christchurch", "Queenstown", ""],
    ["In which country would you find Machu Picchu?", "Peru", "Mexico", "Chile", "Bolivia", ""],
    ["Which African country used to be known as Abyssinia?", "Ethiopia", "Ghana", "Zimbabwe", "Sudan", ""],
    ["The Strait of Gibraltar separates Spain from which country?", "Morocco", "Algeria", "Tunisia", "Portugal", ""],
    ["Which UK city is known as the Granite City?", "Aberdeen", "Sheffield", "Bath", "Dundee", ""],
  ]],
  history: ['History', [
    ["In which year did the Titanic sink?", "1912", "1905", "1918", "1923", ""],
    ["Who was known as the Nine Days’ Queen?", "Lady Jane Grey", "Anne Boleyn", "Mary I", "Matilda", ""],
    ["In which year did the Great Fire of London break out?", "1666", "1066", "1566", "1766", "It began in a bakery on Pudding Lane."],
    ["Which of the Seven Wonders of the Ancient World stood at Alexandria?", "The Lighthouse", "The Colossus", "The Hanging Gardens", "The Temple of Artemis", ""],
    ["Who painted the ceiling of the Sistine Chapel?", "Michelangelo", "Leonardo da Vinci", "Raphael", "Botticelli", ""],
    ["Which ship carried the Pilgrims to America in 1620?", "The Mayflower", "The Santa Maria", "The Endeavour", "The Golden Hind", ""],
    ["Which civilisation built Machu Picchu?", "The Inca", "The Aztecs", "The Maya", "The Olmecs", ""],
    ["Which English king was killed at the Battle of Hastings in 1066?", "Harold II", "William I", "Edward the Confessor", "Richard I", ""],
    ["In which year did Britain switch to decimal money?", "1971", "1966", "1975", "1980", "Decimal Day was 15 February 1971."],
    ["Who was the first person to walk on the Moon?", "Neil Armstrong", "Buzz Aldrin", "Yuri Gagarin", "Michael Collins", ""],
    ["In which year did the first iPhone go on sale?", "2007", "2003", "2005", "2009", ""],
  ]],
  screen: ['Film & TV', [
    ["In ‘The Lion King’, what is the name of Simba’s father?", "Mufasa", "Scar", "Rafiki", "Zazu", ""],
    ["Which soap is set in the fictional town of Weatherfield?", "Coronation Street", "EastEnders", "Emmerdale", "Hollyoaks", ""],
    ["Who has hosted ITV’s ‘The Chase’ since it began in 2009?", "Bradley Walsh", "Ben Shephard", "Stephen Mulhern", "Alexander Armstrong", ""],
    ["In the Harry Potter stories, which position does Harry play at Quidditch?", "Seeker", "Keeper", "Chaser", "Beater", ""],
    ["What is the name of the pub in ‘EastEnders’?", "The Queen Vic", "The Rovers Return", "The Woolpack", "The Nag’s Head", ""],
    ["What is the name of the coffee shop in ‘Friends’?", "Central Perk", "The Daily Grind", "Java Joe’s", "Monk’s Café", ""],
    ["Which company made Del Boy’s three-wheeled van in ‘Only Fools and Horses’?", "Reliant", "Morris", "Austin", "Bond", "It was a Reliant Regal, not a Robin as many people think."],
    ["Which drama follows the Crawley family and their servants in a Yorkshire country house?", "Downton Abbey", "Upstairs, Downstairs", "Bridgerton", "The Crown", ""],
    ["Which colour pill does Neo take in ‘The Matrix’?", "Red", "Blue", "Green", "White", ""],
    ["In ‘Gavin & Stacey’, which Welsh town is Stacey from?", "Barry", "Swansea", "Cardiff", "Tenby", ""],
    ["Who played the Doctor when ‘Doctor Who’ returned to TV in 2005?", "Christopher Eccleston", "David Tennant", "Matt Smith", "Paul McGann", ""],
    ["Which film won the first ever Oscar for Best Animated Feature?", "Shrek", "Monsters, Inc.", "Toy Story", "Finding Nemo", "The award was first handed out in 2002."],
    ["Which fictional detective lives at 221B Baker Street?", "Sherlock Holmes", "Hercule Poirot", "Miss Marple", "Inspector Morse", ""],
    ["Which TV series features the houses of Stark, Lannister and Targaryen?", "Game of Thrones", "The Witcher", "Vikings", "The Last Kingdom", ""],
  ]],
  music: ['Music', [
    ["What was the Beatles’ first UK single?", "Love Me Do", "Please Please Me", "She Loves You", "From Me to You", "It came out in October 1962."],
    ["How many strings does a standard guitar have?", "Six", "Four", "Five", "Twelve", ""],
    ["Which group won Eurovision in 1974 with ‘Waterloo’?", "ABBA", "Brotherhood of Man", "Bucks Fizz", "Boney M.", ""],
    ["Which singer’s albums include ‘19’, ‘21’, ‘25’ and ‘30’?", "Adele", "Taylor Swift", "Dua Lipa", "Jess Glynne", ""],
    ["Which composer wrote ‘The Four Seasons’?", "Vivaldi", "Mozart", "Bach", "Beethoven", ""],
    ["Which rapper’s real name is Marshall Mathers?", "Eminem", "Jay-Z", "Drake", "50 Cent", ""],
    ["Which festival is held at Worthy Farm in Somerset?", "Glastonbury", "Reading", "Download", "Latitude", ""],
    ["Which musical features the songs ‘Defying Gravity’ and ‘Popular’?", "Wicked", "Hamilton", "Les Misérables", "Matilda", ""],
    ["Which band released the album ‘The Dark Side of the Moon’?", "Pink Floyd", "Led Zeppelin", "The Who", "Genesis", ""],
    ["Freddie Mercury was the lead singer of which band?", "Queen", "Genesis", "The Police", "Roxy Music", ""],
    ["Who is known as the Queen of Pop?", "Madonna", "Cher", "Kylie Minogue", "Whitney Houston", ""],
    ["A saxophone is made of brass, but which family of instruments is it in?", "Woodwind", "Strings", "Percussion", "Keyboard", "It is played with a reed, like a clarinet, and that makes it woodwind."],
  ]],
  sport: ['Sport', [
    ["In snooker, how many points is the black ball worth?", "Seven", "Six", "Eight", "Ten", ""],
    ["What is the highest possible break in snooker without a free ball?", "147", "140", "155", "180", ""],
    ["Counting the cue ball, how many balls are on a snooker table at the start of a frame?", "22", "16", "21", "15", "Fifteen reds, six colours and the white."],
    ["Which country won the first football World Cup in 1930?", "Uruguay", "Brazil", "Italy", "Argentina", ""],
    ["In darts, what is the highest score possible with three darts?", "180", "150", "170", "200", ""],
    ["How many rings are there on the Olympic flag?", "Five", "Four", "Six", "Seven", ""],
    ["In golf, what is a score of one under par called?", "A birdie", "An eagle", "A bogey", "An albatross", ""],
    ["Which racecourse hosts the Grand National?", "Aintree", "Cheltenham", "Ascot", "Epsom", ""],
    ["In which year did England win the men’s football World Cup?", "1966", "1958", "1970", "1990", ""],
    ["How many players does a rugby union team have on the pitch?", "15", "11", "13", "16", ""],
    ["What colour jersey does the overall leader of the Tour de France wear?", "Yellow", "Green", "Pink", "Polka dot", ""],
    ["In football, how far is the penalty spot from the goal line?", "12 yards", "10 yards", "14 yards", "18 yards", ""],
    ["To the nearest mile, how long is a marathon?", "26 miles", "22 miles", "24 miles", "30 miles", ""],
    ["Which sport uses the terms ‘love’, ‘deuce’ and ‘ace’?", "Tennis", "Badminton", "Squash", "Cricket", ""],
    ["Which country gave the world the sport of judo?", "Japan", "China", "South Korea", "Thailand", ""],
    ["How many pockets does a snooker table have?", "Six", "Four", "Five", "Eight", ""],
  ]],
  food: ['Food & Drink', [
    ["The croissant is descended from the kipferl, a pastry from which country?", "Austria", "France", "Belgium", "Italy", ""],
    ["Which pasta’s name means ‘little worms’?", "Vermicelli", "Linguine", "Farfalle", "Penne", "Linguine are little tongues and farfalle are butterflies."],
    ["Which nut is used to make marzipan?", "Almond", "Hazelnut", "Cashew", "Pistachio", ""],
    ["Which is the most expensive spice in the world by weight?", "Saffron", "Vanilla", "Cardamom", "Cinnamon", "Each crocus flower gives just three threads, all picked by hand."],
    ["Which fruit wears its seeds on the outside?", "Strawberry", "Raspberry", "Kiwi", "Fig", ""],
    ["The Bakewell tart comes from which English county?", "Derbyshire", "Yorkshire", "Cornwall", "Kent", ""],
    ["What is the main ingredient in guacamole?", "Avocado", "Peas", "Lime", "Courgette", ""],
    ["What do Americans call an aubergine?", "Eggplant", "Zucchini", "Squash", "Rutabaga", ""],
    ["Which country does feta cheese come from?", "Greece", "Turkey", "Italy", "Cyprus", ""],
    ["Which vitamin does your body make in sunshine?", "Vitamin D", "Vitamin A", "Vitamin C", "Vitamin K", ""],
    ["What is the main ingredient in houmous?", "Chickpeas", "Lentils", "Butter beans", "Cauliflower", ""],
    ["What gives Guinness its dark colour?", "Roasted barley", "Treacle", "Coffee", "Liquorice", ""],
  ]],
  tech: ['Gaming & Tech', [
    ["In Minecraft, what is the weakest pickaxe that can mine diamond ore?", "Iron", "Stone", "Gold", "Wooden", ""],
    ["Which is the best-selling video game of all time?", "Minecraft", "Tetris", "Grand Theft Auto V", "Wii Sports", ""],
    ["What does USB stand for?", "Universal Serial Bus", "United System Board", "Universal Signal Bridge", "Ultra Speed Bus", ""],
    ["In Pac-Man, how many ghosts chase you?", "Four", "Three", "Five", "Six", "Blinky, Pinky, Inky and Clyde."],
    ["Which character first appeared in the 1981 arcade game Donkey Kong?", "Mario", "Luigi", "Wario", "Sonic", "Back then he was a carpenter known as Jumpman."],
    ["Which Pokémon is number 001 in the Pokédex?", "Bulbasaur", "Pikachu", "Charmander", "Mew", ""],
    ["How many Pokémon were there in the original first generation?", "151", "100", "150", "251", ""],
    ["In Fortnite, what is the in-game currency called?", "V-Bucks", "Robux", "Gems", "Credits", ""],
    ["Which company makes the Quest VR headsets?", "Meta", "Sony", "Valve", "Samsung", ""],
    ["In which year was YouTube founded?", "2005", "2001", "2008", "2010", ""],
    ["On a UK keyboard, which letter sits between Q and E?", "W", "R", "A", "S", ""],
    ["In a computer, what does GPU stand for?", "Graphics Processing Unit", "General Power Unit", "Game Performance Utility", "Graphical Program Uploader", ""],
    ["Which company makes the PlayStation?", "Sony", "Microsoft", "Nintendo", "Sega", ""],
    ["Which app has a ghost as its logo?", "Snapchat", "TikTok", "Discord", "WhatsApp", ""],
  ]],
  scouse: ['Liverpool', [
    ["What are the two Liver Birds on top of the Royal Liver Building called?", "Bella and Bertie", "Bill and Ben", "Mersey and Dee", "Lily and Leo", "Bella looks out to sea and Bertie watches over the city."],
    ["In which year was Liverpool the European Capital of Culture?", "2008", "1999", "2004", "2012", ""],
    ["Which Liverpool building is the largest cathedral in Britain?", "Liverpool Cathedral", "The Metropolitan Cathedral", "St George’s Hall", "The Bluecoat", "The Anglican cathedral took 74 years to build."],
    ["Which Gerry and the Pacemakers number one from 1963 became Liverpool FC’s anthem?", "You’ll Never Walk Alone", "Ferry Cross the Mersey", "How Do You Do It?", "I Like It", ""],
    ["Which of the Beatles was the oldest?", "Ringo Starr", "John Lennon", "Paul McCartney", "George Harrison", "Ringo was born in July 1940, three months before John."],
    ["Which Liverpool street is home to the Cavern Club?", "Mathew Street", "Bold Street", "Penny Lane", "Hope Street", "The Beatles played the Cavern nearly 300 times."],
    ["Which dock, opened in 1846, is home to the Maritime Museum and Tate Liverpool?", "The Albert Dock", "Canning Dock", "Stanley Dock", "Wapping Dock", ""],
    ["Scouse, the dish that gave Scousers their name, is a type of what?", "Stew", "Pie", "Pudding", "Soup", ""],
    ["What is the famous stand behind the goal at Anfield called?", "The Kop", "The Shed", "The Holte End", "The Gwladys Street", ""],
    ["Liverpool’s famous Superlambanana statue is a cross between a lamb and a what?", "Banana", "Llama", "Bandana", "Mango", ""],
  ]],
};


// [emojis, answer, wrong, wrong, wrong, 'film' | 'TV show']
// Only emoji that older TVs can draw (nothing newer than 2018).
const EMOJI = [
  ["🦁👑", "The Lion King", "Madagascar", "The Jungle Book", "Tarzan", "film"],
  ["🏠😱🎄", "Home Alone", "The Holiday", "Die Hard", "Gremlins", "film"],
  ["❄️👸⛄", "Frozen", "Ice Age", "Happy Feet", "Snow White", "film"],
  ["🚢💔🌊", "Titanic", "Poseidon", "Life of Pi", "The Perfect Storm", "film"],
  ["👻👻👻🚫", "Ghostbusters", "Casper", "Beetlejuice", "The Haunted Mansion", "film"],
  ["🦈🏖️😱", "Jaws", "Finding Nemo", "The Meg", "Shark Tale", "film"],
  ["🧙‍♂️💍🌋", "The Lord of the Rings", "Harry Potter", "The Hobbit", "Willow", "film"],
  ["🐀👨‍🍳🍲", "Ratatouille", "Flushed Away", "Stuart Little", "Chef", "film"],
  ["🦖🏝️🚙", "Jurassic Park", "King Kong", "Godzilla", "The Land Before Time", "film"],
  ["👽🚲🌕", "E.T. the Extra-Terrestrial", "Close Encounters", "Men in Black", "Paul", "film"],
  ["🍫🏭🎫", "Charlie and the Chocolate Factory", "Chocolat", "Matilda", "The Polar Express", "film"],
  ["🐼🥋", "Kung Fu Panda", "The Karate Kid", "Mulan", "Turning Red", "film"],
  ["🎈🏠👴", "Up", "Mary Poppins", "The Wizard of Oz", "Paddington", "film"],
  ["🧞‍♂️🕌🐒", "Aladdin", "The Mummy", "Prince of Persia", "Sinbad", "film"],
  ["🤠🧸🚀", "Toy Story", "Space Jam", "Treasure Planet", "Small Soldiers", "film"],
  ["🤖❤️🌱", "WALL-E", "Robots", "Big Hero 6", "The Iron Giant", "film"],
  ["🦇🧑🌃", "Batman", "Dracula", "Hotel Transylvania", "Twilight", "film"],
  ["🧝🎅🗽", "Elf", "The Santa Clause", "Arthur Christmas", "Fred Claus", "film"],
  ["💚😠🎄🎁", "The Grinch", "Shrek", "Hulk", "Gremlins", "film"],
  ["🚂❄️🎫🔔", "The Polar Express", "Murder on the Orient Express", "Snowpiercer", "The Railway Children", "film"],
  ["🐠🔍👦", "Finding Nemo", "The Little Mermaid", "Shark Tale", "Free Willy", "film"],
  ["🕰️🚗⚡", "Back to the Future", "Cars", "The Time Machine", "Herbie", "film"],
  ["👸🐸💋", "The Princess and the Frog", "Shrek", "Enchanted", "Tangled", "film"],
  ["🕷️🧑🏙️", "Spider-Man", "Ant-Man", "Charlotte’s Web", "Batman", "film"],
  ["⛄🎶✈️👦", "The Snowman", "Frozen", "Jack Frost", "Father Christmas", "film"],
  ["💃🕺✨🔟", "Strictly Come Dancing", "Dancing on Ice", "Britain’s Got Talent", "The Masked Singer", "TV show"],
  ["🍰⛺🇬🇧", "The Great British Bake Off", "MasterChef", "Come Dine with Me", "Ready Steady Cook", "TV show"],
  ["🐛🌴👑", "I’m a Celebrity… Get Me Out of Here!", "Love Island", "Survivor", "Death in Paradise", "TV show"],
  ["🏝️❤️🔥", "Love Island", "Lost", "Death in Paradise", "Take Me Out", "TV show"],
  ["🗡️🏰🤫", "The Traitors", "Game of Thrones", "Merlin", "Cluedo", "TV show"],
  ["🦑🎮💰", "Squid Game", "The Cube", "Takeshi’s Castle", "Gladiators", "TV show"],
  ["👑♟️", "The Queen’s Gambit", "The Crown", "Bridgerton", "Victoria", "TV show"],
];


// Each one finishes the sentence "Who is most likely to…"
const VOTE = [
  "fall asleep in front of the telly tonight?",
  "eat the last roast potato without asking?",
  "still be in their pyjamas at noon on Boxing Day?",
  "get far too competitive about this quiz?",
  "burn the toast?",
  "be first up dancing when the music comes on?",
  "win big on a TV game show?",
  "last longest in the ‘I’m a Celebrity’ jungle?",
  "cheat at Monopoly?",
  "forget where they parked the car?",
  "talk all the way through the film?",
  "eat the most pigs in blankets?",
  "laugh until they cry tonight?",
  "look for their phone while holding it?",
  "get lost even with the sat nav on?",
  "know every word of every Christmas song?",
  "still be wide awake at 2am?",
  "have a sneaky peek at their presents early?",
  "tell the worst cracker joke, and laugh at it themselves?",
  "put the empty carton back in the fridge?",
  "take the longest to get ready to go out?",
  "become a millionaire one day?",
];

const mc = (cat, label, row) => ({ id: hash(row[0]), type: 'mc', cat, catLabel: label, text: row[0], answer: row[1], wrong: [row[2], row[3], row[4]], fact: row[5] || '' });
const SMALL = new Set(['and', 'of', 'the', 'in', 'on', 'a', 'to', 'is']);
// "FISH AND CHIPS" → "Fish and Chips"
export const titleCase = (s) => s.toLowerCase().split(' ').map((w, i) => (i && SMALL.has(w) ? w : w.replace(/^[^a-z]*[a-z]/, (m) => m.toUpperCase()).replace(/-[a-z]/g, (m) => m.toUpperCase()))).join(' ');
const an = (what) => (/^(an?|something|the) /.test(what) ? what : 'a ' + what);

export const POOLS = {
  xmas: XMAS.map((r) => mc('xmas', 'Christmas', r)),
  mix: [...Object.entries(MIX), ...Object.entries(MIX2).map(([cat, rows]) => [cat, [cat === 'words' ? 'Books, Art & Words' : MIX[cat][0], rows]])].flatMap(([cat, [label, rows]]) => rows.map((r) => mc(cat, label, r))),
  emoji: EMOJI.map((r) => ({ id: hash(r[0] + r[1]), type: 'mc', cat: 'emoji', catLabel: 'Emoji Cinema', text: `Which ${r[5]} is this?`, emoji: r[0], answer: r[1], wrong: [r[2], r[3], r[4]], fact: '' })),
  vote: [...VOTE, ...VOTE2].map((t) => ({ id: hash(t), type: 'vote', cat: 'vote', catLabel: 'Family Vote', text: 'Who is most likely to ' + t, fact: '' })),
  quotes: QUOTES.map((r) => ({ id: hash('quote' + r[0]), type: 'mc', cat: 'quotes', catLabel: 'Movie Quotes', text: 'Which film is this line from?', quote: r[0], answer: r[1], wrong: [r[2], r[3], r[4]], fact: '' })),
  songs: [
    ...SONG_EMOJI.map((r) => ({ id: hash('song' + r[0] + r[1]), type: 'mc', cat: 'songemoji', catLabel: 'Guess the Song', text: 'Which song is this?', emoji: r[0], answer: r[1], wrong: [r[2], r[3], r[4]], fact: '' })),
    ...[...ARTISTS, ...ARTISTS2, ...ARTISTS3].map((r) => ({ id: hash('artist' + r[0]), type: 'mc', cat: 'artist', catLabel: 'Guess the Song', text: `Who had hits with ${r[0].replace(/\?$/, '')}?`, answer: r[1], wrong: [r[2], r[3], r[4]], fact: '' })),
    // Played by the TV, so only asked when it has sound. File names are
    // scrambled so they don't give the answer away.
    ...TUNES.map((r) => ({ id: hash('tune' + r[0]), type: 'mc', cat: 'tune', catLabel: 'Name That Tune', text: 'Name that tune', clip: hash('music' + r[0]), answer: r[1], wrong: [r[2], r[3], r[4]], fact: r[5] || '', credit: CREDITS[hash('music' + r[0])] })),
    ...GENRES.map((r) => ({ id: hash('genre' + r[0]), type: 'mc', cat: 'genre', catLabel: 'Name the Style', text: 'What style of music is this?', clip: hash('music' + r[0]), answer: r[1], wrong: [r[2], r[3], r[4]], fact: '' })),
  ],
  pics: PICTURES.filter((r) => CREDITS[hash('photo' + slug(r[0]))]).map((r) => ({ id: hash('pic' + r[0]), type: 'mc', cat: 'pics', catLabel: 'Zoomed In', text: 'What’s in the picture?', pic: hash('photo' + slug(r[0])), at: r[5] || '50% 50%', answer: r[1], wrong: [r[2], r[3], r[4]], fact: '', credit: CREDITS[hash('photo' + slug(r[0]))] })),
  flags: FLAGS.map((r) => ({ id: hash('flag' + r[1]), type: 'mc', cat: 'flags', catLabel: 'Flag Day', text: 'Whose flag is this?', emoji: r[0], big: true, answer: r[1], wrong: [r[2], r[3], r[4]], fact: '' })),
  words: [
    ...SCRAMBLE.map((r) => ({ id: hash('scramble' + r[0]), type: 'mc', cat: 'scramble', catLabel: 'Scrambled', text: `Unscramble the letters to find ${r[1]}`, scramble: r[0], answer: titleCase(r[0]), wrong: [r[2], r[3], r[4]].map(titleCase), fact: '' })),
    ...VOWELS.map((r) => ({ id: hash('vowels' + r[0]), type: 'mc', cat: 'vowels', catLabel: 'Missing Vowels', text: `The vowels have gone missing. Name ${an(r[1])}`, vowels: r[0], answer: titleCase(r[0]), wrong: [r[2], r[3], r[4]].map(titleCase), fact: '' })),
  ],
  odd: [...ODD, ...ODD2].map((r) => ({ id: hash('odd' + r.slice(0, 4).join()), type: 'mc', cat: 'odd', catLabel: 'Odd One Out', text: 'Which is the odd one out?', answer: r[0], wrong: [r[1], r[2], r[3]], fact: r[4] })),
  versus: [...VERSUS, ...VERSUS2].map((r) => ({ id: hash('versus' + r[0] + r[1]), type: 'mc', cat: 'versus', catLabel: 'Head to Head', text: r[0], answer: r[1], wrong: [r[2]], fact: r[3] })),
};

// What the quizmaster's voice reads out. Questions that share their wording
// ("Whose flag is this?") share one recording.
export function speech(q) {
  let t = q.text;
  if (q.quote) t += ' ' + q.quote;
  return t.replace(/₂/g, ' two ').replace(/…/g, ',').replace(/[‘’](?=[\s.,?!]|$)|(^|\s)[‘“]/g, '$1').replace(/”/g, '').replace(/\s+/g, ' ').trim();
}
export const clipId = (text) => 'v' + hash(text);
export const roundSpeech = (r) => `${r.title}. ${r.blurb}`;

export const ROUNDS = {
  gk: { pool: 'mix', type: 'mc', title: 'General Knowledge', icon: '🧠', blurb: 'A bit of everything, from snooker to the solar system. Faster answers score more.' },
  quotes: { pool: 'quotes', type: 'mc', title: 'Movie Quotes', icon: '🎬', blurb: 'Famous lines from famous films. Name the film.' },
  songs: { pool: 'songs', type: 'mc', title: 'The Music Round', icon: '🎵', blurb: 'Every style from opera to grime. Name the tune, the style, the song or the artist.' },
  pics: { pool: 'pics', type: 'mc', title: 'Zoomed In', icon: '🔍', blurb: 'The picture starts very close up, then slowly pulls back. The sooner you get it, the more you score.' },
  vote: { pool: 'vote', type: 'vote', title: 'Family Vote', icon: '🗳️', blurb: 'No right answers. Vote the same way as most people to score.' },
  emoji: { pool: 'emoji', type: 'mc', title: 'Emoji Cinema', icon: '🍿', blurb: 'Name the film or TV show from the emojis.' },
  flags: { pool: 'flags', type: 'mc', title: 'Flag Day', icon: '🏁', blurb: 'One flag on the telly. Whose is it?' },
  words: { pool: 'words', type: 'mc', title: 'Word Up', icon: '🔤', blurb: 'Scrambled letters and missing vowels.' },
  odd: { pool: 'odd', type: 'mc', title: 'Odd One Out', icon: '🕵️', blurb: 'Three belong together. Spot the one that doesn’t.' },
  versus: { pool: 'versus', type: 'mc', title: 'Head to Head', icon: '🥊', blurb: 'Two choices. Only one can win.' },
  xmas: { pool: 'xmas', type: 'mc', title: 'Christmas Cracker', icon: '🎄', blurb: 'A festive round, because it’s that time of year.' },
  finale: { pool: 'mix', type: 'mc', title: 'Double Points Finale', icon: '🏆', blurb: 'Everything counts double. It’s still anyone’s game.', double: true },
};

// Every game has the core rounds. The "specials" are drawn at random each
// time, so two games in a row don't feel the same.
const SPECIALS = ['emoji', 'flags', 'words', 'odd', 'versus'];
export const LENGTHS = {
  short: { label: 'Quick', mins: 12, n: { gk: 4, quotes: 3, songs: 4, pics: 3, vote: 1, finale: 3 }, specials: 1, each: 3 },
  std: { label: 'Classic', mins: 20, n: { gk: 5, quotes: 4, songs: 6, pics: 4, vote: 2, finale: 4 }, specials: 2, each: 3 },
  long: { label: 'Marathon', mins: 32, n: { gk: 6, quotes: 5, songs: 8, pics: 6, vote: 2, finale: 5 }, specials: 4, each: 4 },
};
const ORDER = ['gk', 'quotes', 0, 'songs', 1, 'pics', 'vote', 2, 3, 'finale'];

export const planSize = (len) => {
  const spec = LENGTHS[len] || LENGTHS.std;
  return Object.values(spec.n).reduce((a, b) => a + b, 0) + spec.specials * spec.each;
};

// Pick `n` questions. `used` says when each question was last asked on this
// TV and `session` when tonight's session began. New questions come first,
// then the ones asked longest ago. Nothing asked since the session began is
// ever asked again: the round is shorter instead.
function draw(pool, n, used, taken, rand, spread, session) {
  let fresh = pool.filter((q) => !used.has(q.id) && !taken.has(q.id));
  if (fresh.length < n) {
    const old = pool.filter((q) => used.has(q.id) && !taken.has(q.id) && used.get(q.id) < session).sort((a, b) => used.get(a.id) - used.get(b.id));
    fresh = [...fresh, ...old.slice(0, n - fresh.length)];
  }
  fresh = shuffle(fresh, rand);
  let out;
  if (spread) {
    // One question per category before any category repeats.
    const byCat = new Map();
    for (const q of fresh) {
      if (!byCat.has(q.cat)) byCat.set(q.cat, []);
      byCat.get(q.cat).push(q);
    }
    const cats = shuffle([...byCat.keys()], rand);
    out = [];
    for (let i = 0; out.length < n && cats.some((c) => byCat.get(c).length); i++) {
      const list = byCat.get(cats[i % cats.length]);
      if (list.length) out.push(list.shift());
    }
  } else out = fresh.slice(0, n);
  for (const q of out) taken.add(q.id);
  return out;
}

// "LIVERPOOL" → the same letters in a different order.
function scrambled(word, rand) {
  const letters = word.replace(/[^A-Z]/g, '').split('');
  for (let i = 0; i < 20; i++) {
    const s = shuffle(letters, rand).join('');
    if (s !== letters.join('') && s.slice(0, 3) !== letters.slice(0, 3).join('')) return s;
  }
  return letters.reverse().join('');
}

// "FISH AND CHIPS" → "FSH NDC HPS": consonants only, spaced so the word
// breaks give nothing away.
function devowelled(phrase) {
  const c = phrase.replace(/[^A-Z]/g, '').replace(/[AEIOU]/g, '');
  const size = c.length <= 6 ? 2 : 3, out = [];
  for (let i = 0; i < c.length; i += size) out.push(c.slice(i, i + size));
  if (out.length > 1 && out[out.length - 1].length === 1) out[out.length - 2] += out.pop();
  return out.join(' ');
}

// Turn a bank entry into a question ready to ask: shuffled options and the
// index of the right one.
function ready(q, rand) {
  if (q.type === 'vote') return { id: q.id, type: 'vote', catLabel: q.catLabel, text: q.text, fact: '' };
  const opts = shuffle([q.answer, ...q.wrong], rand);
  const out = { id: q.id, type: 'mc', catLabel: q.catLabel, text: q.text, opts, correct: opts.indexOf(q.answer), fact: q.fact };
  if (q.emoji) out.emoji = q.emoji;
  if (q.big) out.big = true;
  if (q.clip) out.clip = q.clip;
  if (q.pic) { out.pic = q.pic; out.at = q.at; }
  if (q.credit) out.credit = q.credit;
  if (q.quote) out.quote = q.quote;
  if (q.scramble) out.tiles = scrambled(q.scramble, rand);
  if (q.vowels) out.tiles = devowelled(q.vowels);
  return out;
}

// opts.audio: the TV has sound, so music can be played.
// opts.month: 1 to 12. December brings out the Christmas round.
// opts.session: when the current run of games began (see draw).
export function buildGame(len, used, rand = Math.random, opts = {}) {
  const spec = LENGTHS[len] || LENGTHS.std;
  const festive = opts.month === 12;
  const specials = shuffle(festive ? [...SPECIALS, 'xmas'] : SPECIALS, rand).slice(0, spec.specials);
  const keys = ORDER.map((k) => (typeof k === 'number' ? specials[k] : k)).filter(Boolean);
  const taken = new Set(), session = opts.session ?? Infinity;
  const rounds = keys.map((key) => {
    const def = ROUNDS[key];
    const n = spec.n[key] || spec.each;
    const picked = draw(POOLS[def.pool].filter((q) => !q.clip || opts.audio), n, used, taken, rand, ['mix', 'songs', 'words'].includes(def.pool), session);
    return { key, type: def.type, title: def.title, icon: def.icon, blurb: def.blurb, say: clipId(roundSpeech(def)), double: !!def.double, qs: picked.map((q) => ({ ...ready(q, rand), say: clipId(speech(q)) })) };
  }).filter((r) => r.qs.length);
  return { rounds, total: rounds.reduce((n, r) => n + r.qs.length, 0) };
}
