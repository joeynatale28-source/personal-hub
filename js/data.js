/* Life Hub built-in data.
   REAL = given by Joey. SAMPLE = demo content, always labelled "Sample" in the UI. */
window.LH_DATA = {
  person: { name: "Joey Natale", first: "Joey", initials: "JN", grade: "7th grade", school: "Hungary Creek Middle School", town: "Glen Allen, VA" },

  // REAL: Open-Meteo, Glen Allen, VA
  weather: { lat: 37.6660, lon: -77.5064, place: "Glen Allen, VA" },

  // REAL: bell schedule
  bell: [
    { id: "arrival",  name: "Arrival",  start: "08:05", end: "08:35" },
    { id: "advisory", name: "Advisory", start: "08:35", end: "09:05", detail: "Kyle Flanders · Rm 2706" },
    { id: "p1", periods: [1, 5], start: "09:09", end: "10:24" },
    { id: "p2", periods: [2, 6], start: "10:28", end: "11:43" },
    { id: "p3", periods: [3, 7], start: "11:47", end: "13:52", detail: "Includes lunch and Cougar Pause" },
    { id: "p4", periods: [4, 8], start: "13:56", end: "15:15" }
  ],

  // REAL: classes by day (period order as given)
  classes: {
    1: ["Algebra I", "English 7", "Inventions & Innovations", "Adv Physical Science"],
    2: ["SS7/Economics", "Art 7", "Spanish", "Health/PE"]
  },
  advisory: { teacher: "Kyle Flanders", room: "Rm 2706" },

  // REAL: swim (Rapids). Home pool is always "SwimRVA-CSAC".
  swim: {
    team: "Rapids",
    pool: "SwimRVA-CSAC",
    practiceDays: [1, 2, 4], // Mon, Tue, Thu
    season: { start: "2026-11-09", end: "2027-02-18", time: ["18:45", "20:00"] },
    offSeasonTime: ["18:30", "19:45"],
    best: [
      { event: "50 free", time: 35.15 },
      { event: "50 back", time: 40.73 },
      { event: "50 fly",  time: 43.45 }
    ],
    goal: { event: "50 free", target: 30.00, label: "Sub-30 in the 50 free" },
    meets: [
      { id: "winterfest", name: "East Coast Winterfest", start: "2026-12-10", end: "2026-12-13" },
      { id: "tacky", name: "Tacky Sweater Showdown", start: "2026-12-18", end: "2026-12-18", time: ["18:00", "20:30"], place: "SwimRVA-CSAC", signup: "2026-12-14" }
    ]
  },

  // REAL: tests
  tests: [
    { id: "t1", date: "2026-12-15", cls: "Algebra I", name: "Quiz: Writing Equations of a Line" },
    { id: "t2", date: "2026-12-15", cls: "Algebra I", name: "Unit 5 Assessment" },
    { id: "t3", date: "2026-12-16", cls: "SS7/Economics", name: "Civics & Economics benchmark" },
    { id: "t4", date: "2026-12-17", cls: "Adv Physical Science", name: "Unit 5 Performance Task" },
    { id: "t5", date: "2026-12-18", cls: "Spanish", name: "Lingco Lists 1 + 2 due" }
  ],

  // REAL topics Joey keeps missing (starter list; more can be added)
  weakSpots: ["Demand and supply directions", "Circular flow", "Commissioner of revenue"],

  // SAMPLE assignments (real classes, made-up tasks). offset = days from today.
  sampleAssignments: [
    { id: "a1", cls: "Algebra I", title: "Practice set: slope-intercept form", offset: 0 },
    { id: "a2", cls: "English 7", title: "Independent reading log", offset: 0 },
    { id: "a3", cls: "Adv Physical Science", title: "Performance task outline", offset: 1 },
    { id: "a4", cls: "SS7/Economics", title: "Circular flow diagram review", offset: 2 },
    { id: "m1", cls: "Art 7", title: "Sketchbook page", offset: -2, missing: true },
    { id: "m2", cls: "Health/PE", title: "Weekly fitness log", offset: -3, missing: true }
  ],

  // Apps grid. url "" = unknown, shown as "Add in Settings".
  links: [
    { id: "schoology",  name: "Schoology",  url: "https://henrico.schoology.com" },
    { id: "powerschool",name: "PowerSchool",url: "https://sis.henrico.k12.va.us/public" },
    { id: "knowt",      name: "Knowt",      url: "https://knowt.com" },
    { id: "wayground",  name: "Wayground",  url: "https://wayground.com" },
    { id: "lingco",     name: "Lingco",     url: "" },
    { id: "quizizz",    name: "Quizizz",    url: "https://quizizz.com" },
    { id: "clever",     name: "Clever",     url: "https://clever.com" },
    { id: "drive",      name: "Google Drive", url: "https://drive.google.com" },
    { id: "spotify",    name: "Spotify",    url: "https://open.spotify.com" },
    { id: "youtube",    name: "YouTube",    url: "https://www.youtube.com" }
  ],

  // Study material slots. Specific set URLs are unknown until Joey adds them.
  studyLinks: [
    { id: "s1", name: "Knowt sets", url: "" },
    { id: "s2", name: "Google Forms practice", url: "" },
    { id: "s3", name: "Quizizz practice", url: "" },
    { id: "s4", name: "Wayground practice", url: "" }
  ],

  daylightUrl: "https://joeynatale28-source.github.io/daylight/",

  // Muse demo account. Password is NOT stored: only a salted SHA-256 of "salt:password".
  muse: {
    email: "muse@lifehub.app",
    salt: "f90ed166c6180b7c8c9a1963b919347d",
    hash: "58e5907993a0077ebad74760df0ecde7436d6c225cdf2814f52f1e5ed8e04360"
  }
};
