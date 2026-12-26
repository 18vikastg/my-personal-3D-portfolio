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
  milestone: { local: "ಬೆಂಗಳೂರು", name: "Bengaluru", year: "2022" },
  stall: { local: "ಲೇಜಿ ಇಂಜಿನಿಯರ್", name: "Lazy Engineer" },
  plant: "Nothing moves until it is signed",
  hoarding: { big: ["Best", "Paper"], small: "SYNERGY 2026", number: "0.693", caption: "recall, from 0.495" },
  // `film` plays on the screen inside, without sound. Put a small MP4 in public/film and write "/film/name.mp4"; while it is "", the screen shows the middle of the poster.
  cinema: { name: ["SILENT", "STORIES"], showing: "NOW SHOWING   ANTARDRISHTI   AN INNER JOURNEY", poster: "/silent-stories/antardrishti-poster.webp", film: "", light: "#e01a20" },
  next: { local: "ಮುಂದಿನ ನಿಲ್ದಾಣ", name: "Next stop", empty: "You?" },
};

/**
 * The stops, in order. `beat` is the place on the road, from 0 to 12, and is
 * fixed by the 3D world. To leave a stop out, delete it: the bus drives past.
 *   board  the colour of the signboard behind the words (see styles.css)
 *   side   "right" puts the words on the right
 *   toy    something to play with: "phone", "batch"
 *   list   "shops" or "reels"
 *   nav    a short name for the line at the bottom. No name, no dot.
 *   signal how many bars the phone in the corner shows
 */
export const stops = [
  { id: "top", beat: 0, nav: "Start", signal: 0 },
  {
    id: "home", beat: 1, nav: "Home", signal: 1, board: "green",
    title: "Home is Talkalkoppa",
    text: [
      "About a hundred houses in Soraba taluk, Shivamogga. My father is a farmer, my mother runs the house, and I’m one of twin boys.",
      "Getting a mobile network there was a problem of its own.",
    ],
    note: "The boy in the yellow shirt is me. I’m at most of the stops, if you look.",
  },
  {
    id: "phones", beat: 2, signal: 1, side: "right", board: "cream",
    title: "Phone not working? Ask Vikas",
    text: ["That is my first memory of technology: small fixes on other people’s phones, for neighbours and family."],
    toy: "phone",
  },
  {
    id: "school", beat: 3, nav: "School", signal: 2, board: "plum",
    title: "Nisarani, then Hebri",
    text: [
      "I went to school at VSHS in Nisarani, and studied physics, chemistry, maths and biology at Amratha Bharathi PU College in Hebri.",
      "Then I took the road to engineering. I still think it was meant for me.",
    ],
  },
  {
    id: "college", beat: 4, nav: "College", signal: 3, board: "yellow",
    title: "2022, a seat in Bengaluru",
    text: [
      "Four years of computer science at JSS Academy of Technical Education. I finished in May 2026 with a CGPA of 8.1.",
      "On the way I led development on two team projects, found sponsors for our fest, and interned at Arcolab. The security app I built there was used by 200+ people, and it replaced work they had been doing by hand.",
    ],
  },
  {
    id: "work", beat: 5, nav: "Projects", signal: 4, board: "blue",
    title: "Seven shops on one street",
    text: ["The first is for a client. The rest are things I built or led. Tap a signboard to go in."],
    list: "shops",
  },
  {
    id: "reels", beat: 6, nav: "Lazy Engineer", signal: 4, side: "right", board: "plum",
    title: "Too lazy to do it twice",
    text: ["So I automate it, then show people how. On Instagram I’m the Lazy Engineer. It is the village job again: small tech problems, fixed, now for people I’ve never met."],
    list: "reels",
    links: [["Follow toolazy.tobuild", "https://www.instagram.com/toolazy.tobuild/"]],
  },
  {
    id: "plant", beat: 7, nav: "Pivot MES", signal: 5, board: "white",
    title: "The software behind the night shift",
    text: [
      "In a medicine plant, every step of a batch has to be recorded and signed. Our clients did that on paper. Now they do it on Pivot MES.",
      "I started on it as an intern in January 2026 and built the first version from the ground up. Today I work on it as an associate software engineer, 3,000+ people use it in production, and the team has grown to 8 engineers.",
    ],
  },
  {
    id: "batch", beat: 8, signal: 5, side: "right", board: "white",
    title: "This batch is waiting for you",
    text: ["A toy version, since the real one belongs to our clients. Sign it and watch the line behind this board."],
    toy: "batch",
  },
  {
    id: "award", beat: 9, nav: "Best paper", signal: 5, board: "amber",
    title: "Best paper, July 2026",
    text: [
      "Many models that predict which customers will leave look better than they are, because test data slips into the training. In mine it can’t. It found 69% of the customers who left, up from 50%, and it can explain each prediction.",
      "My next paper, on our hospital queue system, is done and about to be published.",
    ],
    fine: "Predicting Customer Churn in Telecommunications Using a Leakage-Free Ensemble Pipeline, SMOTE, and SHAP Explainability. SYNERGY 2026 (IC-SIIT), Ramaiah University of Applied Sciences.",
    links: [["See the certificate", "https://drive.google.com/file/d/1rlWLTxc3xpaElEoMTDdmKypLdMR_CaRl/view"]],
  },
  {
    id: "films", beat: 10, nav: "Films", signal: 5, board: "red",
    title: "I also make films",
    text: ["Code is one way I build things. Stories are another. Silent Stories is where I write and direct mine.", "Come in, the film is about to start."],
  },
  {
    id: "film", beat: 11, signal: 5, side: "low", board: "bare",
    title: "Antardrishti",
    text: ["Some journeys don’t begin with a destination. They begin with a question."],
    links: [["Watch the film", "https://www.instagram.com/reel/DaVYc_lpTOT/"], ["More from Silent Stories", "https://www.instagram.com/thesilentstories._/"]],
    about: "Silent Stories is where I write and direct my films. Antardrishti is the one to start with.",
  },
  {
    id: "next", beat: 12, nav: "Next stop", signal: 5, board: "green",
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
    links: [["Code", "https://github.com/18vikastg/onebox"]],
  },
  {
    id: "preplink", title: "PrepLink", local: "ಪ್ರೆಪ್‌ಲಿಂಕ್", outside: "notices", paint: "#14305f",
    line: "A placement portal for my college",
    problem: "Students, faculty, recruiters and admins all need the same jobs and applications, but each needs a different view.",
    built: "One portal with four roles. Students see what they qualify for by CGPA and follow each application. Recruiters post jobs and review people. Faculty and admins see everything.",
    detail: "All four dashboards share one REST API with role-based access. Python NLP reads the résumés, and an AI guide suggests a path for each role. I led development on the team.",
    stack: ["React", "Node.js", "Express", "MongoDB", "Python"],
    image: "/work/preplink.webp",
    links: [["Open PrepLink", "https://jss-placement-portal-demo.vercel.app/"], ["Code", "https://github.com/18vikastg/jss-placement-portal-demo"]],
  },
  {
    id: "health-queue", title: "Smart Health Queue", local: "ಆರೋಗ್ಯ ಸರತಿ", outside: "queue", paint: "#0f5c43",
    line: "The sickest person goes first",
    problem: "In a first-come, first-served hospital line, the person who needs help most can wait the longest.",
    built: "An open-source queue that puts urgency ahead of arrival, with appointments and live updates for patients and staff.",
    detail: "Redis holds the queue and Socket.IO tells everyone the moment it moves. A team project, where I led development. The paper about it is done and about to be published.",
    stack: ["React Native", "Node.js", "PostgreSQL", "Redis", "Socket.IO"],
    links: [["Code", "https://github.com/HEALTHBOTS/hospital-queue-management-system"]],
  },
  {
    id: "mock-interview", title: "AI Mock Interview", local: "ಮಾಕ್ ಇಂಟರ್‌ವ್ಯೂ", outside: "interview", paint: "#3b1f5e",
    line: "Practice for the job you want",
    problem: "Lists of interview questions don’t know your role or your level, and they never tell you how you did.",
    built: "It writes questions for your role and experience, marks your answers and gives you a feedback report.",
    detail: "The Gemini API writes the questions and marks the answers in a fixed structure. Sessions stay in PostgreSQL, so you can look back at them.",
    stack: ["Next.js", "Gemini API", "PostgreSQL"],
    image: "/work/mock-interview.webp",
    links: [["Open Mock Interview", "https://ai-mock-interview-qx7g.vercel.app/"], ["Code", "https://github.com/18vikastg/AI-Mock-Interview"]],
  },
  {
    id: "adgenesis", title: "AdGenesis", local: "ಆಡ್‌ಜೆನೆಸಿಸ್", outside: "easel", paint: "#a83410",
    line: "Type an idea, get a design",
    problem: "Most text-to-design tools are a paid API with a canvas on top.",
    built: "A design editor with its own fine-tuned GPT-2 model that turns text into a layout. No paid API anywhere.",
    detail: "FastAPI serves the PyTorch model, and the editor is built on Fabric.js.",
    stack: ["React", "FastAPI", "PyTorch", "Fabric.js"],
    links: [["Open AdGenesis", "https://adgenesis.vercel.app"], ["Code", "https://github.com/18vikastg/adgenesis"]],
  },
  {
    id: "rowdy-journey", title: "Rowdy Journey", local: "ರೌಡಿ ಜರ್ನಿ", outside: "arcade", paint: "#151515",
    line: "Bengaluru, as a game in your browser",
    problem: "Open-world games usually happen in someone else’s city. This one runs from Majestic to MG Road.",
    built: "An open-world 3D game on the city’s real streets. Haggle with Manju the auto driver, take the metro, and meet people who remember what you told them.",
    detail: "Streets and buildings are baked from OpenStreetMap. The radio makes its music live in the browser. It is still in pre-alpha.",
    stack: ["TypeScript", "React", "three.js", "OpenStreetMap"],
    links: [["Code", "https://github.com/18vikastg/real-bengaluru"]],
  },
];

export const reels = [
  ["My lights follow my music", "Three days, no sleep, worth it", "https://www.instagram.com/reel/Dgnke0CysVY/"],
  ["An old tablet became my third screen", "Free app, no cables, ten minutes", "https://www.instagram.com/reel/Dguwcbcy58a/"],
  ["The 11 lines of code that broke the web", "What happened when left-pad disappeared", "https://www.instagram.com/reel/DhTTZMxBCwf/"],
];

/**
 * The words on the reel (?reel=1 or ?reel=9:16), as [from, to, big line, small
 * line] in seconds. Up to 15 letters fit on the big line. src/ui/drive.js says
 * where the bus is at each second.
 */
export const captions = [
  [0.3, 3.1, "No network", "Growing up in a village of 400"],
  [7.3, 9.6, "Home", "Talkalkoppa, Karnataka"],
  [10.1, 13.2, "Phone broken?", "Ask Vikas"],
  [15.2, 18, "Then, Bengaluru", "Seven things I built"],
  [18.5, 20.1, "Too lazy", "to do anything twice"],
  [20.7, 22.6, "3,000+ people", "work on software I built"],
  [23.2, 24.9, "Best paper", "SYNERGY 2026"],
  [25.2, 27.2, "Also, films", "I write and direct them"],
  [28.6, 31, "Next stop?", "vikastg.vercel.app"],
];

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
