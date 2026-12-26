/**
 * YOUR STORY
 *
 * Every word on the site, and most of what the 3D world draws, comes from this
 * file: the name on the bus, the number plate, the phone's screen, the
 * signboards, the hoarding, the cinema and the road sign at the end.
 * Change it here and the world changes with it. README.md has a walkthrough.
 *
 * A sign can carry a second line in your own language (`local`). Leave it as ""
 * if you don't want one.
 */

export const me = {
  name: "Vikas T G",
  local: "ವಿಕಾಸ್ ಟಿ ಜಿ",
  role: "Software engineer",
  company: "Pivot Path",
  city: "Bengaluru",
  cityLocal: "ಬೆಂಗಳೂರು",
  // On the bus and in the top corner. KA 15 is the code for Soraba.
  plate: "KA 15 V 2026",
  email: "vikastg2000@gmail.com",
  resume: "/Vikas_T_G_Resume.pdf",
  site: "vikastg.vercel.app",
  links: [
    ["GitHub", "https://github.com/18vikastg"],
    ["LinkedIn", "https://www.linkedin.com/in/vikas-t-g-09692325a/"],
    ["Instagram", "https://www.instagram.com/toolazy.tobuild/"],
    ["X", "https://x.com/vikastg263399"],
  ],
  // Where people can get this site and make it their own. "" hides the link.
  code: "https://github.com/18vikastg/my-personal-3D-portfolio",
};

/** What search engines, browser tabs and shared links say. */
export const meta = {
  title: "Vikas T G, software engineer in Bengaluru",
  description: "I grew up fixing phones in a village of 400 people. Now 3,000+ people work on software I built. Take the bus from there to here.",
  card: "A hand holds a keypad phone up to a monsoon sky. Its small green screen shows a bus and one bar of signal.",
};

/** The first screen. The phone's own screen shows capitals, digits and . , ! ? - only. */
export const start = {
  lead: "I grew up fixing phones in a village of 400 people. Now 3,000+ people work on software I built.",
  job: "Software engineer at Pivot Path, Bengaluru",
  go: "Get on the bus",
  phone: { none: "NO NETWORK", some: "1 BAR!", then: "SCROLL DOWN", name: "VIKAS T G" },
  // only on the plain page, after the job
  facts: "I built the first version of Pivot MES, which 3,000+ people now use in pharmaceutical plants. I’m open to relocating, and Germany is high on my list.",
};

/** What the shops, the stall, the hoarding, the cinema and the milestones say. */
export const signs = {
  school: { local: "ನಿಸರಾಣಿ", name: "V S H S, Nisarani" },
  ghat: { local: "ಆಗುಂಬೆ ಘಾಟ್", name: "Agumbe Ghat", bends: 14 },
  pu: { local: "ಅಮೃತ ಭಾರತಿ ಪದವಿ ಪೂರ್ವ ಕಾಲೇಜು", name: "Amratha Bharathi PU College, Hebri" },
  milestone: { local: "ಬೆಂಗಳೂರು", name: "Bengaluru", year: "2022" },
  // The college: a number and the years on each landing, and what is written on the walls of the four floors and the roof
  college: {
    local: "ಜೆ ಎಸ್ ಎಸ್ ತಾಂತ್ರಿಕ ಶಿಕ್ಷಣ ಅಕಾಡೆಮಿ", name: "JSS Academy of Technical Education", walls: "#b9716e",
    years: [["2022 to 23", "1"], ["2023 to 24", "2"], ["2024 to 25", "3"], ["2025 to 26", "4"]],
    board: ["#include <stdio.h>", "int main() {", "   printf(\"hello, world\");", "}"],
    first: "First commit, September 2024",
    app: "Security operations",
    flow: ["Weigh", "Mix", "Check", "Sign"],
    event: "Hackathon",
    fest: "Anveshan",
  },
  // `film` plays on the phone on the tripod, without sound: one of your reels, as a small MP4 in public/film. With "" the phone shows what it films there.
  // ASK VIKAS: the reel where their lights follow their music.
  stall: { local: "ಲೇಜಿ ಇಂಜಿನಿಯರ್", name: "Lazy Engineer", film: "" },
  plant: "Nothing moves until it is signed",
  hoarding: { big: ["Best", "Paper"], small: "SYNERGY 2026", number: "0.693", caption: "recall, from 0.495" },
  // `film` plays on the screen inside, without sound: a small MP4 in public/film. With "" the screen keeps showing the middle of the poster.
  // ASK VIKAS: a cut of the film itself. Until then, these are moving titles made from its poster.
  cinema: { name: ["SILENT", "STORIES"], showing: "NOW SHOWING   ANTARDRISHTI   AN INNER JOURNEY", poster: "/silent-stories/antardrishti-poster.webp", film: "/film/antardrishti.mp4", light: "#e01a20" },
  next: { local: "ಮುಂದಿನ ನಿಲ್ದಾಣ", name: "Next stop", empty: "You?" },
};

/**
 * The stops, in order. The 3D world knows each one by its `id`. To leave a stop
 * out, delete it: the bus drives past.
 *   nav     its name on the route at the bottom and in the list of all stops
 *   when    the year on the ticket, if it has one
 *   chapter starts a new part of the route
 *   board   the colour of the signboard behind the words (see styles.css)
 *   side    "right" puts the words on the right
 *   toy     something to play with: "phone", "batch" or "contact"
 *   list    "shops" or "reels"
 *   signal  how many bars the phone in the corner shows
 *   stay    how many seconds the bus waits here when it drives by itself, where that is longer than it takes to read the words
 */
export const stops = [
  { id: "top", chapter: "Start", nav: "Start", signal: 0 },
  {
    id: "home", chapter: "The village", nav: "Home", signal: 1, board: "green",
    title: "Home is Talkalkoppa",
    text: [
      "About a hundred houses in Soraba taluk, Shivamogga. My father is a farmer, my mother runs the house, and I’m one of twin boys.",
      "Getting a mobile network there was a problem of its own.",
    ],
    note: "The boy in the yellow shirt is me. I’m at most of the stops, if you look.",
  },
  {
    id: "phones", nav: "First repairs", signal: 1, side: "right", board: "cream",
    title: "Phone not working? Ask Vikas",
    text: ["That is my first memory of technology: small fixes on other people’s phones, for neighbours and family."],
    toy: "phone",
  },
  {
    id: "school", nav: "School", when: "Until 2020", signal: 2, board: "plum",
    title: "School in Nisarani",
    text: ["I went to VSHS in Nisarani, and finished in 2020. The interest in technology was already there. The next classroom was a long way down the hill."],
  },
  {
    id: "pu", chapter: "Hebri", nav: "PU college", when: "2020 to 2022", signal: 2, board: "blue",
    title: "Down the ghat to Hebri",
    text: [
      "Two years at Amratha Bharathi PU College, at the foot of the Western Ghats: physics, chemistry, maths and biology.",
      "That mix keeps medicine and engineering both open. I took the road I always thought was meant for me.",
    ],
  },
  {
    id: "college", chapter: "Engineering", nav: "A seat in Bengaluru", when: "2022", signal: 3, board: "yellow",
    title: "2022, a seat in Bengaluru",
    text: ["Computer science and engineering, at JSS Academy of Technical Education.", "Four years, four floors. Come up."],
  },
  {
    id: "year1", nav: "First year", when: "2022 to 2023", signal: 3, board: "cream",
    title: "First year",
    // ASK VIKAS: one thing you remember from first year. Until then, what the syllabus says.
    text: ["The ground floor is the same for everyone: maths, physics, chemistry, and a first program in C."],
  },
  {
    id: "year2", nav: "Second year", when: "2023 to 2024", signal: 3, board: "blue",
    title: "Second year",
    text: ["Data structures, operating systems, databases. Everything on the floors above stands on this one."],
  },
  {
    id: "year3", nav: "Third year", when: "2024 to 2025", signal: 4, board: "plum",
    title: "Third year",
    text: [
      "My first code went up on GitHub in September 2024. By November I was an intern at Arcolab.",
      "The security app I built there was used by 200+ people, in place of work they had been doing by hand.",
    ],
  },
  {
    id: "year4", nav: "Final year", when: "2025 to 2026", signal: 4, board: "amber",
    title: "Final year",
    text: [
      "I led development on two team projects, a placement portal and a hospital queue, and trained a small model that turns words into designs.",
      "From January I was an intern again, this time building the first version of Pivot MES.",
    ],
  },
  {
    id: "degree", nav: "Graduation", when: "May 2026", signal: 4, board: "red",
    title: "And up on the roof, May 2026",
    text: ["B.E. in computer science and engineering, with a CGPA of 8.1.", "I also found the sponsors for Anveshan, our department’s techno-cultural fest."],
  },
  {
    id: "work", chapter: "What I build", nav: "Seven projects", signal: 4, board: "blue", stay: 16.5,
    title: "Seven shops on one street",
    text: ["The first is for a client. The rest I built or led."],
    list: "shops",
  },
  {
    id: "reels", nav: "Lazy Engineer", signal: 4, side: "right", board: "plum",
    title: "Too lazy to do it twice",
    text: ["So I automate it, then show people how. On Instagram I’m the Lazy Engineer. It is the village job again: small tech problems, fixed, now for people I’ve never met."],
    list: "reels",
    links: [["Follow toolazy.tobuild", "https://www.instagram.com/toolazy.tobuild/"]],
  },
  {
    id: "plant", chapter: "The job", nav: "Pivot MES", when: "2026", signal: 5, board: "white",
    title: "The software behind the night shift",
    text: [
      "In a medicine plant, every step of a batch has to be recorded and signed. Our clients did that on paper. Now they do it on Pivot MES.",
      "I started on it as an intern in January 2026 and built the first version from the ground up. Today I work on it as an associate software engineer, 3,000+ people use it in production, and the team has grown to 8 engineers.",
    ],
  },
  {
    id: "batch", nav: "Sign a batch", signal: 5, side: "right", board: "white",
    title: "This batch is waiting for you",
    text: ["A toy version, since the real one belongs to our clients. Sign it and watch the line behind this board."],
    toy: "batch",
  },
  {
    id: "award", chapter: "Research and films", nav: "Best paper", when: "July 2026", signal: 5, board: "amber",
    title: "Best paper, July 2026",
    text: [
      "Many models that predict which customers will leave look better than they are, because test data slips into the training. In mine it can’t. It found 69% of the customers who left, up from 50%, and it can explain each prediction.",
      "My next paper, on our hospital queue system, is done and about to be published.",
    ],
    fine: "Predicting Customer Churn in Telecommunications Using a Leakage-Free Ensemble Pipeline, SMOTE, and SHAP Explainability. SYNERGY 2026 (IC-SIIT), Ramaiah University of Applied Sciences.",
    links: [["See the certificate", "https://drive.google.com/file/d/1rlWLTxc3xpaElEoMTDdmKypLdMR_CaRl/view"]],
  },
  {
    id: "films", nav: "Silent Stories", signal: 5, board: "red",
    title: "I also make films",
    text: ["Code is one way I build things. Stories are another. Silent Stories is where I write and direct mine.", "Come in, the film is about to start."],
  },
  {
    id: "film", nav: "Antardrishti", signal: 5, side: "low", board: "bare", stay: 16,
    title: "Antardrishti",
    text: ["Some journeys don’t begin with a destination. They begin with a question."],
    links: [["Watch the film", "https://www.instagram.com/reel/DaVYc_lpTOT/"], ["More from Silent Stories", "https://www.instagram.com/thesilentstories._/"]],
    about: "Silent Stories is where I write and direct my films. Antardrishti is the one to start with.",
  },
  {
    id: "next", chapter: "Next", nav: "Next stop", signal: 5, board: "green",
    title: "Where to next?",
    text: ["I want to work on products that a lot of people depend on. I’m open to relocating, and Germany is high on my list. Put your company on the sign and see how it looks."],
    toy: "contact",
  },
];

/**
 * The shops. Up to seven fit on the street.
 *   outside  what stands in front: "spices", "notices", "post", "queue", "interview", "easel" or "arcade"
 *   paint    the colour of the signboard
 */
export const shops = [
  {
    id: "swanand", title: "Swanand Spices", local: "ಸ್ವಾನಂದ ಸ್ಪೈಸಸ್", outside: "spices", paint: "#14573a",
    line: "Freelance work for a spice kitchen in Sirsi",
    problem: "The kitchen’s customers would rather send a WhatsApp message than fill in a checkout form.",
    built: "A shop where you fill a cart, and the site writes the WhatsApp order for you.",
    detail: "A newer version, in Kannada and English, shows 33 products as 3D packs you can turn in your hand. It is a preview for now.",
    stack: ["React", "three.js", "Blender", "Vite"],
    video: ["/film/swanand.mp4", "/film/swanand.webp"],
    links: [["Visit the shop", "https://swanand-spices.vercel.app/"], ["See the 3D version", "https://swanand-spices-3d.vercel.app/"]],
  },
  {
    id: "onebox", title: "OneBox", local: "ಒನ್‌ಬಾಕ್ಸ್", outside: "post", paint: "#a3171c",
    line: "Every inbox in one, already sorted",
    problem: "With several Gmail and Outlook accounts, the replies that matter get buried.",
    built: "It syncs every account over IMAP, sorts each mail with an LLM, suggests replies, and pings Slack or a webhook when something needs an answer.",
    detail: "I built it solo. The sync reconnects by itself, SQLite full-text search covers all the mail, and each customer’s data and credentials are kept apart and encrypted.",
    stack: ["Node.js", "Express", "Python", "SQLite FTS", "OpenAI API", "JWT", "Docker"],
    video: ["/film/onebox.mp4", "/film/onebox.webp"],
    links: [["Code", "https://github.com/18vikastg/onebox"]],
  },
  {
    id: "preplink", title: "PrepLink", local: "ಪ್ರೆಪ್‌ಲಿಂಕ್", outside: "notices", paint: "#14305f",
    line: "A placement portal for my college",
    problem: "Students, faculty, recruiters and admins all need the same jobs and applications, but each needs a different view.",
    built: "One portal with four roles. Students see what they qualify for by CGPA and follow each application. Recruiters post jobs and review people. Faculty and admins see everything.",
    detail: "All four dashboards share one REST API with role-based access. Python NLP reads the résumés, and an AI guide suggests a path for each role. I led development on the team.",
    stack: ["React", "Node.js", "Express", "MongoDB", "Python"],
    video: ["/film/preplink.mp4", "/film/preplink.webp"],
    links: [["Open PrepLink", "https://jss-placement-portal-demo.vercel.app/"], ["Code", "https://github.com/18vikastg/jss-placement-portal-demo"]],
  },
  {
    id: "health-queue", title: "Smart Health Queue", local: "ಆರೋಗ್ಯ ಸರತಿ", outside: "queue", paint: "#0f5c43",
    line: "The sickest person goes first",
    problem: "In a first-come, first-served hospital line, the person who needs help most can wait the longest.",
    built: "An open-source queue that puts urgency ahead of arrival, with appointments and live updates for patients and staff.",
    detail: "Redis holds the queue and Socket.IO tells everyone the moment it moves. A team project, where I led development. The paper about it is done and about to be published.",
    stack: ["React Native", "Node.js", "PostgreSQL", "Redis", "Socket.IO"],
    video: ["/film/health-queue.mp4", "/film/health-queue.webp"],
    links: [["Code", "https://github.com/HEALTHBOTS/hospital-queue-management-system"]],
  },
  {
    id: "mock-interview", title: "AI Mock Interview", local: "ಮಾಕ್ ಇಂಟರ್‌ವ್ಯೂ", outside: "interview", paint: "#3b1f5e",
    line: "Practice for the job you want",
    problem: "Lists of interview questions don’t know your role or your level, and they never tell you how you did.",
    built: "It writes questions for your role and experience, marks your answers and gives you a feedback report.",
    detail: "The Gemini API writes the questions and marks the answers in a fixed structure. Sessions stay in PostgreSQL, so you can look back at them.",
    stack: ["Next.js", "Gemini API", "PostgreSQL"],
    video: ["/film/mock-interview.mp4", "/film/mock-interview.webp"],
    links: [["Open Mock Interview", "https://ai-mock-interview-qx7g.vercel.app/"], ["Code", "https://github.com/18vikastg/AI-Mock-Interview"]],
  },
  {
    id: "adgenesis", title: "AdGenesis", local: "ಆಡ್‌ಜೆನೆಸಿಸ್", outside: "easel", paint: "#a83410",
    line: "Type an idea, get a design",
    problem: "Most text-to-design tools are a paid API with a canvas on top.",
    built: "A design editor with its own fine-tuned GPT-2 model that turns text into a layout. No paid API anywhere.",
    detail: "FastAPI serves the PyTorch model, and the editor is built on Fabric.js.",
    stack: ["React", "FastAPI", "PyTorch", "Fabric.js"],
    video: ["/film/adgenesis.mp4", "/film/adgenesis.webp"],
    links: [["Open AdGenesis", "https://adgenesis.vercel.app"], ["Code", "https://github.com/18vikastg/adgenesis"]],
  },
  {
    id: "rowdy-journey", title: "Rowdy Journey", local: "ರೌಡಿ ಜರ್ನಿ", outside: "arcade", paint: "#151515",
    line: "Bengaluru, as a game in your browser",
    problem: "Open-world games usually happen in someone else’s city. This one runs from Majestic to MG Road.",
    built: "An open-world 3D game on the city’s real streets. Haggle with Manju the auto driver, take the metro, and meet people who remember what you told them.",
    detail: "Streets and buildings are baked from OpenStreetMap. The radio makes its music live in the browser. It is still in pre-alpha.",
    stack: ["TypeScript", "React", "three.js", "OpenStreetMap"],
    video: ["/film/rowdy-journey.mp4", "/film/rowdy-journey.webp"],
    links: [["Code", "https://github.com/18vikastg/real-bengaluru"]],
  },
];

export const reels = [
  ["My lights follow my music", "Three days, no sleep, worth it", "https://www.instagram.com/reel/Dgnke0CysVY/"],
  ["An old tablet became my third screen", "Free app, no cables, ten minutes", "https://www.instagram.com/reel/Dguwcbcy58a/"],
  ["The 11 lines of code that broke the web", "What happened when left-pad disappeared", "https://www.instagram.com/reel/DhTTZMxBCwf/"],
];

/**
 * The words on the reel: for each stop a big line, up to 15 letters, and a small
 * one. A stop without words keeps the ones from the stop before. `short` has
 * other words for the 30 second ride, which runs up the college stairs without
 * stopping. When the bus is where, is in src/ui/drive.js.
 */
export const captions = {
  stops: {
    top: ["No network", "Growing up in a village of 400"],
    home: ["Home", "Talkalkoppa, Karnataka"],
    phones: ["Phone broken?", "Ask Vikas"],
    school: ["School", "Nisarani, until 2020"],
    pu: ["Down the ghat", "PU college in Hebri"],
    college: ["Bengaluru", "A seat in engineering, 2022"],
    year1: ["First year", "A first program in C"],
    year2: ["Second year", "The parts under everything"],
    year3: ["Third year", "First commit, first internship"],
    year4: ["Final year", "Two team projects I led"],
    degree: ["Graduated", "May 2026"],
    work: ["Seven shops", "Seven things I built"],
    reels: ["Too lazy", "to do anything twice"],
    plant: ["3,000+ people", "work on software I built"],
    award: ["Best paper", "SYNERGY 2026"],
    films: ["Also, films", "I write and direct them"],
    next: ["Next stop?", "vikastg.vercel.app"],
  },
  short: { year1: ["Four years", "One floor at a time"], year2: null, year3: null, year4: null },
};

/* ------------------------------------------------------------------ */
/* Only on the plain page, /facts                                       */

export const jobs = [
  {
    role: "Associate software engineer", company: "Pivot Path",
    when: "January 2026 to now",
    how: "Intern on Pivot MES at Arcolab from January and at Pivot Path from June. Associate since August 2026.",
    points: [
      "Built the first version of Pivot MES, a manufacturing execution system for medicine makers. It is in production with 3,000+ people across several client companies and runs about 200 workflows a month. The product team has since grown to 8 engineers.",
      "Designed the workflow engine in Node.js and TypeScript on PostgreSQL: a state machine with parallel branches, task assignment, approvals, delegation and preconditions, so clients set up multi-step processes without code changes.",
      "Replaced clients’ paper batch records with digital ones (eBMR and eBPR), with step-by-step execution, e-approvals and GxP audit trails.",
      "Shipped 8+ production modules, including dashboards, form automation, approvals, data migration, barcodes and localization.",
      "Added single sign-on with Microsoft Entra ID (OpenID Connect) and role-based access.",
      "Ship with Docker on Linux through CI/CD, debug production issues, write Jest tests and help newer engineers find their way in the code.",
    ],
    stack: "TypeScript, Node.js, React, PostgreSQL, Docker, Linux",
  },
  {
    role: "Full-stack developer intern", company: "Arcolab",
    when: "November 2024 to March 2025",
    points: [
      "Built an internal security operations app used by 200+ people, in place of work that was done by hand.",
      "Made its ticketing system for XDR incidents, and the modules for patches, USB access and blocking threats.",
    ],
    stack: "React, Node.js, MongoDB, MySQL",
  },
];

export const smaller = [
  ["Wingman in VS Code", "An AI coding assistant built into the editor’s own source, not added as an extension", "https://github.com/18vikastg/vscode-wingman-native"],
  ["MuteMate", "Reads American Sign Language from a camera and puts the letters into sentences", "https://github.com/18vikastg/mute-mate"],
  ["AI Resume Analyzer", "Scores a résumé and suggests skills and courses", "https://github.com/18vikastg/ai-resume-analyser"],
  ["Focus Flow", "A small timer and task log I made because I needed it", "https://focusflowbyvikastg.netlify.app/"],
];

export const research = [
  {
    title: "Best Paper Award, SYNERGY 2026",
    text: "Predicting Customer Churn in Telecommunications Using a Leakage-Free Ensemble Pipeline, SMOTE, and SHAP Explainability. The pipeline raised recall from 0.495 to 0.693. IC-SIIT, Ramaiah University of Applied Sciences, 15 to 17 July 2026.",
    link: ["Certificate", "https://drive.google.com/file/d/1rlWLTxc3xpaElEoMTDdmKypLdMR_CaRl/view"],
  },
  { title: "Hospital queue management", text: "A paper on the Smart Health Queue system. Done and about to be published." },
];

export const education = [
  ["B.E. Computer Science and Engineering", "JSS Academy of Technical Education, Bengaluru. October 2022 to May 2026. CGPA 8.1 out of 10."],
  ["Pre-university, PCMB", "Amratha Bharathi PU College, Hebri. 2020 to 2022."],
  ["School", "VSHS, Nisarani."],
];

export const skills = [
  ["Languages", "TypeScript, JavaScript, SQL, Python"],
  ["Backend", "Node.js, Express, REST APIs, webhooks, Socket.IO, OAuth 2.0 and OIDC, RBAC, Jest"],
  ["Frontend", "React, Next.js, React Native, Tailwind CSS, three.js"],
  ["Databases", "PostgreSQL, MySQL, MongoDB, Redis, SQLite"],
  ["Shipping", "Docker, Linux, Nginx, Git, CI/CD, OpenAI and Gemini APIs"],
];
