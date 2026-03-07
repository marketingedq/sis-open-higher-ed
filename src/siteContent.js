export const modeOptions = [
  {
    id: 'applicant',
    label: 'Applicant Portal',
    audience: 'Prospects, admitted students, and enrollers',
  },
  {
    id: 'operations',
    label: 'Admissions Cockpit',
    audience: 'Recruitment, admissions, and registrar operations',
  },
]

export const experiences = {
  applicant: {
    eyebrow: 'Applicant portal',
    title: 'Move applicants to enrolled without the usual institutional drag.',
    heroText:
      'Give prospective and admitted students one place to submit documents, resolve checklist gaps, confirm offers, and activate enrollment across the full admissions-to-matriculation path.',
    modeIntro:
      'Applicants see status, missing items, deadlines, and next best actions instead of bouncing between email threads, PDFs, and ERP-first portals.',
    primaryCta: 'Explore applicant flow',
    secondaryCta: 'See AI guardrails',
    previewStatus: 'Applicant activation preview',
    heroStats: [
      { value: '42%', label: 'target reduction in staff touches per completed application' },
      { value: '1', label: 'portal spanning application, admit, and enrollment activation' },
      { value: '<24h', label: 'goal to clear routine document issues' },
    ],
    spotlight: {
      label: 'Applicant record',
      title: 'Maya Patel | Fall 2026 transfer',
      copy:
        'Transcript parsed, residency proof approved, orientation slot held, and one billing step left before enrollment activation.',
      meta: ['B.S. Computer Science', 'Transfer applicant', 'Admit-to-enroll stage'],
    },
    miniCards: [
      {
        label: 'Open blockers',
        value: '2',
        text: 'One immunization upload and one deposit confirmation are still stopping activation.',
      },
      {
        label: 'Response promise',
        value: '93%',
        text: 'Common checklist issues are routed into AI-prepared replies with staff review before send.',
      },
    ],
    panel: {
      ringValue: '2',
      label: 'Checklist gaps',
      title: 'What still blocks enrollment',
      copy:
        'The system keeps the path explicit so applicants can resolve the next item without calling the office.',
      items: [
        { time: 'Now', text: 'Upload final immunization form for registrar review' },
        { time: 'Next', text: 'Confirm seat deposit and payment method' },
        { time: 'Before May 1', text: 'Claim orientation session and activate student credentials' },
      ],
    },
    feed: {
      label: 'Applicant feed',
      items: [
        {
          title: 'Transcript normalized',
          text: 'Course history parsed and ready for human review before transfer articulation.',
        },
        {
          title: 'Offer packet sent',
          text: 'Admit letter, scholarship summary, and checklist were bundled into one message.',
        },
        {
          title: 'Enrollment intent received',
          text: 'Student accepted the offer and moved into activation workflow.',
        },
      ],
    },
    trustPills: ['Checklist', 'Offers', 'OCR', 'Messaging', 'Deposit', 'Orientation'],
    modulesHeading: 'Applicant workflows that remove friction from admit to enroll.',
    modulesDescription:
      'The public-facing surface has to feel calm and obvious while still handling the real complexity of admissions documents, deadlines, and activation steps.',
    modules: [
      {
        index: '01',
        title: 'Application intake and status tracking',
        tag: 'Submission flow',
        description:
          'Accept applications, show status clearly, and collapse multi-channel updates into one accountable timeline.',
      },
      {
        index: '02',
        title: 'Document upload with AI-assisted review',
        tag: 'File handling',
        description:
          'Collect transcripts, residency proof, test scores, and forms while linking extraction output back to the original file.',
      },
      {
        index: '03',
        title: 'Checklist resolution and nudges',
        tag: 'Completion engine',
        description:
          'Keep missing items visible, prioritize the next action, and send targeted reminders before deadlines slip.',
      },
      {
        index: '04',
        title: 'Offer acceptance and deposit capture',
        tag: 'Yield motion',
        description:
          'Guide admitted students from decision to commitment without sending them into disconnected billing flows.',
      },
      {
        index: '05',
        title: 'Orientation and credential activation',
        tag: 'Enrollment activation',
        description:
          'Move students into the first day experience with onboarding milestones, identity setup, and readiness tasks.',
      },
      {
        index: '06',
        title: 'Student-safe communication history',
        tag: 'Unified timeline',
        description:
          'Keep outreach, follow-up, and approvals visible so the applicant always knows what happened and why.',
      },
    ],
    journeyKicker: 'Applicant journey',
    journeyTitle: 'Turn admissions from a queue problem into a guided student journey.',
    journeyDescription:
      'The portal should make the process legible while staying connected to the operational workflow on the staff side.',
    journey: [
      {
        step: '01',
        title: 'Apply and upload records',
        text: 'Students submit materials once and see immediate confirmation of what arrived and what still needs review.',
      },
      {
        step: '02',
        title: 'Resolve missing items quickly',
        text: 'Checklist gaps, AI-detected document issues, and deadline-sensitive actions stay visible in plain language.',
      },
      {
        step: '03',
        title: 'Accept and activate',
        text: 'Admitted students confirm intent, handle deposits, and move directly into orientation and credential setup.',
      },
      {
        step: '04',
        title: 'Arrive enrolled',
        text: 'The workflow ends with activation, not with another handoff into a separate portal nobody understands.',
      },
    ],
    ctaTitle: 'Admissions-to-enrollment is the first proving wedge for the full higher-ed SIS.',
    ctaText:
      'This prototype now frames the product around applicant completion, staff throughput, and auditable AI support instead of generic district-wide SIS messaging.',
  },
  operations: {
    eyebrow: 'Admissions cockpit',
    title: 'Give admissions teams an operations view built for throughput, not ERP archaeology.',
    heroText:
      'Run review queues, document decisions, communications, and enrollment activation from one cockpit that can coexist with incumbent SIS and ERP systems while the wedge proves itself.',
    modeIntro:
      'Staff users need triage, confidence signals, audit trails, and clear next actions instead of brittle forms and hidden record state.',
    primaryCta: 'Explore operator flow',
    secondaryCta: 'Inspect AI contract',
    previewStatus: 'Admissions operations preview',
    heroStats: [
      { value: '3x', label: 'target improvement in routine application review throughput' },
      { value: '0', label: 'irreversible AI actions executed without staff approval in v1' },
      { value: '1', label: 'shared queue for admissions, registrar, and onboarding handoffs' },
    ],
    spotlight: {
      label: 'Operations queue',
      title: 'Transfer review board | Morning pass',
      copy:
        'Eighteen applications in review, five low-confidence transcript parses, three admit packets awaiting final human sign-off.',
      meta: ['18 active cases', '5 low-confidence extractions', '3 ready to release'],
    },
    miniCards: [
      {
        label: 'Queue health',
        value: '4.6h',
        text: 'Median time to first human review for standard cases in the active cycle.',
      },
      {
        label: 'Copilot coverage',
        value: '78%',
        text: 'The share of cases with pre-drafted summaries, routing suggestions, or communication drafts.',
      },
    ],
    panel: {
      ringValue: '5',
      label: 'Needs review',
      title: 'Human attention required',
      copy:
        'Low-confidence or policy-sensitive cases stay visible in one place instead of disappearing across office silos.',
      items: [
        { time: '08:20', text: 'Transcript extraction confidence below threshold for two transfer applicants' },
        { time: '09:10', text: 'Residency exception routed to registrar review with linked source files' },
        { time: '11:45', text: 'Yield call list reprioritized after scholarship acceptance update' },
      ],
    },
    feed: {
      label: 'Operations feed',
      items: [
        {
          title: 'Summary generated',
          text: 'Copilot prepared a case synopsis with source-linked transcript and residency evidence.',
        },
        {
          title: 'Routing recommendation approved',
          text: 'Registrar accepted the proposed next step and advanced the student to activation.',
        },
        {
          title: 'Fallback queue used',
          text: 'Low-confidence OCR case exited automation and moved into manual review without losing history.',
        },
      ],
    },
    trustPills: ['Queues', 'Review', 'Audit', 'Routing', 'Comms', 'Fallback'],
    modulesHeading: 'Operational workflows that make the wedge credible to institutions.',
    modulesDescription:
      'The staff surface has to prove measurable throughput gains while preserving policy control, oversight, and coexistence with legacy systems.',
    modules: [
      {
        index: '01',
        title: 'Application queue triage',
        tag: 'Review flow',
        description:
          'Sort cases by deadline, confidence, program, and stage so staff work the right file first instead of whichever inbox was loudest.',
      },
      {
        index: '02',
        title: 'Document extraction and evidence linking',
        tag: 'AI intake',
        description:
          'Summaries and normalized fields stay tied to the original transcript, residency form, or uploaded evidence.',
      },
      {
        index: '03',
        title: 'Policy-guided routing and approvals',
        tag: 'Decision support',
        description:
          'Recommend the next action while keeping final decisions with authorized staff and a full approval trail.',
      },
      {
        index: '04',
        title: 'Communications drafting with review gates',
        tag: 'Student outreach',
        description:
          'Prepare follow-up emails and nudges from case state without letting the system send policy-sensitive responses alone.',
      },
      {
        index: '05',
        title: 'Activation handoff into enrollment',
        tag: 'Registrar bridge',
        description:
          'Move accepted students into billing, identity, and orientation dependencies through one visible orchestration layer.',
      },
      {
        index: '06',
        title: 'Coexistence reporting and sync',
        tag: 'Institution fit',
        description:
          'Track what changed, what synced, and what still lives in the incumbent stack during the initial rollout period.',
      },
    ],
    journeyKicker: 'Operator journey',
    journeyTitle: 'Shorten review time without turning the system into an untrusted black box.',
    journeyDescription:
      'Every step has to make staff faster while increasing visibility into what data was used and what action the system recommends.',
    journey: [
      {
        step: '01',
        title: 'Ingest and normalize',
        text: 'Applications, forms, and transcripts land in a common queue with structured metadata and extraction confidence.',
      },
      {
        step: '02',
        title: 'Review and approve',
        text: 'Staff get AI-prepared summaries, linked evidence, and recommended next actions they can approve or reject.',
      },
      {
        step: '03',
        title: 'Communicate and unblock',
        text: 'The system drafts follow-up and flags the cases most likely to stall before an enrollment decision is lost.',
      },
      {
        step: '04',
        title: 'Activate and hand off',
        text: 'Once approved, the record advances into enrollment activation with audit trails and downstream sync visibility.',
      },
    ],
    ctaTitle: 'The operations cockpit is the enterprise replacement story, one workflow at a time.',
    ctaText:
      'Winning the staff experience first is how the product earns the right to expand into advising, registrar, and the broader higher-ed SIS core.',
  },
}

export const proofPoints = [
  {
    label: 'Incumbent failure mode',
    title: 'Admissions work is fragmented across portals, inboxes, and policy memory.',
    text:
      'Ellucian and Workday-class stacks often force institutions into brittle process handoffs where the truth of the case is spread across documents, notes, and disconnected tasking.',
  },
  {
    label: 'Wedge thesis',
    title: 'Admissions-to-enrollment is visible enough to prove ROI and narrow enough to ship.',
    text:
      'It touches real institutional pain, gives AI something useful to do, and can coexist with incumbent systems instead of demanding instant campus-wide replacement.',
  },
  {
    label: 'Product discipline',
    title: 'AI has to shrink clerical overhead while staying inside human and policy boundaries.',
    text:
      'The system only earns trust if it makes operators faster and keeps every recommendation reviewable, attributable, and reversible.',
  },
]

export const guardrails = [
  {
    tag: 'Source-linked',
    title: 'Every AI output points back to the records used.',
    text:
      'Summaries, extracted fields, and routing recommendations must expose the underlying document or record trail so staff can inspect the basis for the suggestion.',
  },
  {
    tag: 'Approval gate',
    title: 'No irreversible action runs without human approval in v1.',
    text:
      'Admissions decisions, policy-sensitive routing, and external communications remain gated by authorized users until the product earns more operational trust.',
  },
  {
    tag: 'Fallback',
    title: 'Low-confidence cases exit cleanly into manual review.',
    text:
      'The workflow cannot trap edge cases inside automation. It needs deterministic fallback queues with full history preserved.',
  },
  {
    tag: 'Permissions',
    title: 'Role boundaries and audit logs are first-class features.',
    text:
      'Every action should answer who acted, when they acted, what was changed, and which role had authority to do it.',
  },
]

export const coreEntities = [
  {
    name: 'Person',
    text: 'Canonical identity spanning prospect, applicant, admitted student, and enrolled student states.',
  },
  {
    name: 'Application',
    text: 'Program and term-specific admission record with stage history, checklist state, and decisions.',
  },
  {
    name: 'Document',
    text: 'Uploaded or imported evidence with original file, extraction output, and review metadata.',
  },
  {
    name: 'Checklist Item',
    text: 'Actionable requirement, dependency, or hold that can block application completion or activation.',
  },
  {
    name: 'Task / Message',
    text: 'Operational action or applicant communication tied to record state and a responsible actor.',
  },
  {
    name: 'Enrollment Activation',
    text: 'The transition record from admit intent into orientation, identity, billing, and downstream system sync.',
  },
]

export const integrationPoints = [
  {
    title: 'CRM and application import',
    text: 'Accept data from existing recruitment and application tools instead of demanding a cold start.',
  },
  {
    title: 'Incumbent SIS / ERP sync',
    text: 'Keep initial deployments realistic by syncing the state institutions still need to maintain elsewhere.',
  },
  {
    title: 'Identity, messaging, and billing',
    text: 'Enrollment activation depends on credentials, notices, and payment flows that cannot stay bolted on forever.',
  },
  {
    title: 'Document storage and OCR',
    text: 'AI-native admissions lives or dies on reliable document access, extraction, and evidence retention.',
  },
]

export const productRoadmap = [
  {
    phase: 'V1',
    title: 'Admissions-to-enrollment operating system',
    text: 'Ship the wedge with applicant portal, staff cockpit, AI-assisted review, and coexistence sync.',
  },
  {
    phase: 'V2',
    title: 'Advising and degree-progress adjacency',
    text: 'Expand into student success workflows that reuse the same person, program, and communication model.',
  },
  {
    phase: 'V3',
    title: 'Registrar and academic records core',
    text: 'Add course, term, and records authority after the platform has earned institutional trust.',
  },
  {
    phase: 'V4',
    title: 'Broader higher-ed SIS platform',
    text: 'Grow into the wider enterprise footprint once the operating model and data contracts are proven.',
  },
]

export const builderSystem = [
  {
    label: 'Control plane',
    title: 'One attended orchestrator session',
    text:
      'The founder owns planning, decomposition, review, and promotion while keeping the main workspace clean.',
  },
  {
    label: 'Isolation',
    title: 'One worker per Git worktree',
    text:
      'Each unattended Codex session edits only its assigned branch and path scope, which keeps diffs inspectable and conflicts containable.',
  },
  {
    label: 'Persistence',
    title: 'Long-lived tmux windows and run logs',
    text:
      'Control, ui, platform, domain, and review windows persist across days while worker outputs land in `.codex/runs/`.',
  },
  {
    label: 'Promotion gate',
    title: 'Humans merge, workers do not',
    text:
      'Workers can code and verify in isolation, but promotion into mainline remains an explicit review decision.',
  },
]

export const lifecyclePhases = [
  {
    phase: '01',
    title: 'Recruit and inquire',
    studentMoment: 'Prospective students discover programs, compare affordability, and decide whether to engage.',
    operatorWork: 'Marketing, events, prospect scoring, outreach, and first-touch relationship management.',
    platformNeed: 'CRM, campaign analytics, communications, inquiry capture, and event attribution.',
    status: 'Next',
  },
  {
    phase: '02',
    title: 'Apply and evaluate',
    studentMoment: 'Applicants submit materials, track requirements, and wait for review clarity.',
    operatorWork: 'Application routing, document intake, transcript review, decision prep, and exception handling.',
    platformNeed: 'Application management, OCR, checklist state, review queues, and source-linked AI summaries.',
    status: 'Now',
  },
  {
    phase: '03',
    title: 'Offer, aid, and decide',
    studentMoment: 'Admitted students compare offers, understand aid, and decide whether to enroll.',
    operatorWork: 'Decision release, aid packaging, deposit management, scholarship coordination, and yield campaigns.',
    platformNeed: 'Offer workflows, communications, financial guidance, and commitment signals tied to the same record.',
    status: 'Now',
  },
  {
    phase: '04',
    title: 'Enroll and activate',
    studentMoment: 'Committed students complete onboarding, identity setup, and readiness tasks before term start.',
    operatorWork: 'Orientation, credential activation, billing dependencies, transfer review, and hold clearance.',
    platformNeed: 'Activation orchestration, tasking, identity and payment integrations, and status transparency.',
    status: 'Now',
  },
  {
    phase: '05',
    title: 'Register and learn',
    studentMoment: 'Students plan terms, register, manage schedules, and interact with academic operations.',
    operatorWork: 'Curriculum, scheduling, registration controls, grading, policies, and records transactions.',
    platformNeed: 'Student records, catalog, scheduling, registration rules, and academic policy configuration.',
    status: 'Next',
  },
  {
    phase: '06',
    title: 'Progress and persist',
    studentMoment: 'Students need advising, degree clarity, financial continuity, and interventions before they drift.',
    operatorWork: 'Advising, retention campaigns, early alerts, degree audit, and cross-campus support coordination.',
    platformNeed: 'Degree planning, advising workflows, alerts, communications, and holistic student context.',
    status: 'Later',
  },
  {
    phase: '07',
    title: 'Complete and return',
    studentMoment: 'Graduates move into credential completion, alumni engagement, and future upskilling.',
    operatorWork: 'Completion audit, career handoff, alumni relationship management, and lifelong learning outreach.',
    platformNeed: 'Credential completion, workforce data, alumni engagement, and continuing education pathways.',
    status: 'Later',
  },
]

export const marketVendors = [
  {
    name: 'Ellucian',
    position: 'Broad higher-ed platform with admissions, aid, student success, and ERP adjacency.',
    text:
      'Ellucian is currently messaging a unified student platform that spans recruitment, admissions, enrollment, financial aid, planning, retention, and lifelong learning, with AI and automation layered across the lifecycle.',
  },
  {
    name: 'Workday',
    position: 'Unified student plus finance and HCM stack with strong records, registration, aid, and student experience motion.',
    text:
      'Workday markets Student as one place for admissions, records, advising, registration, financial aid, and mobile-first student journeys, tightly connected to its broader enterprise platform.',
  },
  {
    name: 'Anthology',
    position: 'SIS plus ERP plus CRM stack spanning enrollment, student support, and institutional operations.',
    text:
      'Anthology positions Student, Reach, and Student Verification together as a learner-centric lifecycle stack covering admissions, retention, financial aid workflows, engagement, and operations.',
  },
]

export const parityRows = [
  {
    capability: 'Recruitment CRM and inquiry capture',
    lifecycle: 'Recruit to applicant',
    sisOpen: 'Next',
    ellucian: 'Marketed',
    workday: 'Marketed',
    anthology: 'Marketed',
    note: 'Ellucian CRM Recruit, Workday Student Admissions, and Anthology Reach all market front-of-funnel enrollment support today.',
  },
  {
    capability: 'Admissions application and review',
    lifecycle: 'Applicant evaluation',
    sisOpen: 'Now',
    ellucian: 'Marketed',
    workday: 'Marketed',
    anthology: 'Marketed',
    note: 'This is the current SIS/OPEN wedge and the minimum parity bar for credible competition.',
  },
  {
    capability: 'Applicant self-service, tasks, and communications',
    lifecycle: 'Apply to commit',
    sisOpen: 'Now',
    ellucian: 'Marketed',
    workday: 'Marketed',
    anthology: 'Marketed',
    note: 'Leading vendors all emphasize portal transparency, notifications, and guided next steps for applicants and students.',
  },
  {
    capability: 'Document workflows, verification, and fraud or confidence controls',
    lifecycle: 'Review and aid readiness',
    sisOpen: 'Now',
    ellucian: 'Marketed',
    workday: 'Marketed',
    anthology: 'Marketed',
    note: 'This is where AI-native differentiation can be strongest if the product stays auditable and source-linked.',
  },
  {
    capability: 'Financial aid and student finance coordination',
    lifecycle: 'Offer to enrolled',
    sisOpen: 'Next',
    ellucian: 'Marketed',
    workday: 'Marketed',
    anthology: 'Marketed',
    note: 'Aid and billing dependencies are part of the real enrollment journey and cannot stay outside the system for long.',
  },
  {
    capability: 'Student records, curriculum, and registration',
    lifecycle: 'Matriculated student',
    sisOpen: 'Later',
    ellucian: 'Marketed',
    workday: 'Marketed',
    anthology: 'Marketed',
    note: 'This is where the wedge expands into full SIS territory and where implementation complexity rises sharply.',
  },
  {
    capability: 'Advising, degree audit, and academic planning',
    lifecycle: 'Persistence and completion',
    sisOpen: 'Later',
    ellucian: 'Marketed',
    workday: 'Marketed',
    anthology: 'Marketed',
    note: 'Parity here matters once the platform earns trust beyond admissions and activation.',
  },
  {
    capability: 'Retention workflows and coordinated interventions',
    lifecycle: 'At-risk support',
    sisOpen: 'Later',
    ellucian: 'Marketed',
    workday: 'Marketed',
    anthology: 'Marketed',
    note: 'The market leaders all position student success and retention tooling as part of the broader lifecycle story.',
  },
  {
    capability: 'AI guidance, recommendations, and personalized journeys',
    lifecycle: 'Cross-lifecycle',
    sisOpen: 'Now',
    ellucian: 'Marketed',
    workday: 'Marketed',
    anthology: 'Marketed',
    note: 'The differentiator is not having AI, but making AI operationally useful, reviewable, and policy-bound.',
  },
  {
    capability: 'Open architecture and self-host optionality',
    lifecycle: 'Platform strategy',
    sisOpen: 'Now',
    ellucian: 'Closed',
    workday: 'Closed',
    anthology: 'Closed',
    note: 'This is a strategic differentiator for SIS/OPEN rather than a parity gap.',
  },
]

export const procurementTracks = [
  {
    stage: 'RFI',
    title: 'Market discovery and architecture fit',
    text:
      'Institutions use RFIs to discover what the market can realistically support across admissions lifecycle workflows, integrations, accessibility, AI controls, and deployment options before they harden a scope.',
    asks: [
      'Lifecycle coverage and product roadmap',
      'Integration posture with incumbent SIS, CRM, LMS, and identity',
      'Security, accessibility, hosting, and compliance model',
      'AI explainability, permissions, and fallback design',
    ],
  },
  {
    stage: 'RFP',
    title: 'Scored functional and implementation requirements',
    text:
      'RFPs turn the needs analysis into scored requirements across application workflows, records, workflows, reports, services, and contractual commitments.',
    asks: [
      'Functional response matrix by module and workflow',
      'Implementation approach, staffing, migration, and training',
      'Role security, reporting, APIs, and data exchange',
      'Support SLAs, references, and comparable deployments',
    ],
  },
  {
    stage: 'RFQ',
    title: 'Commercial structure and vendor qualification',
    text:
      'RFQs and pricing phases narrow the field to qualified vendors and force clean pricing, licensing, services, and optionality details before award.',
    asks: [
      'Subscription, implementation, and optional-services pricing',
      'Proof of comparable higher-ed deployments',
      'Commercial terms, renewal model, and service boundaries',
      'Implementation partner and subcontractor qualifications',
    ],
  },
]

export const procurementChecklist = [
  {
    category: 'Functional scope',
    rfi: 'Show lifecycle breadth and where the platform already operates in production.',
    rfp: 'Respond to module-level requirements such as admissions, records, advising, aid, and communications.',
    rfq: 'Price the base scope, options, and phased rollout clearly.',
    sisOpen: 'Admissions-to-enrollment is explicit now; later lifecycle modules are mapped with build-sequence status.',
  },
  {
    category: 'Integrations and interoperability',
    rfi: 'Describe coexistence with Banner, Colleague, PeopleSoft, Slate, Canvas, SSO, and document systems.',
    rfp: 'Commit to APIs, file exchange, eventing, and migration or sync requirements.',
    rfq: 'Separate implementation effort, connector pricing, and ongoing support costs.',
    sisOpen: 'Coexistence is part of the strategy and should become a formal interface contract.',
  },
  {
    category: 'Security, accessibility, and compliance',
    rfi: 'Explain hosting, FERPA posture, role controls, accessibility, and auditability.',
    rfp: 'Answer detailed requirements for permissions, logs, data protection, and accessibility support.',
    rfq: 'Clarify shared responsibility, certifications, and included security services.',
    sisOpen: 'Open architecture is a differentiator, but procurement-grade controls must be documented and testable.',
  },
  {
    category: 'AI governance',
    rfi: 'Explain where AI is used, what data it touches, and how staff retain control.',
    rfp: 'Provide review, approval, traceability, confidence, and fallback behaviors by workflow.',
    rfq: 'Clarify what AI capabilities are included, metered, or optional.',
    sisOpen: 'This is a primary differentiation area and needs a crisp procurement story, not just product copy.',
  },
  {
    category: 'Implementation and change management',
    rfi: 'Describe deployment model, migration approach, and required institutional effort.',
    rfp: 'Commit to staffing, timeline, training, data conversion, testing, and cutover model.',
    rfq: 'Break out one-time services, training, partner costs, and renewals.',
    sisOpen: 'The tmux and Codex builder model is internal; the external implementation story still needs customer-facing packaging.',
  },
  {
    category: 'Vendor maturity and references',
    rfi: 'Show roadmap credibility, target segment fit, and deployment examples.',
    rfp: 'Provide references, similar-sized institutions, and proof of delivered scope.',
    rfq: 'Confirm commercial viability, staffing, and partner qualifications.',
    sisOpen: 'This is the current gap versus incumbents and must be mitigated by a narrower wedge and stronger proof.',
  },
]
