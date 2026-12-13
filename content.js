// =====================================================================
//  OUR SKY: everything Teddy edits lives in this file.
//  Anything in [brackets] is a placeholder you still need to replace.
//  Times are Eastern (EST), 24-hour clock: "21:00" = 9:00 PM.
// =====================================================================
window.CONTENT = {
  title: "Our Sky",

  // Opening screen line. Write it in your own words.
  opening: "The stars illuminating the depths of our love.",

  // Which chapter's sky is drawn on the round poster on the opening screen.
  posterChapter: "kiss",

  chapters: [
    {
      id: "met",
      numeral: "I",
      title: "The day we met",
      date: "2024-11-08",
      time: "16:00",            // about 4 PM
      place: "Kennesaw Mountain High School",
      lat: 34.00018522039785, lon: -84.62283370642635,
      mode: "day",              // starts with blue daylight; she can switch it off
      look: { az: 190, alt: 22 },
      line: "The night sky at the moment we met, on that beautiful day, November 8th.",
      note: "It was daytime, so the sky looked blue, but the stars were still up there. The Moon was out too, half lit in the southeast. Turn off the daylight and see what was above us.",
      notes: {
        Sun: "The Sun was getting low in the southwest, about an hour and a half from setting. It was hiding every star on this map.",
        Moon: "The Moon was already up that afternoon, low in the southeast. Unlike the stars, you could actually have seen it.",
        Venus: "Venus was up in the daytime sky, too pale to notice against the blue.",
        Mercury: "Mercury was up too, close to the Sun, where it always is.",
        Saturn: "Saturn was just rising in the east, waiting for the sky to get dark."
      }
    },
    {
      id: "kiss",
      numeral: "II",
      title: "Your birthday. Our first kiss.",
      date: "2024-11-26",
      time: "23:00",            // about 11 PM
      place: "LongHorn Steakhouse, Kennesaw",
      lat: 34.000454006421045, lon: -84.58491767924639,
      mode: "night",
      look: { az: 100, alt: 38 },
      line: "The stars illuminating the night we first kissed.",
      note: "No Moon that night. It set in the afternoon, so the sky was as dark as it gets. Jupiter was the brightest thing up there.",
      notes: {
        Jupiter: "Two weeks from its brightest night of the year (Dec 7, 2024). It was the brightest point in this whole sky.",
        Saturn: "Its rings were tilted almost edge-on to Earth that season. In March 2025 they disappeared from view entirely, which last happened in 2009.",
        Mars: "Mars had just risen in the east, glowing orange."
      }
    },
    {
      id: "tonight",
      numeral: "III",
      title: "Tonight",
      date: "2026-12-15",
      time: "20:00",            // used when she opens it on any other day
      live: true,               // on Dec 15 itself, it shows the sky at the exact minute she's looking
      place: "LongHorn Steakhouse, Kennesaw",
      lat: 34.000454006421045, lon: -84.58491767924639,
      mode: "clouds",           // starts behind clouds; she can part them
      look: { az: 200, alt: 40 },
      line: "Tonight's clouds cover the light that was meant to shine.",
      note: "This is what's above the clouds right now.",
      notes: {
        Moon: "A crescent Moon over the southwest, behind the clouds.",
        Saturn: "Saturn is high in the south tonight, almost straight up."
      }
    }
  ],

  bodies: {
    Sun:     { m: "Our star", f: "In daylight it hides every star you see here." },
    Moon:    { m: "", f: "The Moon is drifting about 3.8 cm farther from Earth every year." },
    Mercury: { m: "The smallest planet", f: "It's the hardest planet to catch because it never strays far from the Sun." },
    Venus:   { m: "Named for the goddess of love", f: "The brightest planet in the sky. A day on Venus lasts longer than its year." },
    Mars:    { m: "The red planet", f: "Its red color is rust: iron oxide dust covering the whole planet." },
    Jupiter: { m: "The king of the planets", f: "More than 1,300 Earths could fit inside it." },
    Saturn:  { m: "The ringed planet", f: "Its rings are mostly ice, and in many places they're only about 10 meters thick." }
  },

  // Constellation fact cards: m = what it is, f = one quick fact.
  facts: {
    And: { m: "The chained princess", f: "It holds the Andromeda Galaxy, 2.5 million light-years away. That's the farthest thing you can see without a telescope." },
    Cas: { m: "The queen", f: "Andromeda's mother. Her W shape circles the North Star all night and almost never sets from Georgia." },
    Per: { m: "The hero", f: "Perseus rescued Andromeda. His star Algol dims every 2.9 days when a companion star passes in front of it." },
    Peg: { m: "The winged horse", f: "Four of its stars make the Great Square of Pegasus, the landmark of the autumn sky." },
    Tau: { m: "The bull", f: "It carries the Pleiades, the Seven Sisters (the cluster on the Subaru logo), and the bull's red eye, Aldebaran." },
    Ori: { m: "The hunter", f: "Betelgeuse, at his shoulder, is a red supergiant. Put it where the Sun is and it would swallow the orbit of Mars." },
    Aur: { m: "The charioteer", f: "Its bright star Capella looks like one star but is really four: two pairs orbiting each other." },
    Cyg: { m: "The swan", f: "Also called the Northern Cross. It flies straight down the Milky Way." },
    Lyr: { m: "The harp", f: "Earth's axis slowly wobbles, so in about 12,000 years its star Vega will be the North Star." },
    Aql: { m: "The eagle", f: "Its star Altair spins once every 9 hours, so fast it's squashed into an egg shape." },
    UMa: { m: "The great bear", f: "Home of the Big Dipper. The two stars at the end of its bowl point straight to the North Star." },
    UMi: { m: "The little bear", f: "Polaris, the North Star, sits at the tip of its tail and barely moves all night." },
    Psc: { m: "The fishes", f: "In the Greek myth, Aphrodite and Eros became two fish tied together with a cord so they could never lose each other." },
    Aqr: { m: "The water bearer", f: "One of the oldest named constellations. The Babylonians drew it over 3,000 years ago." },
    Ari: { m: "The ram", f: "The ram with the Golden Fleece that Jason and the Argonauts sailed to find." },
    Tri: { m: "The triangle", f: "It hides the Triangulum Galaxy, about 3 million light-years away." },
    Cet: { m: "The sea monster", f: "Its star Mira swells and fades over about 11 months and sometimes disappears from view." },
    Cep: { m: "The king", f: "Andromeda's father. His star Delta Cephei taught astronomers how to measure distances across the universe." },
    Lac: { m: "The lizard", f: "A small zigzag of stars squeezed between the swan and the princess." },
    Del: { m: "The dolphin", f: "Two of its stars are named Sualocin and Rotanev. That's an astronomer's name, Nicolaus Venator, spelled backward." },
    Sge: { m: "The arrow", f: "The third-smallest constellation in the sky." },
    Vul: { m: "The little fox", f: "The first pulsar, a spinning dead star, was discovered here in 1967." },
    Equ: { m: "The little horse", f: "The second-smallest constellation in the sky." },
    Eri: { m: "The river", f: "One of the longest constellations. It winds from Orion's foot deep into the southern sky." },
    PsA: { m: "The southern fish", f: "Its star Fomalhaut is called the loneliest star of autumn because it's the only bright star in its part of the sky." },
    Cap: { m: "The sea goat", f: "Half goat, half fish, and one of the oldest constellations ever drawn." },
    For: { m: "The furnace", f: "The Hubble Ultra Deep Field, one of the deepest photos of the universe ever taken, was shot here." },
    Scl: { m: "The sculptor", f: "Looking here, you're looking straight out of our galaxy." },
    Phe: { m: "The phoenix", f: "The mythical bird that rises again from its own ashes." },
    Dra: { m: "The dragon", f: "Its star Thuban was the North Star when the Egyptians built the pyramids." },
    Cam: { m: "The giraffe", f: "Big, faint, and one of the hardest constellations to spot." },
    Lyn: { m: "The lynx", f: "Named because you need the eyes of a lynx to see it." },
    Boo: { m: "The herdsman", f: "Its orange star Arcturus is the brightest star in the northern half of the sky." },
    Leo: { m: "The lion", f: "A backward question mark of stars, the Sickle, traces the lion's mane." },
    Vir: { m: "The maiden", f: "Behind its star Spica sit thousands of galaxies in the Virgo Cluster." },
    Sco: { m: "The scorpion", f: "Its red heart, Antares, is a supergiant hundreds of times wider than the Sun." },
    Her: { m: "Hercules", f: "It hides M13, a ball of a few hundred thousand stars packed together." },
    CrB: { m: "The northern crown", f: "The crown Dionysus gave Ariadne on their wedding day, set in the sky forever." },
    Oph: { m: "The serpent bearer", f: "The 'thirteenth zodiac sign.' The Sun passes through it every December." },
    Com: { m: "Berenice's hair", f: "A queen cut off her hair as an offering so her husband would come home safe from war. The gods put it in the sky." },
    CVn: { m: "The hunting dogs", f: "Home of the Whirlpool Galaxy." },
    Ser: { m: "The serpent", f: "The only constellation split into two separate pieces." },
    Lib: { m: "The scales", f: "The only zodiac sign that isn't a living thing." },
    Cnc: { m: "The crab", f: "It holds the Beehive Cluster, a swarm of stars you can see without a telescope from a dark spot." },
    Crv: { m: "The crow", f: "In Greek myth, Apollo put it in the sky as punishment for lying." },
    Crt: { m: "The cup", f: "Apollo's cup, sitting right next to the crow." },
    Sct: { m: "The shield", f: "Home of the Wild Duck Cluster, a group of stars shaped like a flying flock." },
    Lup: { m: "The wolf", f: "An old constellation that sits low in the south from Georgia." },
    Sex: { m: "The sextant", f: "Named after the instrument sailors used to navigate by the stars." },
    Gem: { m: "The twins", f: "Castor and Pollux. When Castor died, Pollux gave up half his immortality so they could stay together." },
    CMa: { m: "The great dog", f: "Its star Sirius is the brightest star in the whole night sky." },
    CMi: { m: "The little dog", f: "Its star Procyon is one of our closest neighbors, 11 light-years away." },
    Mon: { m: "The unicorn", f: "Faint, but it holds the Rosette Nebula, a huge glowing flower of gas." },
    Lep: { m: "The hare", f: "Hiding right under Orion's feet." },
    Hya: { m: "The water snake", f: "The biggest constellation in the sky." },
    Sgr: { m: "The archer", f: "Its bow points toward the center of our galaxy." },
    Col: { m: "The dove", f: "Named for the dove that came back to Noah's ark." },
    Cen: { m: "The centaur", f: "It holds Alpha Centauri, the nearest star system to us." }
  },

  // ===================================================================
  //  HIDDEN LOVE STORIES: one set per chapter. When she taps one, hearts
  //  burst and she gets the reward.
  //  reward: "kiss" = she's owed a kiss. Any other text = a question for her.
  //  Edit the questions freely. Every constellation here is really up in that chapter's sky.
  // ===================================================================
  love: {
    met: {
      Lyr: { story: "The lyre of Orpheus. When his wife Eurydice died, he played it so beautifully that the gods of the underworld let him walk in to bring her back. Its star Vega is also the weaver girl from a Chinese love story. Her love is somewhere across the Milky Way.",
             reward: "What did you think of me the first time we met?" },
      Aql: { story: "Its star Altair is the cowherd from a Chinese legend. He fell in love with Vega, the weaver girl, but the Milky Way kept them apart. Once a year, on the seventh night of the seventh month, they get to meet.",
             reward: "kiss" },
      CrB: { story: "The crown Dionysus gave Ariadne on their wedding day. He threw it into the sky so their love would be remembered forever.",
             reward: "What's your favorite memory of us so far?" },
      Del: { story: "Poseidon fell in love with Amphitrite, but she hid from him. A dolphin found her and talked her into marrying him, so Poseidon put the dolphin in the stars as a thank-you.",
             reward: "kiss" }
    },
    kiss: {
      Psc: { story: "To escape a monster, Aphrodite and Eros became two fish and tied themselves together with a cord so they'd never lose each other.",
             reward: "kiss" },
      Per: { story: "Perseus found Andromeda chained to a rock by the sea. He fought a sea monster to save her, then married her. Look right next to him: she's still there.",
             reward: "What's a little thing I do that makes you feel loved?" },
      And: { story: "The princess Perseus fought a sea monster for. The gods put the two of them in the sky side by side, together forever.",
             reward: "kiss" }
    },
    tonight: {
      Cyg: { story: "In the Chinese legend of the weaver girl and the cowherd, magpies form a bridge across the Milky Way once a year so the two lovers can finally meet. That bridge runs right through the Swan.",
             reward: "What's one thing I need to know about you before we move in?" },
      Cas: { story: "Queen Cassiopeia sits beside her husband, King Cepheus. From here they circle the North Star together all night, every night, and almost never set.",
             reward: "What's one thing I can do for you so our home always feels good to live in?" },
      Cep: { story: "King Cepheus, next to his queen. Thousands of years later, they're still side by side.",
             reward: "Where do you see us a year from tonight?" }
    }
  },

  // Shown when she has found every love story in all three chapters.
  finaleTitle: "You found every love story in our sky.",
  finale: "[Teddy: your last line, the one she reads after finding them all]"
};
