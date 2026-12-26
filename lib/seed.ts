import { DEFAULT_PAGE_TITLE, DEFAULT_ROW_COLORS, DEFAULT_TEXT_COLORS, emptyGameProgress, type BoardData } from "./types";

export const seedData: BoardData = {
  title: DEFAULT_PAGE_TITLE,
  players: [],
  gameProgress: emptyGameProgress(),
  rowColors: { ...DEFAULT_ROW_COLORS },
  textColors: { ...DEFAULT_TEXT_COLORS },
  roundMode: "single",
  headers: [
    { id: "h1", col: 1, for_round: 1, t: "Early Years" },
    { id: "h2", col: 2, for_round: 1, t: "1944" },
    { id: "h3", col: 3, for_round: 1, t: "Favorite Movies" },
    { id: "h4", col: 4, for_round: 2, t: "Marines" },
    { id: "h5", col: 5, for_round: 2, t: "Favorite Music" },
    { id: "h6", col: 6, for_round: 2, t: "Obscure Pinochle Rules" },
    { id: "h7", col: 7, for_round: 3, t: "Final {siteTitle}" },
  ],
  questions: [
    { id: "q1", col: 1, row: 1, for_round: 1, q: "This person affectionately bestowed Dale with the nickname \"Big Chief Wet His Pants from the Peepee Tribe\".", a: "Uncle Dean" },
    { id: "q2", col: 1, row: 2, for_round: 1, q: "Dale was apart of a club that only he and Gail Ryder were allowed in. Their clubhouse was the grainery. this is the name of that club.", a: "the horse lovers club." },
    { id: "q3", col: 1, row: 3, for_round: 1, q: "While living in Minneapolis, Dale awoke one night to a back lit street light hand reaching out to get him. It was this person's hand.", a: "His Own!" },
    { id: "q4", col: 1, row: 4, for_round: 1, q: "Dale was banished to his barracks for two weeks for dyeing a snowy wet parking lot this color with parachute dye.", a: "Bright lime green" },
    { id: "q5", col: 1, row: 5, for_round: 1, q: "Dale worked at Wayne's 76 in Minneapolis. It was right next door to this ice cream franchise. We wonder if he went for the sweet treats to eat or the ones working behind the counter.", a: "Dairy Queen" },

    { id: "q6", col: 2, row: 1, for_round: 1, q: "This United States President was elected for his 4th term in 1944.", a: "FDR" },
    { id: "q7", col: 2, row: 2, for_round: 1, q: "Humphrey Bogart romanced the hearts of the world and Ingrid Bergman which won this film an Oscar for Best Picture.", a: "Casablanca" },
    { id: "q8", col: 2, row: 3, for_round: 1, q: "This singer was born in 1944, and went on to form a supremely talented singing group that sang \"You Can't Hurry Love\" and \"Ain't No Moutain High Enough\".", a: "Diana Ross" },
    { id: "q9", col: 2, row: 4, for_round: 1, q: "This beloved educational character was established as a nation wide hero after a  devastating forest fire killed their mother.", a: "Smokey the Bear" },
    { id: "q10", col: 2, row: 5, for_round: 1, q: "Scientist at Harvard University constructed the first digital this in 1944, which went on to later refuse to open the podbay doors", a: "Computer" },

    { id: "q11", col: 3, row: 1, for_round: 1, q: "Not surprising that this 1969 movie won an Oscar for Best Director, and not for Best Soundtrack, as the last 30 minutes is just a man, his breathing, and his computer.", a: "2001: A Space Odyssey" },
    { id: "q12", col: 3, row: 2, for_round: 1, q: "This Henry vs. Enzo film features a devastating llama bite to the main character. ", a: "Ford vs. Ferrari" },
    { id: "q13", col: 3, row: 3, for_round: 1, q: "Cameron Diaz met the charming and mysterious Tom Cruise on a flight in this film, but the only real mystery is what this film is actually titled.", a: "Knight and Day" },
    { id: "q14", col: 3, row: 4, for_round: 1, q: "The roboot who uttered this this (1965) sci-fi TV series' most popular catch phrase, only ever said it once in 83 episodes.", a: "Lost in Space" },
    { id: "q15", col: 3, row: 5, for_round: 1, q: "Matt Damon starred in this movie franchise  that was born from Robert Ludlum's non-forgetful mind.", a: "Bourne Identity" },

    { id: "q16", col: 4, row: 1, for_round: 2, q: "This is the Marine Corp birthday.", a: "November 10th" },
    { id: "q17", col: 4, row: 2, for_round: 2, q: "What state do you go to sunny Boot Camp in when you're from the West side of the Mississippi", a: "California" },
    { id: "q18", col: 4, row: 3, for_round: 2, q: "Finish this common saying \"once a marine, _________\"", a: "Always a marine" },
    { id: "q19", col: 4, row: 4, for_round: 2, q: "This Looney Toon enlisted in the Marine Corp in 1943, worked his way through the ranks until he made it to Master Sergeant and still is regarded as an Honorary Marine", a: "Bugs Bunny" },
    { id: "q20", col: 4, row: 5, for_round: 2, q: "This European canine is the Marine Corps mascot", a: "French Bulldog" },

    { id: "q21", col: 5, row: 1, for_round: 2, q: "The plane crash that killed the Big Bopper, Richie Valens, and this artist is the topic for the song \"American Pie\"", a: "Buddy Holly" },
    { id: "q22", col: 5, row: 2, for_round: 2, q: "Although they put California Surf pop on the map, the front man of this band was famously close friends with Marilyn Manson", a: "The Beach Boys" },
    { id: "q23", col: 5, row: 3, for_round: 2, q: "\"The legend lives on from the Chippewa on down of the big lake the call Gitche Gumme\" is the opening lines to this famous vessel, I mean verse.", a: "The Wreck of the Edmund Fitzgerald" },
    { id: "q24", col: 5, row: 4, for_round: 2, q: "This song is the story of a boy trying to wake up his date who fell asleep watching a movie, but now it's 4AM and they're in trouble deep.", a: "Wake up little Susie" },
    { id: "q25", col: 5, row: 5, for_round: 2, q: "Finish this lyric \"son you're gonna drive me to drinking if you don't stop driving that _________\"", a: "Hot Rod Lincoln" },

    { id: "q26", col: 6, row: 1, for_round: 2, q: "You are clearly cheating if you get these two cards, that make up a double pinochle, more than once in a tournament", a: "Queen of Spades and Jack of Diamonds" },
    { id: "q27", col: 6, row: 2, for_round: 2, q: "Playing at Dale & Maryia's home you don't necessarily need this to open the bid", a: "Marriage" },
    { id: "q28", col: 6, row: 3, for_round: 2, q: "This is how much a double family in every suit is worth", a: "280" },
    { id: "q29", col: 6, row: 4, for_round: 2, q: "If you are dealt with this many 9's you are able to have a re-deal", a: "6, or 5 with no counters" },
    { id: "q30", col: 6, row: 5, for_round: 2, q: "When you shoot the moon, this person has to take the last trick... . Looking at you Lindsay!", a: "The bidder" },

    { id: "q31", col: 7, row: 1, for_round: 3, q: "This is the nickname that Dale gave his Triumph TR 4.", a: "Trudy" },
  ],
};
