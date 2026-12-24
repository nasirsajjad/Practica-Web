const rows = `Computer Science|Database Systems,Programming Fundamentals,Object-Oriented Programming,Data Structures and Algorithms,Operating Systems,Computer Networks,Web Development,Software Engineering,Artificial Intelligence,Machine Learning,Computer Vision,Information Security,Theory of Automata,Compiler Construction,Cloud Computing,Distributed Systems,System Design|Backend Developer,Frontend Developer,Database Administrator|query profiling|A checkout query takes 4 seconds after orders grow to ten million rows. Compare two index plans and show how to test write overhead.
Software Engineering|Testing,Architecture|QA Engineer,Software Architect,Release Engineer|regression testing|Two teams ship incompatible API changes. Design a backwards-compatible rollout and rollback test.
Artificial Intelligence|Search,Model Evaluation|AI Engineer,ML Engineer,AI Researcher|error analysis|A classifier misses rare labels despite 96% accuracy. Design a validation split and choose a metric.
Data Science|Statistics,Data Mining|Data Analyst,Data Scientist,Analytics Engineer|sampling|Retention appears to double after a tracking change. Design a cohort check for measurement bias.
Cybersecurity|Access Control,Governance|Security Analyst,Compliance Officer,Security Architect|access review|Departing employees retain shared folder access. Design an ownership review and revocation checklist.
Information Technology|Networks,IT Operations|IT Manager,Support Specialist,Network Administrator|incident triage|A branch loses access to shared printers. Build a diagnostic decision tree and escalation plan.
Electrical Engineering|Circuits,Power Systems|Power Engineer,Controls Engineer,Circuit Designer|load modelling|A simulated load varies from 20 to 80 watts. Chart energy use over three duty cycles.
Mechanical Engineering|Thermodynamics,Mechanics|Mechanical Designer,Thermal Engineer,Manufacturing Engineer|tolerance analysis|A simulated bracket is twice its mass target. Compare geometry changes under a fixed load constraint.
Civil Engineering|Structures,Hydrology|Civil Engineer,Surveyor,Transport Planner|flow estimation|A model neighbourhood adds 30% paved area. Estimate how runoff changes under two rainfall assumptions.
Computer Engineering|Embedded Systems,Digital Logic|Firmware Engineer,Hardware Engineer,FPGA Engineer|state machines|A controller logs a single button press twice. Draw state transitions for debounce and test edge cases.
Mathematics|Calculus,Linear Algebra|Mathematician,Actuary,Quantitative Analyst|proof|Two vectors have equal norms. Determine whether their sum can have that same norm and prove your claim.
Physics|Mechanics,Optics|Physicist,Optics Engineer,Science Educator|uncertainty estimation|Two pendulum clocks drift apart. Model length differences and bound measurement error.
Chemistry|Physical Chemistry,Analytical Chemistry|Chemist,Quality Analyst,Materials Scientist|calibration|A simulated calibration curve flattens at high concentration. Plot residuals and justify a usable range.
Biology|Ecology,Evolution|Ecologist,Conservation Officer,Wildlife Biologist|field observation|Bird sightings decline after observers change shifts. Design a survey that separates timing from population changes.
Environmental Science|Climate,Conservation|Climate Analyst,Sustainability Officer,Environmental Planner|emissions accounting|A campus replaces half its vehicle journeys with buses. Estimate emissions under two occupancy scenarios.
Medicine and Public Health|Epidemiology,Health Policy|Epidemiologist,Health Educator,Health Analyst|rate comparison|Clinic attendance rises as population grows. Compare age-adjusted attendance rates using a hypothetical example.
Psychology|Cognition,Development|Psychologist,Behaviour Analyst,Research Assistant|experimental design|Participants recall the first items more often. Plan a counterbalanced memory study.
Sociology|Social Theory,Survey Methods|Sociologist,Community Researcher,Policy Officer|survey design|A city survey excludes renters without internet. Redesign recruitment and document residual bias.
Law|Contract Law,Jurisprudence|Legal Researcher,Paralegal,Legal Counsel|argument mapping|A fictional contract uses two delivery dates. Map competing interpretations and list missing facts.
Business Administration|Operations,Strategy|Operations Manager,Product Manager,Business Analyst|capacity planning|Orders rise 25% while staffing stays fixed. Allocate a 5000 unit budget and defend a capacity plan.
Accounting|Audit,Financial Reporting|Accountant,Auditor,Controller|reconciliation|The bank shows 4600 and the ledger 4100. Reconcile a 700 outstanding cheque and 200 deposit in transit.
Finance|Valuation,Corporate Finance|Finance Manager,Financial Analyst,Treasury Analyst|cash flow modelling|A fictional project costs 900 and returns 500 yearly for two years. Compare present values at 5% and 12%.
Economics|Microeconomics,Macroeconomics|Economist,Econometrician,Market Analyst|elasticity|Price rises 10% and demand falls 15%. Estimate elasticity and explain one confounder.
Marketing|Brand Strategy,Consumer Behaviour|Brand Manager,Copywriter,Growth Marketer|campaign measurement|Allocate 10000 across three channels and define a holdout to measure incremental purchases.
Human Resources|Recruitment,Organisational Behaviour|Recruiter,HR Manager,Talent Partner|structured interviews|Two reviewers disagree about candidates. Design a consistent interview scorecard and calibration exercise.
Architecture|Spatial Design,Urban Design|Architect,Urban Designer,Interior Designer|space planning|Sketch an 80 square metre reading room with quiet and collaborative zones and accessible circulation.
Fine Arts|Composition,Art History|Illustrator,Curator,Visual Artist|visual critique|Compose a two-colour exhibition poster using scale to direct attention. Explain the negative space.
Graphic Design|Typography,Branding|Graphic Designer,Art Director,Brand Designer|type hierarchy|Design a festival poster readable at two metres and adapt it to a phone screen.
UI/UX Design|Interaction Design,User Research|UX Researcher,UI Designer,Product Designer|wireframing|Wireframe an accessible checkout that preserves progress after a declined payment.
Media and Communication|Media Theory,Public Relations|PR Manager,Media Planner,Communications Officer|audience segmentation|Draft two launch messages for audiences with opposing concerns and choose a response metric.
Film Production|Cinematography,Editing|Director,Editor,Cinematographer|storyboarding|Storyboard a silent 30-second reunion in six shots and justify each cut.
Journalism|Reporting,Media Ethics|Reporter,News Editor,Fact Checker|source verification|Two witnesses disagree on a timeline. Draft a verification plan and a cautious lead.
English Literature|Poetry,Narrative Theory|Literary Critic,Publisher,Author|close reading|Write a short scene twice with different narrators and analyse how reliability changes.
Education|Pedagogy,Assessment|Teacher,Curriculum Designer,Learning Specialist|formative assessment|Design an exit ticket distinguishing calculation errors from misconceptions about fractions.
International Relations|Diplomacy,Political Economy|Diplomat,Policy Analyst,International Coordinator|stakeholder mapping|Two fictional states share a shrinking reservoir. Draft a negotiation agenda with measurable concessions.`;
export const fields = rows.split("\n").map((row) => {
  const [title, s, r, skill, brief] = row.split("|");
  return { title, subjects: s.split(","), roles: r.split(","), skill, brief };
});
export const angles = [
  "Which assumption would you check first, and what evidence would change your mind?",
  "Walk through your approach with a concrete example.",
  "Compare an alternative and explain what you give up.",
  "How would you detect a misleading result?",
  "What would you change if the available time were halved?",
  "Which result would make you stop and reconsider?",
  "How would you explain the main risk to a new colleague?",
  "Identify a boundary case and predict the outcome.",
  "What information is missing and how would you estimate it?",
  "How could an independent reviewer reproduce your conclusion?",
];
