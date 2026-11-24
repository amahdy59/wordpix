import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const catalogPath = path.resolve("src/app/learning/business/businessCatalog.json");
const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));

// 1. Repair Unit 1 (13 confirmed conflicts: 7 in Unit 1)
const u1 = catalog.find((u) => u.id === "unit-01");
if (u1) {
  const fixMap = {
    "q-1-1": "A",
    "q-1-2": "B",
    "q-1-4": "A",
    "q-1-5": "B",
    "q-1-7": "A",
    "q-1-8": "B",
    "q-1-10": "A",
  };
  for (const q of u1.exercises) {
    if (fixMap[q.id]) {
      console.log(`Fixing ${q.id} in Unit 1 from ${q.correctAnswer} to ${fixMap[q.id]}`);
      q.correctAnswer = fixMap[q.id];
    }
  }
}

// 2. Repair Unit 6 (13 confirmed conflicts: 6 in Unit 6, plus typos in q-6-2 and q-6-8)
const u6 = catalog.find((u) => u.id === "unit-06");
if (u6) {
  const fixMap = {
    "q-6-1": "A",
    "q-6-2": "B",
    "q-6-4": "A",
    "q-6-5": "B",
    "q-6-7": "A",
    "q-6-8": "B",
    "q-6-10": "A",
  };
  for (const q of u6.exercises) {
    if (fixMap[q.id]) {
      console.log(`Fixing ${q.id} in Unit 6 from ${q.correctAnswer} to ${fixMap[q.id]}`);
      q.correctAnswer = fixMap[q.id];
    }
    // Typo in q-6-2 option A: "ecause it is..." -> "Because it is..."
    if (q.id === "q-6-2") {
      const optA = q.options.find((o) => o.key === "A");
      if (optA && optA.text.startsWith("ecause")) {
        optA.text = "Because it is the biggest task and she wants to finish it last.";
      }
    }
    // Typo in q-6-8 option B: "ould" -> "Could"
    if (q.id === "q-6-8") {
      const optB = q.options.find((o) => o.key === "B");
      if (optB && optB.text === "ould") {
        optB.text = "Could";
      }
    }
  }
}

// 3. Author 10 questions for Unit 20 (Project Tradeoffs)
const u20 = catalog.find((u) => u.id === "unit-20");
if (u20) {
  u20.exercises = [
    {
      id: "q-20-1",
      question: "Why can the mobile service project not launch on its original schedule with all requested features and budget?",
      options: [
        { key: "A", text: "Two requested features will take much longer than expected to develop." },
        { key: "B", text: "The marketing team refused to book launch campaigns." },
        { key: "C", text: "External developers resigned from the project unexpectedly." }
      ],
      correctAnswer: "A",
      explanation: "Two requested features will take much longer than expected to develop. — Halfway through the project, developers discovered this scope challenge."
    },
    {
      id: "q-20-2",
      question: "Which department prioritises launching on time because an external campaign is already booked?",
      options: [
        { key: "A", text: "Product" },
        { key: "B", text: "Marketing" },
        { key: "C", text: "Finance" }
      ],
      correctAnswer: "B",
      explanation: "Marketing — Marketing preferred Option B to maintain the date because their campaign was already booked."
    },
    {
      id: "q-20-3",
      question: "Why does Finance prefer Option A (launching on date without the two features)?",
      options: [
        { key: "A", text: "Finance wants to cancel the mobile service entirely." },
        { key: "B", text: "Finance has a fixed budget and cannot easily absorb extra costs." },
        { key: "C", text: "Finance wants all features postponed to next year." }
      ],
      correctAnswer: "B",
      explanation: "Finance has a fixed budget and cannot easily absorb extra costs. — Option A protects the fixed financial constraint."
    },
    {
      id: "q-20-4",
      question: "What question does the project manager ask to move beyond departmental arguments?",
      options: [
        { key: "A", text: "Who is to blame for the development delay?" },
        { key: "B", text: "Which department has the most authority in the company?" },
        { key: "C", text: "What consequence can each team tolerate?" }
      ],
      correctAnswer: "C",
      explanation: "What consequence can each team tolerate? — Focusing on acceptable consequences allows stakeholders to identify realistic trade-offs."
    },
    {
      id: "q-20-5",
      question: "How does the final agreed plan resolve the competing constraints?",
      options: [
        { key: "A", text: "A two-week delay, limited external support, keeping one essential feature, and moving the second to the next release." },
        { key: "B", text: "Cancelling the project until next quarter when more developers are available." },
        { key: "C", text: "Increasing the budget by 50% and doubling the team size immediately." }
      ],
      correctAnswer: "A",
      explanation: "A two-week delay, limited external support, keeping one essential feature, and moving the second to the next release. — The balanced decision treats constraints as variables."
    },
    {
      id: "q-20-6",
      question: "Which term from the Language Bank means 'a gain that requires accepting a disadvantage'?",
      options: [
        { key: "A", text: "constraint" },
        { key: "B", text: "trade-off" },
        { key: "C", text: "recommendation" }
      ],
      correctAnswer: "B",
      explanation: "trade-off — A trade-off is a balance where achieving one benefit means accepting an unwanted drawback."
    },
    {
      id: "q-20-7",
      question: "Complete the collocation: If deadlines are tight, we may need to reduce _______.",
      options: [
        { key: "A", text: "scope" },
        { key: "B", text: "balance" },
        { key: "C", text: "consequence" }
      ],
      correctAnswer: "A",
      explanation: "scope — 'Reduce scope' means cutting back on non-essential deliverables or features to meet a deadline."
    },
    {
      id: "q-20-8",
      question: "Which phrasal verb means 'reduce spending or consumption of a resource'?",
      options: [
        { key: "A", text: "push back" },
        { key: "B", text: "cut back on" },
        { key: "C", text: "weigh up" }
      ],
      correctAnswer: "B",
      explanation: "cut back on — 'Cut back on' means to reduce the quantity or amount of something, such as expenses or hours."
    },
    {
      id: "q-20-9",
      question: "Choose the correct consequence structure: If we hired external contractors, the project cost _______ rise.",
      options: [
        { key: "A", text: "would" },
        { key: "B", text: "will have" },
        { key: "C", text: "did" }
      ],
      correctAnswer: "A",
      explanation: "would — In a hypothetical conditional (past verb 'hired'), use 'would' + base verb in the result clause."
    },
    {
      id: "q-20-10",
      question: "Which idiom means 'find an acceptable compromise between competing demands'?",
      options: [
        { key: "A", text: "strike a balance" },
        { key: "B", text: "have your cake and eat it" },
        { key: "C", text: "push back" }
      ],
      correctAnswer: "A",
      explanation: "strike a balance — 'Strike a balance' means finding a middle ground that satisfies different requirements."
    }
  ];
  console.log("Added 10 questions to Unit 20");
}

// 4. Author 10 questions for Unit 22 (Management Conversations)
const u22 = catalog.find((u) => u.id === "unit-22");
if (u22) {
  u22.exercises = [
    {
      id: "q-22-1",
      question: "When addressing a persistent performance issue, what should a manager establish first in the conversation?",
      options: [
        { key: "A", text: "Observable facts and verified work outputs rather than general impressions." },
        { key: "B", text: "Personal opinions about the employee's motivation and attitude." },
        { key: "C", text: "Immediate threats of termination before hearing their perspective." }
      ],
      correctAnswer: "A",
      explanation: "Observable facts and verified work outputs rather than general impressions. — Effective C1 management conversations ground feedback in concrete, verified evidence."
    },
    {
      id: "q-22-2",
      question: "Why is it important to 'explain the impact' during a performance conversation?",
      options: [
        { key: "A", text: "It proves that the manager is personally offended by the mistake." },
        { key: "B", text: "It helps the team member understand how delays or errors affect colleagues, clients, and upstream processes." },
        { key: "C", text: "It removes the need to agree on any future expectations." }
      ],
      correctAnswer: "B",
      explanation: "It helps the team member understand how delays or errors affect colleagues, clients, and upstream processes. — Explaining business impact contextualizes why change is necessary."
    },
    {
      id: "q-22-3",
      question: "What is the key principle in separating behaviour from identity when giving difficult feedback?",
      options: [
        { key: "A", text: "Labelling the person as incompetent so they feel urgent pressure." },
        { key: "B", text: "Focusing on specific actions and outcomes rather than defining the person's character." },
        { key: "C", text: "Pretending the problem does not exist to avoid awkwardness." }
      ],
      correctAnswer: "B",
      explanation: "Focusing on specific actions and outcomes rather than defining the person's character. — Professional feedback critiques modifiable behaviour, preserving dignity and trust."
    },
    {
      id: "q-22-4",
      question: "Which term means 'responsibility for actions, decisions, and delivered results'?",
      options: [
        { key: "A", text: "ambiguity" },
        { key: "B", text: "accountability" },
        { key: "C", text: "upstream" }
      ],
      correctAnswer: "B",
      explanation: "accountability — Accountability means taking ownership of one's commitments and the outcomes produced."
    },
    {
      id: "q-22-5",
      question: "What does the adjective 'upstream' describe in an operational workflow?",
      options: [
        { key: "A", text: "Activities or departments occurring earlier in the delivery process." },
        { key: "B", text: "Customer complaints received after product delivery." },
        { key: "C", text: "Unrelated social events outside work hours." }
      ],
      correctAnswer: "A",
      explanation: "Activities or departments occurring earlier in the delivery process. — Upstream issues originate earlier in the chain, causing compounding delays downstream."
    },
    {
      id: "q-22-6",
      question: "Which collocation means 'make the required standard and deliverable criteria explicit'?",
      options: [
        { key: "A", text: "set an expectation" },
        { key: "B", text: "brush aside" },
        { key: "C", text: "beat around the bush" }
      ],
      correctAnswer: "A",
      explanation: "set an expectation — Setting expectations clarifies what success looks like in measurable terms."
    },
    {
      id: "q-22-7",
      question: "Which phrasal verb means 'introduce a sensitive or difficult subject for discussion'?",
      options: [
        { key: "A", text: "follow through" },
        { key: "B", text: "bring up" },
        { key: "C", text: "brush aside" }
      ],
      correctAnswer: "B",
      explanation: "bring up — To 'bring up' an issue means to raise it constructively rather than avoiding it."
    },
    {
      id: "q-22-8",
      question: "If a manager says: 'Let's not beat around the bush,' what are they encouraging?",
      options: [
        { key: "A", text: "Speaking directly and getting straight to the main point." },
        { key: "B", text: "Using polite excuses to avoid making a clear decision." },
        { key: "C", text: "Postponing the meeting until next month." }
      ],
      correctAnswer: "A",
      explanation: "Speaking directly and getting straight to the main point. — 'Beat around the bush' means speaking evasively; avoiding it means being direct."
    },
    {
      id: "q-22-9",
      question: "Why must both the manager and employee 'follow through' after a review conversation?",
      options: [
        { key: "A", text: "To ensure agreed action steps and deadlines are actually executed." },
        { key: "B", text: "To prove that the meeting was merely a formality with no real consequence." },
        { key: "C", text: "To prevent other teams from knowing about the discussion." }
      ],
      correctAnswer: "A",
      explanation: "To ensure agreed action steps and deadlines are actually executed. — Following through turns verbal agreements into measurable operational improvement."
    },
    {
      id: "q-22-10",
      question: "What does an executive mean when they say: 'We need to draw a line on unapproved client commitments'?",
      options: [
        { key: "A", text: "Set a firm, non-negotiable limit to prevent future occurrences." },
        { key: "B", text: "Sketch a flowchart on the whiteboard during the presentation." },
        { key: "C", text: "Encourage staff to make even more informal promises." }
      ],
      correctAnswer: "A",
      explanation: "Set a firm, non-negotiable limit to prevent future occurrences. — 'Draw a line' means establishing a definite boundary that must not be crossed."
    }
  ];
  console.log("Added 10 questions to Unit 22");
}

// 5. Author 10 questions for Unit 29 (Scaling Business)
const u29 = catalog.find((u) => u.id === "unit-29");
if (u29) {
  u29.exercises = [
    {
      id: "q-29-1",
      question: "What operational warning signs emerged when the food subscription company doubled its customer base?",
      options: [
        { key: "A", text: "Customer support response times doubled and delivery error rates increased." },
        { key: "B", text: "Investor funding was cancelled and warehouse rent doubled." },
        { key: "C", text: "Customer demand collapsed in all existing metropolitan areas." }
      ],
      correctAnswer: "A",
      explanation: "Customer support response times doubled and delivery error rates increased. — Rapid customer growth exposed severe delivery and support strains."
    },
    {
      id: "q-29-2",
      question: "Why does the operations director oppose expanding immediately into three new cities?",
      options: [
        { key: "A", text: "She prefers competitors to capture those regional markets first." },
        { key: "B", text: "She believes expansion would multiply existing operational weaknesses before they are resolved." },
        { key: "C", text: "She wants to shut down the food delivery business completely." }
      ],
      correctAnswer: "B",
      explanation: "She believes expansion would multiply existing operational weaknesses before they are resolved. — Scaling on top of fragile infrastructure compounds errors."
    },
    {
      id: "q-29-3",
      question: "What alternative staging strategy does the operations director recommend?",
      options: [
        { key: "A", text: "Stabilising fulfilment, automating critical bottlenecks, and entering one city first." },
        { key: "B", text: "Halting all marketing and cutting headcount by 40% immediately." },
        { key: "C", text: "Launching in ten international cities simultaneously to outpace competition." }
      ],
      correctAnswer: "A",
      explanation: "Stabilising fulfilment, automating critical bottlenecks, and entering one city first. — Staged expansion ensures capability precedes volume."
    },
    {
      id: "q-29-4",
      question: "What core distinction does the case study draw regarding 'scalability'?",
      options: [
        { key: "A", text: "Growth only depends on marketing spend, regardless of backend systems." },
        { key: "B", text: "Processes that work for 5,000 customers do not automatically work for 50,000." },
        { key: "C", text: "Manual spreadsheets scale more reliably than automated enterprise software." }
      ],
      correctAnswer: "B",
      explanation: "Processes that work for 5,000 customers do not automatically work for 50,000. — Scalability requires systems that absorb higher volume without degrading quality."
    },
    {
      id: "q-29-5",
      question: "Which term denotes an indirect, downstream consequence of an initial growth decision?",
      options: [
        { key: "A", text: "second-order effect" },
        { key: "B", text: "bottleneck" },
        { key: "C", text: "infrastructure" }
      ],
      correctAnswer: "A",
      explanation: "second-order effect — A second-order effect is an indirect consequence triggered by an earlier direct outcome."
    },
    {
      id: "q-29-6",
      question: "Which word from the Language Bank means 'a point of congestion that restricts total system throughput'?",
      options: [
        { key: "A", text: "capacity" },
        { key: "B", text: "bottleneck" },
        { key: "C", text: "scalability" }
      ],
      correctAnswer: "B",
      explanation: "bottleneck — A bottleneck limits the capacity of an entire operation, causing queues and delays."
    },
    {
      id: "q-29-7",
      question: "Complete the collocation: The company invested in automation to remove a critical _______ in fulfilment.",
      options: [
        { key: "A", text: "bottleneck" },
        { key: "B", text: "infrastructure" },
        { key: "C", text: "pain" }
      ],
      correctAnswer: "A",
      explanation: "bottleneck — 'Remove a bottleneck' means resolving the primary constraint that slows down a process."
    },
    {
      id: "q-29-8",
      question: "Which phrasal verb means 'increase production, activity, or staffing rapidly'?",
      options: [
        { key: "A", text: "ramp up" },
        { key: "B", text: "iron out" },
        { key: "C", text: "keep up with" }
      ],
      correctAnswer: "A",
      explanation: "ramp up — 'Ramp up' means accelerating output or capacity to meet higher demand."
    },
    {
      id: "q-29-9",
      question: "Which phrasal verb means 'resolve minor inconsistencies, bugs, or operational frictions'?",
      options: [
        { key: "A", text: "iron out" },
        { key: "B", text: "ramp up" },
        { key: "C", text: "run before" }
      ],
      correctAnswer: "A",
      explanation: "iron out — 'Iron out' means smoothing away smaller difficulties or operational flaws."
    },
    {
      id: "q-29-10",
      question: "When the operations director cautions against 'running before you can walk', what risk is she highlighting?",
      options: [
        { key: "A", text: "Attempting aggressive geographical expansion before operational foundations are robust." },
        { key: "B", text: "Encouraging employees to walk to the warehouse instead of driving." },
        { key: "C", text: "Refusing to accept any investor capital under any circumstances." }
      ],
      correctAnswer: "A",
      explanation: "Attempting aggressive geographical expansion before operational foundations are robust. — 'Run before you can walk' warns against tackling advanced scale before mastering the basics."
    }
  ];
  console.log("Added 10 questions to Unit 29");
}

fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2) + "\n", "utf8");
console.log("Updated businessCatalog.json successfully.");
