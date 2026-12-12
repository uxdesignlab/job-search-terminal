export type HelpIconName =
  | "applications"
  | "bot"
  | "briefcase"
  | "file"
  | "globe"
  | "key"
  | "laptop"
  | "lock"
  | "message"
  | "search";

export type HelpStep = {
  title: string;
  body: string;
};

export type HelpSection = {
  id: string;
  title: string;
  intro?: string;
  steps?: HelpStep[];
  bullets?: string[];
  callout?: {
    title: string;
    body: string;
  };
};

export type HelpExternalLink = {
  label: string;
  href: string;
};

export type HelpPage = {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  category: string;
  readTime: string;
  icon: HelpIconName;
  image?: {
    src: string;
    alt: string;
  };
  highlights: string[];
  sections: HelpSection[];
  externalLinks?: HelpExternalLink[];
  related: string[];
};

export const helpPages: HelpPage[] = [
  {
    slug: "getting-started",
    title: "Getting started with Job Search Terminal",
    shortTitle: "Getting started",
    description: "Set the app up, teach it what work you want, and learn the routine you will repeat each day.",
    category: "Setup",
    readTime: "10 min",
    icon: "laptop",
    image: {
      src: "/images/job-search-terminal/job-search-terminal-dashboard.png",
      alt: "Job Search Terminal dashboard with setup and activity sections",
    },
    highlights: [
      "The app runs on your own computer. Your resumes and job list stay there.",
      "You need to connect one AI service before the app can score jobs or write resumes. Some cost money to use; Ollama is free.",
      "Once set up, the daily routine is: scan for jobs, review them, tailor a resume, apply yourself.",
    ],
    sections: [
      {
        id: "what-it-is",
        title: "What this app does",
        intro:
          "Job Search Terminal is a job-search workspace that runs on your own computer. It finds job postings, scores how well each one fits you, writes a tailored resume for the ones worth applying to, and keeps track of where every application stands.",
        bullets: [
          "You do not create an account, and there is nothing to subscribe to.",
          "Your profile, resumes, job list, and application history are saved on your computer, not on someone else's.",
          "The app contacts an AI service only when you ask it to do something — score a job, write a resume, draft an answer. It is not listening in the background.",
          "The app never applies for you. It never sends a message to a recruiter and never fills in a form on a company's website. You do that part yourself, deliberately.",
        ],
      },
      {
        id: "words",
        title: "A few words you will see",
        intro:
          "This app borrows some words from the hiring industry. You do not need to know them to use it, but they turn up on screen, so here is what they mean.",
        bullets: [
          "AI service (or provider) — the company whose artificial intelligence does the thinking: OpenAI, Anthropic, Google Gemini, or Ollama. You pick one. The app has no AI of its own.",
          "API key — a long password you get from an AI service so the app can use your account there. You copy it once and paste it into Settings. Treat it like a credit card number.",
          "ATS, or applicant tracking system — the software companies use to collect and sort applications. Greenhouse, Lever, and Ashby are common ones. When the app says it is scanning ATS sources, it means it is reading company job pages directly, the same ones you would open in a browser.",
          "Job aggregator — a site that gathers postings from many places into one list. Adzuna is one the app can read from.",
          "Scan — one round of looking for new jobs. You start it; it does not run on its own.",
          "Lane — one version of your resume, kept for one kind of role. Most people need two or three.",
        ],
      },
      {
        id: "first-run",
        title: "Setting up the first time",
        intro:
          "The app cannot help until it knows who you are and what work you are looking for. This takes about fifteen minutes and you only do it once.",
        steps: [
          {
            title: "Connect one AI service",
            body: "Open Account → Settings → AI Provider. Pick one service and follow it through. OpenAI, Anthropic, and Google Gemini each need an API key, which you get from their website — this usually costs a few dollars a month in usage. Ollama is free and runs on your own computer instead, but it takes more setting up and needs a reasonably powerful machine. Save, then press the test button to check it works. The AI providers guide walks through each one.",
          },
          {
            title: "Upload your resumes",
            body: "Open Account → Profile → Resumes. Upload a PDF for each kind of role you are going after — for example one for leadership roles and one for hands-on roles. Each of these is called a lane. One is enough to start.",
          },
          {
            title: "Let the app read your resume",
            body: "Open Account → Profile → Overview and press Extract with AI. The app reads your uploaded resume and fills in your skills, job titles, and history. Read what it came up with before you move on — it gets things wrong sometimes, and everything is editable.",
          },
          {
            title: "Say what you are looking for",
            body: "Still in Profile, go through the job titles you want, the words that should rule a job out, where you are willing to work, whether you want remote or on-site, and anything you will not accept. These answers decide which jobs the app finds and how it scores them, so it is worth being honest rather than broad.",
          },
          {
            title: "Run your first scan",
            body: "Go back to the Dashboard and press Scan for new jobs. The app checks around fifty company job pages, plus Dice and the Himalayas remote job board, plus Adzuna if you set it up. A progress window shows what it is working through. When it finishes, the new jobs are waiting under Jobs.",
          },
        ],
        callout: {
          title: "The first scan can look disappointing",
          body: "A first scan often returns few jobs, or none. That usually means your job titles are too narrow or your locations too specific, not that the app is broken. Widen them in Profile and scan again.",
        },
      },
      {
        id: "optional-keys",
        title: "Optional: find more jobs",
        intro:
          "Two more services widen the search. Both have a free tier, and the app works without either. Skip this section until you want more jobs than the built-in sources give you.",
        steps: [
          {
            title: "Adzuna — more job listings",
            body: "Adzuna gathers postings from across the web. Sign up at developer.adzuna.com for a free App ID and API Key, worth 2,000 searches a month. Paste both into Account → Settings → AI Provider → Job search keys. From then on every scan includes Adzuna automatically — there is nothing else to press. It searches using the title keywords you set under Account → Settings → Scanning → Title filters, so it helps to have a few short ones there, like product design or ux.",
          },
          {
            title: "Brave Search — find more companies to watch",
            body: "This one does not find jobs. It finds new companies whose job pages the app can then watch. Sign up at brave.com/search/api for a key and paste it into the same Job search keys section. A Search for companies button then appears in Settings → Companies. Brave gives a free credit each month (its site shows the current amount). The app stops itself at 250 Brave searches a month so you stay inside it.",
          },
        ],
        callout: {
          title: "You already have around fifty companies",
          body: "The app comes with roughly fifty companies set up and ready to scan. Settings → Companies has two buttons that look for more — Crawl for companies and Search for companies. Neither turns anything on by itself: they add candidates to a list, and you decide which ones to keep.",
        },
      },
      {
        id: "daily-loop",
        title: "What you do each day",
        intro:
          "Once you are set up, the same four steps repeat. Fifteen to thirty minutes is a normal session.",
        steps: [
          {
            title: "Find new jobs",
            body: "Press Scan for new jobs on the Dashboard. You can also add a job by hand with Add Job when you find one somewhere else, or use the browser scanner to pull jobs from LinkedIn and similar sites.",
          },
          {
            title: "Review what came in",
            body: "Open Jobs and narrow the list with the filters. Open anything promising and press Evaluate. The app scores the fit, names the gaps between you and the role, flags anything that looks off about the posting, and suggests what to do next.",
          },
          {
            title: "Tailor a resume and apply",
            body: "For jobs worth pursuing, generate a resume written for that posting and draft answers to their application questions. Then go to the company's own site and apply yourself. The app does not submit anything.",
          },
          {
            title: "Keep track",
            body: "Update each job's status as things move, and set a follow-up date when you are waiting on someone. The Dashboard then tells you what needs attention today so you are not keeping it in your head.",
          },
        ],
      },
    ],
    related: ["ai-providers", "job-search", "privacy-data"],
  },
  {
    slug: "ai-providers",
    title: "Add and manage AI providers",
    shortTitle: "AI providers",
    description: "Connect the AI service that scores your jobs and writes your resumes. Covers what each one costs, how to get a key, and how to set up a free local option.",
    category: "Setup",
    readTime: "12 min",
    icon: "key",
    image: {
      src: "/images/job-search-terminal/job-search-terminal-ai-provider-settings.png",
      alt: "AI provider settings screen with provider cards and connection controls",
    },
    highlights: [
      "One service is enough. You can add more later as backups.",
      "OpenAI, Anthropic, and Google Gemini charge for what you use. Ollama is free but runs on your own computer.",
      "Always press Test connection after saving. It is the only way to know it actually works.",
    ],
    sections: [
      {
        id: "provider-choice",
        title: "Choosing a service",
        intro:
          "The app has no artificial intelligence of its own. It borrows someone else's, and you decide whose. There are four to choose from, and one is enough. If you set up more than one, you put them in order and the app works down the list: the top one does the work, and if it is down or refuses, the next one takes over without asking you.",
        bullets: [
          "OpenAI — does everything the app can do, including turning your spoken interview practice into text. A common first choice.",
          "Anthropic — scores jobs, drafts answers, writes outreach messages, and researches companies.",
          "Google Gemini — the same, and it can also handle spoken practice.",
          "Ollama — free, and runs on your own computer, so nothing you feed it ever leaves the machine. It cannot do spoken practice, and it needs a reasonably powerful computer.",
          "The three paid services bill you for what you use. Scoring a single job costs a fraction of a cent; a heavy day might reach a few dollars. Set a spending limit on their website if that worries you.",
        ],
      },
      {
        id: "resume-writer",
        title: "Choose which service writes your resumes",
        intro:
          "Scoring a job and writing a resume are different jobs. A free local model is fine for the first. For the resume — the document an employer actually reads — a paid service usually writes better and much faster. You can use one for each.",
        steps: [
          {
            title: "Open the setting",
            body: "Go to Account → Settings → AI Provider. Under the provider list, find Resume writing uses.",
          },
          {
            title: "Pick a service",
            body: "Same as provider priority uses the list above, exactly as before. Pick a service by name to have it write resumes while everything else keeps using the list. Only services you have set up appear. Ollama appears once it is switched on in the list above and answering.",
          },
          {
            title: "Save",
            body: "Press Save settings. The next resume you generate, and every ✨ Improve, uses the service you picked.",
          },
        ],
        bullets: [
          "It covers three things: reading the job posting for its requirements and keywords, writing the resume sections, and ✨ Improve.",
          "If the service you picked fails or runs out of credits, the app works down your provider list instead, so a resume still gets written.",
          "On a local model a resume can take two or three minutes. On a paid service it is usually under a minute.",
        ],
        callout: {
          title: "This changes what leaves your computer",
          body: "If you pick a paid service here, your resume text, your gap answers, and the job posting are sent to that service each time you generate or improve a resume — even if Ollama does everything else. Leave it on Same as provider priority, with Ollama at the top of the list, to keep resume writing on your own computer.",
        },
      },
      {
        id: "credits",
        title: "When a service runs out of credits",
        intro:
          "Paid services stop answering when your prepaid balance runs out, or when a free allowance is used up for the day. Waiting does not fix this — only adding credits does.",
        bullets: [
          "The app notices, and a yellow bar appears across the top of every page naming the service that is out of credits and the one being used instead.",
          "While that bar shows, the app skips the empty service and uses the next one in your list, including Ollama if you have it switched on. Anything AI writes in that time tells you which service did the work.",
          "If nothing else is available, the bar turns red and says No AI provider has credits left. AI buttons will show an out-of-credits message until you fix it.",
          "To fix it, add credits on the service's own website. Then open Account → Settings → AI Provider and press Test connection. When the test passes, the bar goes away.",
          "Saving a different API key for that service also clears the bar, because a new key may belong to an account with credits.",
        ],
      },
      {
        id: "get-openai-key",
        title: "Create an OpenAI API key",
        steps: [
          {
            title: "Open the OpenAI platform",
            body: "Go to the OpenAI API dashboard and sign in to the account you want billed for API usage.",
          },
          {
            title: "Create a key",
            body: "Create a new API key from the dashboard. Copy it immediately because providers typically show full secret keys only once.",
          },
          {
            title: "Add it to the app",
            body: "In Job Search Terminal, open Account → Settings → AI Provider, select OpenAI, paste the key, choose the model, save, and test the connection.",
          },
        ],
      },
      {
        id: "get-anthropic-key",
        title: "Create an Anthropic API key",
        steps: [
          {
            title: "Open Anthropic Console",
            body: "Create or sign into your Anthropic Console account. Anthropic's API access, billing, users, workspaces, and keys are managed through the Console.",
          },
          {
            title: "Generate the key",
            body: "Create a key in Account Settings or the relevant workspace. Keep the key private and copy it before leaving the key screen.",
          },
          {
            title: "Add it to the app",
            body: "Open Account → Settings → AI Provider, select Anthropic, paste the key, save, and run the connection test.",
          },
        ],
      },
      {
        id: "get-gemini-key",
        title: "Create a Google Gemini API key",
        steps: [
          {
            title: "Open Google AI Studio",
            body: "Go to Google AI Studio and open the API keys area. Google states that Gemini API keys are created and managed there.",
          },
          {
            title: "Create or choose a project",
            body: "Create a key for the Google Cloud project you want to use. If a project is missing, import or select the correct project first.",
          },
          {
            title: "Add it to the app",
            body: "Open Account → Settings → AI Provider, select Google Gemini, paste the key, save, and run the connection test.",
          },
        ],
      },
      {
        id: "setup-ollama",
        title: "Set up Ollama (free local AI, no API key)",
        intro:
          "Ollama is a free program that runs artificial intelligence on your own computer instead of someone else's. Nothing you give it leaves your machine, and it costs nothing to run. The trade-off is that it needs a fairly powerful computer, the answers are usually a little weaker than the paid services, and there are a few more steps to get going. Those steps involve typing commands into a terminal — the plain text window described in the setup guide. You only do it once.",
        steps: [
          {
            title: "Install Ollama",
            body: "Download and install Ollama from ollama.com. The installer registers the ollama command in your terminal and, on macOS and Windows, adds a menu-bar app that keeps the server running. Supported on macOS, Linux, and Windows.",
          },
          {
            title: "Pull a model",
            body: "A model is the actual artificial intelligence — Ollama is only the program that runs it, so you have to download one. Open a terminal and type: ollama pull llama3.1:8b — then wait, because it is a few gigabytes. That one suits most people and needs about 6 GB of memory free. Bigger models answer better but need more: qwen2.5:14b wants about 10 GB, llama3.1:70b about 48 GB. There are more to browse at ollama.com/library.",
          },
          {
            title: "Start the server",
            body: "Ollama has to be awake for the app to reach it. Either open the Ollama app from your applications, or type ollama serve in a terminal. Leave it running the whole time you are using Job Search Terminal. If you close the terminal or quit the Ollama app, it stops, and Job Search Terminal will report that it cannot reach it.",
          },
          {
            title: "Enable Ollama in settings",
            body: "Open Account → Settings → AI Provider and tick the box next to Ollama. A settings panel opens underneath.",
          },
          {
            title: "Confirm the base URL",
            body: "The base URL is the address the app uses to reach Ollama. It is already filled in as http://localhost:11434, which means \"this computer\". Leave it exactly as it is unless you deliberately set Ollama up on a different machine.",
          },
          {
            title: "Choose a model",
            body: "Press Choose… and the app asks Ollama which models you have downloaded. Pick the one from step 2. An empty list means either Ollama is not running or the download did not finish — go back and check both.",
          },
          {
            title: "Set priority and save",
            body: "Drag Ollama to the top of the list so it does the work by default. Anything below it is a backup for when Ollama is not running. Press Save, then Test connection — this is the step that tells you whether it genuinely works, so do not skip it.",
          },
        ],
        callout: {
          title: "Choose the right model size for your machine",
          body: "A model too big for your computer\'s memory will crawl or fail outright, so match it to your machine. Roughly: 7B–8B models want 6–8 GB free and are fine for most work; 14B models want 10–12 GB and give tidier answers; 70B models want 40–48 GB and come close to the paid services. Settings → AI Provider lists suggested models for each memory size.",
        },
      },
      {
        id: "key-safety",
        title: "Keeping your key safe",
        intro:
          "An API key is charged to your card. Anyone who gets hold of one can spend your money, so it deserves the same care as a password.",
        bullets: [
          "Never paste a key into a screenshot, a shared document, a chat, or anywhere public.",
          "If you think a key has been seen by anyone else, delete it on the service\'s website and make a new one. This is quick and free.",
          "Set a monthly spending limit on the service\'s website. Every one of them offers this, and it is the safest way to cap a surprise.",
          "The app stores your key on your own computer, alongside its other data. It is not sent anywhere except to the service it belongs to.",
        ],
        callout: {
          title: "Why the app asks for a key",
          body:
            "Job Search Terminal is free and runs on your computer. There is no company behind it paying an AI bill on your behalf, and no subscription to collect one from you. So when the app needs artificial intelligence, it uses your account at the service you chose — which is why it needs your key.",
        },
      },
      {
        id: "discovery-aggregators",
        title: "Discovery and aggregator keys",
        intro:
          "These two are optional and have nothing to do with the AI features. They widen where the app looks for work. Skip them until the built-in sources stop being enough.",
        steps: [
          {
            title: "Brave Search API key",
            body: "This one finds companies, not jobs. It searches the web for company job pages the app knows how to read, and adds what it finds to a list for you to review — it never switches a company on by itself. Sign up at brave.com/search/api for a key. A Search for companies button then appears in Settings → Companies. The app makes at most 250 Brave searches a month, so a free key is not charged. Settings → Companies shows how many are used.",
          },
          {
            title: "Adzuna App ID and API Key",
            body: "Adzuna gathers job postings from across the web. Once its keys are in, every scan searches it — no browser, no login, nothing to click. It searches the title keywords from Account → Settings → Scanning → Title filters, not your full job titles. Adzuna wants every word you give it to appear in the job title, so a short keyword like product design finds plenty and a whole title like Head of Product Design & Strategy finds nothing. Sign up at developer.adzuna.com for a free App ID and API Key worth 2,000 searches a month.",
          },
          {
            title: "Add the keys",
            body: "Open Account → Settings → AI Provider, scroll to Job search keys, paste your keys, and save. The Search for companies button appears in Settings → Companies once the Brave key is present. The Job aggregators card with the Scan with Adzuna button appears once both Adzuna keys are present.",
          },
        ],
      },
    ],
    externalLinks: [
      { label: "OpenAI API quickstart", href: "https://platform.openai.com/docs/quickstart" },
      { label: "Anthropic API overview", href: "https://docs.anthropic.com/en/api/overview" },
      { label: "Anthropic API access help", href: "https://support.anthropic.com/en/articles/8114521-how-can-i-access-the-anthropic-api" },
      { label: "Gemini API keys", href: "https://ai.google.dev/gemini-api/docs/api-key" },
      { label: "Adzuna developer API (free tier)", href: "https://developer.adzuna.com" },
      { label: "Brave Search API (free tier)", href: "https://brave.com/search/api" },
      { label: "Ollama — download and model library", href: "https://ollama.com" },
    ],
    related: ["getting-started", "evaluate-tailor", "troubleshooting"],
  },
  {
    slug: "resume-lanes",
    title: "Your resumes: uploading, building, and getting them read",
    shortTitle: "Resume lanes",
    description: "Keep a separate resume for each kind of role you want, and write them so the software companies use to sort applications can actually read them.",
    category: "Profile",
    readTime: "14 min",
    icon: "file",
    image: {
      src: "/images/job-search-terminal/job-search-terminal-profile-setup.png",
      alt: "Profile setup screen with resume and profile extraction sections",
    },
    highlights: [
      "Keep one resume for each kind of role you are going after, not one resume for everything.",
      "Plain layouts get read correctly. Columns, graphics, and text boxes often do not.",
      "PDF is usually the safest file type — but always send whatever the employer asks for.",
    ],
    sections: [
      {
        id: "lanes",
        title: "What a lane is",
        intro:
          "A lane is one of your resumes, kept for one kind of role. If you are applying for two genuinely different sorts of job — say, managing a team and doing the work yourself — one resume cannot make a strong case for both. So you keep two, and the app tailors whichever one fits the job in front of it. Two or three lanes is normal. Start with one.",
        bullets: [
          "A leadership lane, for roles where you manage people, set direction, or answer to executives.",
          "A hands-on lane, for roles where you do the work yourself — designing, building, researching, shipping.",
          "An operations or programme lane, for roles about delivery, process, and joining up work across teams.",
          "An industry lane, when a particular field expects experience you would otherwise bury.",
        ],
      },
      {
        id: "upload",
        title: "Upload a resume",
        steps: [
          {
            title: "Open the Resumes tab",
            body: "Go to Account → Profile → Resumes. Each lane has its own upload area.",
          },
          {
            title: "Rename the lane",
            body: "Give the lane a name that tells you when to use it. Examples: Product Leadership, Senior IC, Research Ops, Enterprise Design.",
          },
	          {
	            title: "Upload the PDF",
	            body: "Click Upload PDF or Replace PDF for that lane. The app extracts the text so AI evaluation and tailoring can use it.",
	          },
	          {
	            title: "Approve the builder version",
	            body: "Open Review builder for the lane, confirm the detected sections, add or remove sections if needed, then approve the version used for job-specific generation.",
	          },
	          {
	            title: "Run extraction",
	            body: "Go back to Account → Profile → Overview and run Extract with AI. Then review the profile tabs before scanning jobs.",
	          },
	        ],
	      },
	      {
	        id: "create-from-scratch",
	        title: "Create a resume from scratch",
	        intro:
	          "Instead of uploading a PDF, you can build a resume directly in the app. Use this approach when you want to start fresh, when you have no existing resume file, or when you want to design a resume specifically for tailoring.",
	        steps: [
	          {
	            title: "Click Create new resume",
	            body: "Open the Resumes page or go to Account → Profile → Resumes. Click the Create new resume button. The app generates a blank resume with starter sections.",
	          },
	          {
	            title: "Enter your name and headline",
	            body: "The header section collects your name, job title or headline, and contact information (email, phone, website, LinkedIn).",
	          },
	          {
	            title: "Add your core sections",
	            body: "The builder starts with sections for professional summary, key achievements, experience, and skills. Edit each section title and content. You can reorder, rename, hide, or delete sections as needed.",
	          },
	          {
	            title: "Use AI to improve sections",
	            body: "For any section, click Improve to let AI enhance the wording and impact while keeping your voice and facts intact.",
	          },
	          {
	            title: "Save as draft or approve",
	            body: "Click Save draft to preserve your work without committing to it. Click Approve version when you are satisfied. If you leave without saving, a confirmation dialog will ask whether to save, discard, or continue editing.",
	          },
	          {
	            title: "Refine before tailoring",
	            body: "Return to edit the approved resume using the back-up workflow. The builder is available anytime to refine sections before generating job-specific versions.",
	          },
	        ],
	      },
	      {
	        id: "builder",
	        title: "Resume builder versions",
	        bullets: [
	          "Existing uploaded resumes are converted from stored extracted text; you do not need to upload them again.",
	          "The Resumes page shows each lane in the same dashboard table pattern as Jobs, with direct review and approve actions.",
	          "The builder keeps the sections it detects from your resume and lets you rename, reorder, add, or remove sections.",
	          "The builder uses a split editor and live preview so you can check the rendered resume while editing source sections.",
	          "Custom sections such as Recognition can be kept as part of the approved lane.",
	          "A lane must have an approved builder version before it is used for tailored resume generation.",
	        ],
	      },
      {
        id: "ats-meaning",
        title: "Why a plain resume gets further",
        intro:
          "Most companies collect applications through software — an applicant tracking system, usually shortened to ATS. Greenhouse, Lever, and Workday are common ones. When you upload a resume, that software tries to read it and pull out your job titles, dates, and skills. If it cannot read your layout, it fills in blanks or garbles them, and a recruiter searching for your skill may never see you. None of this is about tricking the software. It is about not confusing it.",
        bullets: [
          "Use the headings people expect: Summary, Experience, Education, Skills, Certifications, Projects.",
          "Put your most recent job first and work backwards.",
          "Make sure your resume is real text. If you cannot select a line with your cursor, neither can the software.",
          "Keep anything that matters out of graphics, icons, tables, text boxes, and page headers and footers. These are where content most often gets lost.",
          "Use one ordinary font and keep the formatting consistent.",
          "Where a job posting uses a particular word for something you have genuinely done, use their word. Never claim something you have not done to match a posting.",
          "Keep your phone and email as ordinary text, and fill in the application form fields too — do not rely on the upload alone.",
        ],
      },
      {
        id: "pdf",
        title: "Which file type to send",
        intro:
          "PDF is usually safest: it looks the same on every computer and nobody can edit it by accident. But the right file type is always the one the employer asked for. If the form says Word, send Word.",
        bullets: [
          "Send a PDF when the form accepts one — and check you can select the text in it with your cursor first.",
          "Send a Word file (.docx) when the employer asks for Word.",
          "Never send a scanned or photographed resume. To software it is a picture, and a picture contains no words it can read.",
          "Name the file so a stranger knows what it is: Jane-Smith-Resume-Product-Leadership.pdf.",
          "If you also keep a designed, visual resume for networking, keep a plain version alongside it for applications.",
        ],
      },
      {
        id: "bullet-quality",
        title: "Writing bullet points that land",
        intro:
          "This matters twice over: a recruiter reads these in about six seconds, and the app scores against them too. Vague bullets score badly and read badly.",
        bullets: [
          "Start with what you did. \"Rebuilt the checkout flow\", not \"Was responsible for checkout\".",
          "Say what it was — the product, the team, the customers, the problem. A stranger should picture it.",
          "Give a number wherever you honestly can: how much, how many, how much faster.",
          "Tie your strongest bullets to what the job posting actually asks for.",
          "Cut anything you could not back up in an interview. Those bullets cost you more than they earn.",
        ],
        callout: {
          title: "Keep your uploaded resume honest",
          body:
            "Your uploaded resume is the source of truth, so everything in it should be true and yours. The app rewrites emphasis and wording for a specific job from that material — it should never be inventing anything. Read every generated resume before you send it, and check that you recognise every claim.",
        },
      },
    ],
    externalLinks: [
      { label: "UMSL ATS resume guide", href: "https://www.umsl.edu/career-services/resources/ats.html" },
      { label: "University of Rochester ATS overview", href: "https://careereducation.rochester.edu/blog/2022/10/03/what-is-an-applicant-tracking-system-your-questions-answered/" },
      { label: "University of Minnesota Duluth ATS tips", href: "https://career.d.umn.edu/students/resume-cover-letter/applicant-tracking-system-ats-tips" },
      { label: "USC resume format guidelines", href: "https://careers.usc.edu/resources/resume-format-guidelines/" },
    ],
    related: ["ai-providers", "evaluate-tailor", "job-search"],
  },
  {
    slug: "job-search",
    title: "Search, import, and review jobs",
    shortTitle: "Job search",
    description: "How the app finds jobs, how to add ones it missed, and how to keep the list manageable once it fills up.",
    category: "Jobs",
    readTime: "15 min",
    icon: "search",
    image: {
      src: "/images/job-search-terminal/job-search-terminal-jobs-table.png",
      alt: "Jobs table with fit scores, filters, and application statuses",
    },
    highlights: [
      "A scan searches using the job titles and locations you set in your profile. If it finds nothing, that is usually the place to look first.",
      "Remote regions accepts a whole region. Type Europe, EU, or APAC instead of naming countries one at a time.",
      "Nothing runs on its own unless you switch on Automatic scans and choose how often. Otherwise you press the button.",
    ],
    sections: [
      {
        id: "clean-up-old-jobs",
        title: "Clear old jobs without losing your work",
        intro: "Job list maintenance checks untouched jobs marked Found. Jobs you have edited, reviewed, applied to, or prepared work for are protected, even if you change their status back to Found. Opening a job alone does not protect it.",
        steps: [
          { title: "Check the postings", body: "On Jobs, click Verify active postings. The count shows progress. A long list takes several minutes: the app deliberately spaces out its requests so it does not hammer any one job site. Click Stop if you need to end the check; completed results stay available." },
          { title: "Review the reasons", body: "Posting closed or unavailable means the check found evidence that the posting is gone or closed. 30+ days old · Could not verify means the job has been saved here for at least 30 days and the app cannot confirm it is open. That job may still be available." },
          { title: "Choose jobs to archive", body: "Search the candidates or use Cleanup reason and Sort by. Each row shows when it was saved, why it was listed, and when it was checked. Use Checked posting link to inspect the evidence page when a link is available." },
          { title: "Confirm the count", body: "Click Archive selected, then confirm the count. Jobs you have acted on since the check are kept. Nothing is archived just because you ran a check." },
          { title: "Restore a job if needed", body: "Open Archived and click Restore. Restoring puts the job back in Jobs and protects it from future cleanup." },
        ],
        bullets: [
          "Jobs saved less than 24 hours ago are protected. The saved date is when the job entered this app, not when the employer posted it.",
          "Verification checks public posting links. A working job-board page does not prove the employer is still hiring. The check does not use AI or send your resume or profile.",
          "The check does not remove Applied, Rejected, Reviewed, or other jobs you have acted on. You choose any manual removal of those jobs yourself.",
        ],
      },
      {
        id: "select-job-ranges",
        title: "Select several jobs at once",
        intro: "Select a checkbox, then Shift-click another to select a range. This works in Jobs and in the cleanup preview. Hold Shift and uncheck a checkbox to clear that range instead.",
        bullets: [
          "You can also focus a checkbox and press Shift+Space. Space without Shift changes just that checkbox and sets a new starting point.",
          "Ranges follow the order you see. Changing the sort, filters, or page resets the starting point. Hidden rows and other pages are not included.",
          "The top checkbox selects the displayed rows. In cleanup, Select all closed and Select all old unverified include every candidate with that reason, across pages and search filters. Review the selected count before confirming.",
          "Selecting a job does not change its status or count as reviewing it.",
        ],
      },
      {
        id: "where-you-will-work",
        title: "Say where you will work",
        intro:
          "Open Account → Profile → Preferences. Two location boxes sit under Work arrangement, and they answer different questions. Getting them confused is the most common reason a scan comes back nearly empty.",
        bullets: [
          "On-site / hybrid locations is where you would physically travel to. Put the cities, states, or countries you would commute to here. Only hybrid and on-site jobs are checked against it.",
          "Remote regions is which countries you can work from remotely. A job posted as Germany (Remote) is only kept if Germany is covered by something in this box.",
          "Leaving Remote regions empty means remote work from anywhere is fine. Empty is the widest setting, not the narrowest.",
          "A job that just says Remote, with no country named, is never ruled out. The app does not guess at a country the posting did not state.",
        ],
        callout: {
          title: "Europe and European Union are not the same choice",
          body: "European Union covers the 27 member states. Europe covers those plus the UK, Switzerland, Norway, and the rest of the continent. A posting that says EU work authorization required genuinely excludes the UK, so the app keeps the two apart rather than treating them as one. Pick the one that matches where you can actually work.",
        },
      },
      {
        id: "picking-a-region",
        title: "Accept a whole region instead of listing countries",
        intro:
          "You do not have to name all 27 EU countries one at a time. Remote regions understands regions, and one of them stands for every country inside it.",
        steps: [
          {
            title: "Type the region name",
            body: "In Remote regions, type Europe, EU, APAC, Latin America, Nordics, or any other region. Around fifteen are recognised, including EMEA, North America, South America, Americas, Asia, Africa, Oceania, Middle East, Scandinavia, and Benelux.",
          },
          {
            title: "Pick it from under the Regions heading",
            body: "Matching regions appear at the top of the suggestion list under a Regions heading, each with a line saying what it covers. Pick one and it stands for every country in it — choosing European Union accepts a job posted in Germany, Spain, or Poland without you listing any of them.",
          },
          {
            title: "Do not pick from Places by mistake",
            body: "Suggestions under the Places heading are ordinary map lookups from OpenStreetMap, which has never heard of these regions. Typing EU offers a small town in France down there, and APAC offers a town in Uganda. Those are real places, not regions. Use Places when you genuinely mean one specific city, state, or country.",
          },
          {
            title: "Add something neither list offers",
            body: "Press Add typed location beside the box, or press Enter. Whatever you typed is added as it stands.",
          },
        ],
      },
      {
        id: "dashboard-scan",
        title: "Run a scan",
        steps: [
          {
            title: "Confirm setup",
            body: "The Dashboard shows a checklist of what is still missing. The scan button does not appear until you have connected an AI service, uploaded a resume, and said what you are looking for — a scan without those would have nothing to search for and nothing to score against.",
          },
          {
            title: "Start the scan",
            body: "Press Scan for new jobs on the Dashboard. The app works through the company job pages you have switched on, plus Dice and Himalayas, plus Adzuna if you set it up. A window shows each source moving from waiting to scanning to complete, so you can see what is slow and what failed. You do not have to wait: press Keep working while it scans to close the window. The button then reads Scanning…, pressing it shows the progress again, and a note pops up with View results when the scan is done.",
          },
          {
            title: "Watch a scan you are not looking at",
            body: "Any scan running in the background shows up live in the This week box on the Dashboard — the scheduled scan that runs by itself, a scan you closed with Keep working while it scans, and the background check described below. Each one has a progress bar and numbers, such as how many company job pages are checked. While a scan runs, Last scan says in progress. When it ends, the box's from scans count and Last scan update by themselves.",
          },
          {
            title: "Stop a scan",
            body: "To stop a scan that is running, press Stop scan in the scan window, next to Keep working while it scans. If you closed the window, or the scan started by itself, press Stop scan in the This week box on the Dashboard instead. The app stops opening company job pages and saves the jobs it found up to that point. Dice, Himalayas, and Adzuna finish the search they are on first, so it says Stopping for up to a minute before the results appear. The scan results say Stopped early. Company pages it did not reach are checked by the next scan. Stopping an automatic scan does not start it again: the next one runs at its usual time.",
          },
          {
            title: "Read the scan summary",
            body: "When it finishes, the Dashboard tells you how many companies it checked, how many new jobs it found, how many it filtered out for not matching your titles, how many it had already seen, and which sources it could not reach. A source that fails is worth noticing — a company that has moved its job page will keep failing until you fix or remove it.",
          },
          {
            title: "Review Fresh matches",
            body: "Fresh matches sits at the top of the Dashboard and holds only what this and recent scans turned up, within the time window you chose. Jobs you added by hand stay out of it, as does anything you have already applied to or turned down — it is meant to be the new post, not the whole pile.",
          },
          {
            title: "Choose the freshness window",
            body: "Old postings are usually filled. Open Account → Settings → Scanning and use the Fresh posting window card to say how far back to accept: 24 hours, 72 hours (the default), or 7 days. Every source obeys it.",
          },
          {
            title: "Let the app scan for you",
            body: "On the same tab, the Automatic scans card runs scans in the background. Tick Scan automatically, pick How often — every 6 hours (the default), every 8 hours, every 12 hours, or once a day — and press Save schedule. The card then says when the next scan is due and when the last one ran. Scans only happen while the app is running. If it was closed when a scan was due, the scan runs shortly after you start the app again. An automatic scan only adds jobs to your list. It never applies to a job or contacts anyone.",
          },
        ],
      },
      {
        id: "slow-down",
        title: "When a job board asks the app to slow down",
        intro:
          "Most company job pages live on three job-board services: Greenhouse, Ashby, and Lever. If you watch thousands of companies, a scan asks one of them for a lot of pages in a short time, and the service may start saying \"too many requests\". That is the service protecting itself. It does not mean anything is broken.",
        bullets: [
          "When it happens, the app stops asking that service straight away and puts its full speed into the other services, so the rest of the scan finishes as fast as usual. While the scan runs, the This week box says something like Greenhouse asked us to slow down · 2,831 pages moved to the background check. The scan results show the same news, saying how many company pages are left.",
          "Those pages are not skipped. The app checks them slowly in the background while it is open, starting with companies you have already shown interest in, and speeds up as long as the service keeps answering. If the service says no again, the app waits a little longer each time before trying again.",
          "The This week box on the Dashboard shows the check while it runs: a progress bar, how many company pages are checked, how many are left, and how many new jobs it has found so far. While a scan is running, the check waits for it to finish and says Background check waiting. A line at the top of Jobs says the same in one sentence. Both say Background check done when it finishes, even when nothing new turned up.",
          "New jobs do not appear in your list on their own, so the rows never jump while you are reading. Press Show N new jobs on the Jobs page when you are ready. Jobs found this way carry a Found after scan label for a day.",
          "You do not need to disable those companies. The Disable button is not offered for them, because their pages are fine.",
          "The background check only runs while the app is running. If you close the app, it picks up where it left off the next time you start it.",
          "To end it early, press Stop background check in the This week box. Jobs it already found stay in your list. The companies it had not reached yet are checked by your next scan instead, as usual.",
          "If you switch a company off or remove it while it is waiting, the background check skips it. If two services are waiting and only one asks the app to slow down again, the other keeps going.",
          "Scanning again while the background check is still going leaves its companies alone, so the scan does not ask the same service again too soon.",
        ],
      },
      {
        id: "sources",
        title: "Choosing which companies to watch",
        intro:
          "A source is one company\'s job page that the app checks on every scan. You start with around fifty and can add, remove, or switch off any of them. Three Settings tabs cover this, split up because the company list is long enough to bury anything sharing a page with it.",
        bullets: [
          "Settings → Scanning holds automatic scans, the fresh posting window, title filters, and job aggregators. Settings → Companies holds the company list itself, adding a company by hand, and the two buttons that look for more. Settings → Cleanup is where you clear out ones that no longer work.",
          "Open Account → Settings → Companies to enable or disable existing company sources.",
          "The company list shows 100 at a time. Type in Find a company to jump to one by name, or use Previous and Next. Sorting, column filters, and the counts above the table always cover the whole list, not just the page you are on.",
          "The checkbox at the top of the list switches every company that matches your search and filters on or off — on every page, not only the 100 you can see. Narrow the list first if you only mean some of them.",
          "Set the Fresh posting window (24 hours, 72 hours by default, or 7 days) under Settings → Scanning to control how old a posting can be before scans skip it as stale.",
          "Add a supported career page (Ashby, Greenhouse, or Lever) under Settings → Companies → Add a company when you want the scanner to watch a new company.",
          "Use title include filters for roles you want and exclude filters for titles you never want.",
          "When a company floods you with irrelevant roles, switch it off rather than deleting it. Switching off is reversible; deleting loses the setup.",
          "Press Validate sources to check which company pages still work. Each row then shows how many jobs it found, or Dead if the page has gone, or Unknown if it could not tell.",
          "Crawl for companies searches a large public archive of the web for company job pages the app can read.",
          "Search for companies does the same against live web search instead, so it catches newer companies. It needs a Brave Search key, added under Settings → AI Provider.",
          "Both buttons only ever produce a list of suggestions. You choose which ones to keep — neither switches a company on by itself.",
          "The Dashboard's Last source check shows when either company search last finished. Validate sources is separate: it refreshes the Live column for the full company list.",
          "Settings → Cleanup lists companies you added that are now switched off or whose address no longer works, and says why each one is there: Board not found, Temporary failure, Access refused, App error, Address not recognized, Other error, or Turned off by you. Click a reason at the top to see only those companies.",
          "Many companies end up switched off after one bad scan — the site was slow, or your internet was down. Before you remove anything, press Re-check. The app asks each board again and marks the ones that answer as Works again. It takes about a minute for every fifty companies, so a few hundred can take ten minutes. Keep the page open while it runs.",
          "Re-check never switches anything on by itself. Press Re-enable on a company, or Re-enable N that work for all of them, to put them back in your scans.",
          "Remove the ones marked Board not found or Address not recognized one at a time, or press Remove all and confirm. When a reason is selected, the button removes only that group. The app never removes a source on its own.",
        ],
      },
      {
        id: "manual",
        title: "Add a job manually",
        intro:
          "Plenty of good jobs never turn up in a scan — a friend forwards one, a recruiter emails, or it sits on a job board the app cannot read. Add those by hand and they behave exactly like scanned jobs from then on.",
        steps: [
          {
            title: "Open Jobs",
            body: "Click Jobs in the top navigation.",
          },
          {
            title: "Click Add Job",
            body: "Fill in the company, the job title, the link to the posting, the location, and the full job description. Paste the whole description, not a summary — the app scores you against the words in it, so a thin description produces a thin score.",
          },
          {
            title: "Evaluate normally",
            body: "From here it is an ordinary job. You can score it, generate a tailored resume, research the company, track it, skip it, or archive it, exactly as with anything a scan found.",
          },
        ],
      },
      {
        id: "email-alerts",
        title: "Import job alert emails",
        intro:
          "Job boards send alert emails full of postings. Rather than copying each one out by hand, save the email as a file and drop it into a folder the app watches.",
        bullets: [
          "Save the email from your mail program, then put the file into the `data/email-job-alert-imports/` folder inside the app\'s folder while the app is running. It accepts `.eml`, `.html`, and `.txt` files.",
          "The app reads the file and lists what it found, but adds nothing yet. You approve each one, or dismiss it.",
          "Anything you do not act on stays waiting. Nothing is added behind your back.",
          "Alert emails often link back to the job board rather than the employer. Open the job and, in the Resolve posting box, press Find posting to look for the real one — or paste the link yourself and press Save URL.",
          "The app never connects to your mailbox. It only reads files you put in that folder yourself.",
        ],
      },
      {
        id: "aggregator",
        title: "Scan with Adzuna",
        intro:
          "Adzuna is a job aggregator that indexes listings from many sources. Unlike browser-board scanning, it requires no browser or active session — the app queries its API directly from Settings.",
        steps: [
          {
            title: "Get the free keys",
            body: "Register at developer.adzuna.com for a free App ID and API Key. The free tier covers 2,000 queries per month, which is more than enough for regular scanning.",
          },
          {
            title: "Add the keys",
            body: "Open Account → Settings → AI Provider, scroll to Job search keys, and paste your Adzuna App ID and API Key. Save.",
          },
          {
            title: "Scan",
            body: "Go to Account → Settings → Scanning. A Job aggregators card appears at the bottom. Click Scan with Adzuna — it searches your title keywords and shows the import count inline when done.",
          },
          {
            title: "Find the company's own posting",
            body: "Adzuna does not share the company's own link to a job. So an Adzuna job links to its page on Adzuna, and the job page shows an Adzuna listing button and a Find the employer's posting box. Press Find posting to look for the same job on the company's Greenhouse, Lever, or Ashby job board, or paste the company's link into Posting URL and press Save URL. Until you do, Check live is hidden, because Adzuna's page cannot tell whether the company is still hiring.",
          },
        ],
        bullets: [
          "Be careful with the Apply for this job button on Adzuna's own page. For some jobs it is a paid ad that passes you through other job sites, and it can end on a different job altogether, or a page asking you to prove you are not a robot. If that happens, come back and use Find posting instead.",
        ],
        callout: {
          title: "What Adzuna covers",
          body: "Adzuna reaches jobs that may not show up in company job pages or browser-board searches. Each scan takes your first four title keywords and searches each one twice: once in your first on-site location, and once across the whole country. The nationwide pass matters because Adzuna never labels a job as remote, so searching the country and letting your Remote regions decide is the only way to reach a role open from anywhere. That is eight searches per scan, which keeps a free key inside its 2,000 a month. It reads up to 50 jobs per search, within your fresh-posting window: 24 hours, 72 hours by default, or 7 days.",
        },
      },
      {
        id: "himalayas",
        title: "Remote jobs from Himalayas",
        intro:
          "Himalayas is a job board that lists only remote jobs, and a lot of them. Every scan searches it for each of your include keywords from Account → Settings → Scanning → Title filters, looks back over roughly the last twelve hours, and keeps the jobs whose titles match. It needs no account and no key, and there is nothing to switch on.",
        bullets: [
          "Jobs from Himalayas show Himalayas in the Source column under Jobs.",
          "Short, general keywords work best — product design, ux, accessibility. Himalayas' search is loose, so the app checks every title against your keywords again before keeping a job. Only the first twelve keywords are searched. If you have no include keywords, it searches your target roles from Account → Profile instead, and keeps only jobs whose titles contain one of them.",
          "Watch the progress window during a scan. It names each keyword as Himalayas searches it.",
          "Himalayas does not share the company's own link to a job. Its listings only link back to Himalayas itself.",
          "So for each new Himalayas job, the app looks for the same job on the company's own job board, if the company uses Greenhouse, Lever, or Ashby. It only accepts a job with exactly the same title. A note in brackets such as (Remote) or (f/m/d) is ignored, but any other difference, like (Frontend) against (Backend), counts as a different job. If the company lists that title more than once for different places, the app picks one only when just one fits the countries the Himalayas job is open to. Otherwise it leaves the choice to you, rather than risk sending you to the wrong job.",
          "When it finds one, the job links straight to the company's posting. A small Found on Himalayas link beside Job posting still takes you back to the original listing.",
          "When it does not, the job page shows a Himalayas listing button and a Find the employer's posting box. See the steps below.",
          "Himalayas runs on every scan and cannot be switched off. When it reports a problem in the scan results, the row says Himalayas is part of every scan instead of offering Disable — that button only switches off company job pages. Dice and Adzuna work the same way.",
          "The app never applies for you, on Himalayas or anywhere else.",
        ],
        steps: [
          {
            title: "Press Find posting",
            body: "Open the job. In the Find the employer's posting box, press Find posting. The app checks the company's Greenhouse, Lever, and Ashby job boards for this exact title. If you have a Brave Search key, it also searches the web.",
          },
          {
            title: "Check the result and use it",
            body: "Each result says where it came from and, for a company job board, where the job is based. When a company has posted the same title for several places, all of them are listed, so pick the one that matches. Open it, make sure it is the same job, then press Use this posting. If nothing turns up, press Open web search, find the job on the company's careers page yourself, paste its link into Posting URL, and press Save URL.",
          },
          {
            title: "What changes once it is saved",
            body: "The job now links to the company's own posting, and Check live appears, so the app can tell you whether the job is still open. The app also tries to read the fuller job description from the company's page.",
          },
        ],
        callout: {
          title: "Why Check live is missing on some Himalayas jobs",
          body: "Himalayas blocks automated visits to its job pages, so the app cannot tell from Himalayas whether a job is still open. Check live appears once the job links to the company's own posting.",
        },
      },
      {
        id: "filters",
        title: "Use filters and saved presets",
        bullets: [
          "Use column menus to filter by source, company, recommendation, preference match, score, posted date, and status.",
          "Your last table sort and filter settings are restored the next time you open the app.",
          "Search across company and title when you need one role quickly.",
          "Save up to five filter presets for recurring reviews, such as Priority Remote, LinkedIn New, or Follow Up.",
          "Use Archived when you need to restore skipped or archived roles.",
        ],
      },
      {
        id: "company-jobs",
        title: "See every position at one company",
        intro:
          "Open any job and the company name sits under the job title. When the app is tracking more than this one role there, or you have applied there before, the name is a link.",
        bullets: [
          "Click it to open Jobs showing every position at that company — all of them, whatever status each one is at.",
          "A number after the name, like Reddit (2), is how many positions at that company you have already applied to. It counts anything you marked Applied or moved past it, including ones that came back as a rejection.",
          "The company name is plain text when the app is tracking only this one role there and you have never applied. There would be nothing on the other side of the link.",
          "While the list is focused on a company, your usual column filters are set aside so nothing is hidden — that is why applications and rejections show up here even though the list normally leaves them out. Press Show all jobs to go back to your own filters.",
          "Only active jobs are counted and shown. Anything you archived stays on the Archived page.",
        ],
      },
    ],
    externalLinks: [
      { label: "Adzuna developer API (free tier)", href: "https://developer.adzuna.com" },
      { label: "Brave Search API (free tier)", href: "https://brave.com/search/api" },
    ],
    related: ["linkedin-scanner", "troubleshooting", "evaluate-tailor"],
  },
  {
    slug: "linkedin-scanner",
    title: "Browser job board scanner guide",
    shortTitle: "Job board scanner",
    description: "Get jobs out of LinkedIn, Indeed, and similar sites, which the app cannot read on its own. Needs a separate AI assistant that can drive your browser.",
    category: "Jobs",
    readTime: "16 min",
    icon: "globe",
    image: {
      src: "/images/job-search-terminal/job-search-terminal-jobs-table.png",
      alt: "Jobs table showing imported job records and filterable source data",
    },
    highlights: [
      "This is the one part of the app that needs another program: an AI assistant that can use your browser.",
      "The assistant reads job postings and saves them to a file. Job Search Terminal picks that file up on its own.",
      "It only ever reads. It must never press Apply or message anyone, and you should stop it if it tries.",
    ],
    sections: [
      {
        id: "requirements",
        title: "What you need first",
        intro:
          "Sites like LinkedIn do not let other programs read their listings, so the app cannot scan them the way it scans company job pages. The way round it is to have an AI assistant look at the pages in your own browser, as if you were reading them yourself, and write down what it sees.",
        bullets: [
          "Claude Desktop with the Claude in Chrome extension, or Codex with its Chrome extension. Either one works; these are separate programs you install yourself.",
          "You already signed in to the job site in Chrome. The assistant uses your existing session and must never log in for you.",
          "Job Search Terminal running, and the assistant pointed at the app\'s folder so it can read the instructions kept there.",
          "Your job titles, locations, work preferences, and title filters filled in — the assistant reads its search terms from those rather than asking you.",
        ],
      },
      {
        id: "criteria",
        title: "What it searches for",
        intro:
          "You do not type search terms. The assistant reads them out of your profile, which means a scan is only as good as what you put there.",
        bullets: [
          "Your target job titles become the searches it runs.",
          "Your locations and remote preferences decide where it looks.",
          "Words you marked as wanted keep matching roles in.",
          "Words you marked as unwanted throw matching roles out before you ever see them.",
          "It favours jobs posted in the last seven days, because older ones are usually gone.",
        ],
      },
      {
        id: "run",
        title: "Run a browser-board scan",
        steps: [
          {
            title: "Open Claude or Codex",
            body: "Start the assistant and point it at the Job Search Terminal folder. The instructions it needs — which sites, what to collect, what it must never do — are kept in a file there.",
          },
          {
            title: "Start with a simple prompt",
            body: "Ask it in plain words: \"scan LinkedIn for jobs matching my saved criteria\". It supports LinkedIn, Wellfound, Work at a Startup, Glassdoor, Indeed, and Monster.",
          },
          {
            title: "Confirm before browsing",
            body: "Before it starts, it should tell you what it is about to search for. Read that back — if the titles or locations look wrong, fix your profile rather than letting it run.",
          },
          {
            title: "Let it browse the results",
            body: "The agent opens the requested board in Chrome, searches each target title, applies visible filters, opens job details, and reads visible posting content.",
          },
          {
            title: "Review the import",
            body: "When the scan completes, the Jobs page shows an import notification and the imported jobs appear with a source badge.",
          },
        ],
      },
      {
        id: "scrolling",
        title: "How board scrolling works",
        intro:
          "Job-board results usually load as visible cards or rows. The scanner works through visible results, opens details, then continues scrolling or paging through more results.",
        bullets: [
          "The agent scans visible job cards first.",
          "For each card, the agent opens the detail pane and extracts company, title, location, platform URL, employer/ATS URL when visible, and full description.",
          "After visible cards are processed, Claude scrolls the results list to reveal more jobs.",
          "When a next page is available, Claude moves to the next page and pauses before continuing.",
          "The project instructions cap the scan to avoid aggressive browsing and stop immediately on CAPTCHA, bot detection, or login prompts.",
        ],
        callout: {
          title: "Important",
          body:
            "Job boards may restrict automated browsing or scraping. Users are responsible for complying with each board's terms.",
        },
      },
      {
        id: "duplicates",
        title: "Duplicates and imported jobs",
        bullets: [
          "Imported jobs arrive marked Found and Needs review, the same as anything a scan turned up. Nothing is scored until you ask for it.",
          "If the app could not read a job properly — the description is very short or missing, or it has not found the employer's own posting yet — it is listed in a yellow box at the top of Jobs. Press Review jobs to see the list. Open a job to add the missing detail, press Keep if it is fine as it is, or press Archive to move it out of the way.",
          "LinkedIn, Wellfound, Work at a Startup, Glassdoor, Indeed, and Monster badges identify imported jobs in the Jobs table.",
          "A Duplicate badge appears when the original posting key, URL, or company plus title and location matches an existing record.",
          "Duplicate jobs are not silently dropped; they stay visible so you can review them.",
          "Filtering by Source is the fastest way to review a fresh import.",
        ],
      },
      {
        id: "troubleshooting",
        title: "Browser-board scanner troubleshooting",
        bullets: [
          "If the scan does not start, check that target roles and preferences are saved.",
          "If no notification appears, open Jobs and refresh. The import may already be present.",
          "If a board shows CAPTCHA or bot detection, stop and wait before trying again.",
          "If every job is marked duplicate, you probably scanned the same roles recently.",
          "If imported roles are noisy, tighten title filters and reduce the target-role list.",
        ],
      },
    ],
    externalLinks: [
      { label: "LinkedIn search for jobs", href: "https://www.linkedin.com/help/linkedin/answer/a511260/search-for-jobs-on-linkedin?lang=en-US" },
      { label: "LinkedIn filter and sort job results", href: "https://www.linkedin.com/help/linkedin/answer/a507441/filter-and-sort-job-search-results?lang=en-us" },
      { label: "LinkedIn job alerts", href: "https://www.linkedin.com/help/linkedin/answer/a511279" },
      { label: "LinkedIn prohibited software and extensions", href: "https://www.linkedin.com/help/linkedin/answer/a1341387" },
    ],
    related: ["job-search", "evaluate-tailor", "privacy-data"],
  },
  {
    slug: "evaluate-tailor",
    title: "Evaluate jobs, tailor resumes, and draft answers",
    shortTitle: "Evaluate and tailor",
    description: "Find out how well a job actually fits you, then get a resume and application answers written for that one posting.",
    category: "Apply",
    readTime: "13 min",
    icon: "bot",
    image: {
      src: "/images/job-search-terminal/job-search-terminal-resume-tailoring.png",
      alt: "Tailored resume generation screen with keyword coverage and document actions",
    },
    highlights: [
      "Scoring tells you how well you fit, what is missing, what looks off about the posting, and whether to bother.",
      "The score is an opinion, not a verdict. You can overrule it, and sometimes you should.",
      "A tailored resume rearranges and rewords what is already in your uploaded resume. It should never add anything new.",
      "Everything the app writes is for you to copy and paste. It never sends or submits a thing.",
    ],
    sections: [
      {
        id: "evaluate",
        title: "Run evaluation",
        steps: [
          {
            title: "Open a job",
            body: "Click a role from Jobs to open the job detail page.",
          },
          {
            title: "Review the overview",
            body: "The top of the page collects what is known so far: the company and title, where the job came from, how old the posting is, pay if it was stated, what the role requires, and — once you have scored it — how well you match and anything that looked off. Pay shown from a saved posting comes from its own text.",
          },
          {
            title: "Check the description is saved",
            body: "Scroll to the bottom of Overview. If it says Job description not saved, press Fetch description — the app reads it from the job board and keeps a copy. The score is only as good as the text it reads, so a job with no description scores badly for the wrong reason. If the button reports that it could not get the description, open the posting yourself, copy the text, and paste it into Edit job details.",
          },
          {
            title: "Run AI analysis",
            body: "Open the Analysis tab and press the button to score the job. The app reads the full saved description, including pay and qualifications near the end. Longer descriptions can take more time and AI tokens. Open Full qualifications from the saved posting to compare the source text with the AI's assessment. If the app warns that it assessed too few qualifications, review the posting and run the evaluation again. Older evaluations need a new run to use the full description.",
          },
          {
            title: "Correct the AI if needed",
            body: "You can change the score and the recommendation yourself. Do it whenever you know something the app does not — you have met the hiring manager, you know the team, the posting is misleading. Your judgement outranks it.",
          },
          {
            title: "Address gaps with evidence",
            body: "When you save a gap answer, the app checks whether it includes where the experience happened, what you did, and what proof point supports it. Vague answers are saved as drafts and prompt a follow-up question.",
          },
        ],
        callout: {
          title: "Model attribution",
          body: "The evaluation panel shows which provider and model handled the request. If you expected Ollama but see a cloud provider name, Ollama was unreachable and the next provider in your priority chain took over automatically.",
        },
      },
      {
        id: "tailor",
        title: "Generate a tailored resume",
        steps: [
	          {
	            title: "Open the Resume tab",
	            body: "The app suggests a resume lane using the job evaluation. You can save a different lane if it fits better. If the posting changed after evaluation, run Evaluate again before generating.",
	          },
          {
            title: "Choose section handling",
            body: "For each approved section, choose whether to keep it unchanged, let AI update it, or hide it from this generated resume. When AI updates your summary, it keeps your professional identity and supported claims, then leads with the experience that best fits this job. It can change the wording and emphasis, so check the draft before you use it. The heading prints as you named it in your approved resume.",
          },
          {
            title: "Use confirmed context only",
            body: "Tailoring reads the evaluation's full qualification list, including items near the end of a long posting. It uses approved resume content plus gap answers and the extra experience you added under Account → Profile → Resumes → Experience not on your resume, as long as it has enough concrete detail. A qualification marked Unknown is not treated as experience you have. Draft gap answers marked Needs detail are not used until completed.",
          },
          {
            title: "Watch it work",
            body: "After you press Generate, the window lists four steps and ticks them off: Reading the posting, Writing the tailored sections, Checking claims and keywords, and Saving the draft. It names the AI service doing each step and shows how long it has been running. While writing, it also says which part it is on — each job, your key achievements, and the summary are written one at a time, and the summary comes last so it matches the bullets above it. If this job's posting was already read, the first step says Used this job's saved posting analysis and takes no time. Press Stop to give up; stopping saves nothing, and your previous draft stays as it was. If this job already has a draft, the window warns you first: generating again replaces that draft, including your edits — to change one section, use ↻ Regenerate on it in the editor instead. It also tells you how long the last draft for this job took.",
          },
          {
            title: "Review job keyword alignment",
            body: "Alignment is the app's weighted text check, not a score from the employer's ATS. Must-have language counts more than preferred wording. Years of experience and work arrangements like Remote or Hybrid are left out, because they are not words a resume should repeat. Add only evidence-supported phrases; for a missing requirement, select the roles where you used it, add context, and review the proposed bullet before accepting it.",
          },
          {
            title: "Edit the draft",
            body: "Open the resume editor to refine summary, bullets, skills, and emphasis before exporting. Under the title, a line such as Generated in 58s with OpenAI tells you how long the draft took and which service wrote it. The app checks metrics and substantive claims against the approved resume lane plus confirmed gap answers and supplements.",
          },
          {
            title: "Read the ATS & recruiter checks",
            body: "Above the keyword panel, ATS & recruiter checks lists what an applicant tracking system or a recruiter is likely to trip over: whether the role you are applying for is named near the top, whether the job's must-have words appear in your bullets and not only in your skills list, whether a word is repeated so often it looks stuffed, whether your email and phone number are there, whether your section names are ones those systems recognise, whether your dates use one format, and whether any line uses hype, rates yourself, says I, runs too long, or starts the same way as another. It updates as you type. It only asks for words your evidence backs up — it will never tell you to add a skill you have not shown.",
          },
          {
            title: "Improve or regenerate one section",
            body: "The summary, key achievements, skills, custom sections, and each job have two buttons. ✨ Improve polishes the text that is in the box now, including your own edits, and keeps what it says. ↻ Regenerate writes the section again from your approved resume, as if you had generated it fresh — it works even if you emptied the box, and can write a summary your approved resume left blank. Awards and recognition has ✨ Improve only: it tidies the wording, does not read the job posting, and does not take an instruction. Press Add instruction first to tell it what to change — for example shorter, or lead with the accessibility work. An instruction can state a fact, such as add 8+ years of healthcare experience — the AI may use it, and offers to save it to your Evidence bank so you do not have to say it again. Nothing changes until you press Accept, and the suggestion tells you if it kept any of your earlier wording because the new wording claimed something your evidence does not show. Open Show what each line was written from to compare each new line with the one it came from. Changed your mind after accepting? Undo accept puts back what was there.",
          },
          {
            title: "Export PDF",
            body: "Download the final PDF after review. If edits contain unsupported quantified claims, the app shows every flagged claim and where it appears. Return to the draft to fix them, or explicitly export anyway after confirming the wording is accurate. Use the employer's requested format if the application instructions specify something else.",
          },
        ],
      },
      {
        id: "answers",
        title: "Draft application answers",
        intro:
          "The Apply tab helps answer common application questions in your voice and using the job context. It is designed for manual copy-paste.",
        bullets: [
          "Paste the actual question from the application form.",
          "Review every generated answer before using it.",
          "A salary question uses the range from the posting if it has one, and always your saved target from your profile. If the posting has no range, the app looks up the market range for the role while it makes your resume, without making you wait for it. Draft answers straight after a resume and the research may not have finished yet, so the salary answer rests on your saved target alone. Draft the answers again a minute later to include the research.",
          "Keep answers truthful and consistent with your resume.",
          "Do not let the app or an assistant submit the application for you.",
          "Wrote your own answer on the employer's form instead? Save it in Notes on the same tab: choose My answer, add the question, and paste what you wrote. Next time a similar question comes up, it is there to reuse.",
        ],
      },
      {
        id: "research-outreach",
        title: "Research and outreach",
        bullets: [
          "Use Research to generate company intelligence and positioning ideas.",
          "Use Outreach to draft a recruiter or hiring-manager message.",
          "Every outreach draft starts with what the organization or team needs and explains how you can help. Your background is supporting evidence, not the subject of the message.",
          "After you select Draft message, the button says Generating message… and a progress panel names the person and channel. Draft saved appears only after the AI finishes. Generation can take a few minutes.",
          "Draft message, Find email, and Find relevant people all show a progress panel while they work. It has a moving bar and a clock showing how long it has been running. The bar does not show how much is left, because Clay and the AI do not report that. If the clock is still counting, the app is still working.",
          "The active AI provider receives the role-specific job description, relevant evaluation and preparation evidence, contact details, and your saved writing style. It does not receive unrelated jobs or contacts.",
          "If a result centers your biography instead of the organization, the app asks for one rewrite. If the rewrite still misses the rule, nothing is saved and the app tells you to try again.",
          "Before Find relevant people becomes available, the People card checks your Clay API connection, hiring company, company website or LinkedIn company page, and Role focus. Anything missing is labelled Required.",
          "The card shows who Clay will look for: two likely hiring leaders, two leaders close to the team, and one recruiter. It also shows the title phrases used for each search.",
          "Job Search Terminal uses the job description on your machine to prepare those title phrases. Clay receives the company identifier and displayed titles, not the job description, resume, notes, or application answers.",
          "The three searches can return no more than five people in total and may use allowance for five Clay search results. You choose when to run them; the app never searches on its own.",
          "The Clay API connection in Job Search Terminal is separate from a Clay MCP connection in ChatGPT.",
          "Copy messages manually only after review.",
          "Keep outreach concise, specific, and relevant to the role.",
        ],
      },
    ],
    related: ["resume-lanes", "applications", "insights"],
  },
  {
    slug: "applications",
    title: "Track applications and follow-ups",
    shortTitle: "Applications",
    description: "Keep track of where every application stands, so nothing you sent quietly disappears.",
    category: "Track",
    readTime: "11 min",
    icon: "applications",
    image: {
      src: "/images/job-search-terminal/job-search-terminal-applications-kanban.png",
      alt: "Applications board showing jobs grouped by status",
    },
    highlights: [
      "A status is what turns a pile of jobs into something you can actually work through.",
      "Follow-up dates drive the action queue. When one comes due, mark it done or move it to a later day.",
      "Each job has a Notes log on its Apply tab for what happened and the answers you gave.",
      "Archive is reversible; delete is final.",
    ],
    sections: [
      {
        id: "statuses",
        title: "Use statuses consistently",
        bullets: [
          "Found means the job exists but has not been reviewed.",
          "Reviewed means you looked at it and kept it active.",
          "Applied means you submitted the application yourself.",
          "Follow-up means a future reminder is needed.",
          "Interviewing means the company is actively engaged.",
          "Rejected, skipped, archived, and withdrawn keep the active list clean.",
        ],
      },
      {
        id: "applications-page",
        title: "Use the Applications page",
        bullets: [
          "The table view is for working: sorting, filtering, and checking when you applied to what.",
          "The board view lays out the same jobs in columns by status. It is for stepping back — you can see at a glance whether you are applying plenty but hearing nothing, or the reverse.",
          "Anything whose follow-up date has passed is marked overdue, so a chase you meant to do does not quietly disappear. The yellow box at the top lists each one with Done and Snooze 1 week buttons, and the same buttons appear on its card and table row.",
          "If you keep building the same filter, save it and pick it from the list next time.",
        ],
      },
      {
        id: "follow-ups",
        title: "Set a follow-up and act on it",
        intro:
          "A follow-up is a day you plan to check back — usually a week or two after applying, or after a recruiter goes quiet. The app reminds you; it never sends anything for you.",
        steps: [
          {
            title: "Set the day",
            body: "Open the job, go to its Apply tab, and pick a Follow-up date. In Follow-up plan, write what you mean to do, such as email the recruiter about timing. Press Save follow-up. The job keeps its status — setting a follow-up does not change Recruiter responded or anything else.",
          },
          {
            title: "Follow up yourself",
            body: "On the day, the job shows Due today, and after it Overdue. Send your email or message the way you normally would.",
          },
          {
            title: "Mark it done",
            body: "Back on the Apply tab, write what happened in What happened? if you like, and pick a Next follow-up date if you will need to check again. Press Mark done. The reminder clears, and an entry goes into Notes with the date it was due, your plan, and what happened. A job at Follow-up needed moves back to Applied; any other status stays as it is.",
          },
          {
            title: "Or move it to later",
            body: "Not ready yet? Press In 3 days, In 1 week, or In 2 weeks. Only the date changes. To drop a follow-up altogether, press Remove follow-up, or empty the date and save.",
          },
        ],
        callout: {
          title: "Faster from the Applications page",
          body: "Done and Snooze 1 week also sit on every overdue job on the Applications page. Done there works like Mark done with nothing written in What happened.",
        },
      },
      {
        id: "notes",
        title: "Keep notes about a job",
        intro:
          "Each job has a Notes box on its Apply tab, just above Application assistant. Use it for anything you want to remember: a call you had, who you spoke to, or an answer you typed into the employer's application form.",
        bullets: [
          "Choose Note for something that happened, or My answer for an answer you gave on the form. My answer has a spot for the question too.",
          "Notes are listed newest first, each with the date and time you wrote it. Edit fixes a typo; Delete removes it for good.",
          "Mark done on a follow-up adds an entry here by itself, so you can see every time you chased this job.",
          "Notes stay on your computer. They are not sent to an AI service, and they do not change your resume or your answers.",
          "A job with notes is never removed by automatic cleanup. Deleting the job deletes its notes too.",
        ],
      },
      {
        id: "dashboard-queue",
        title: "Keep the Dashboard useful",
        intro:
          "The Dashboard has three lists, and each answers a different question. Fresh matches is what just came in. Apply next is what you have scored and should act on. In flight is what you are waiting to hear back about. They stay useful only if you keep statuses and follow-up dates honest — a job left at the wrong status quietly stops appearing where you need it.",
      },
      {
        id: "archive-delete",
        title: "Archive vs delete",
        bullets: [
          "Archive or skip a job to get it out of your way while keeping it. This is what you want almost every time.",
          "Anything archived can be brought back from the Archived page if the role reopens or a contact resurfaces.",
          "Delete removes the job and everything attached to it — your notes, the resumes you generated for it, and its history. It cannot be undone, so use it only for genuine mistakes and duplicates.",
        ],
      },
      {
        id: "archived-page",
        title: "Find and restore archived jobs",
        intro:
          "The Archived page holds every job you skipped, archived yourself, or cleared with Cleanup. Nothing on it is gone — it is just out of your way.",
        bullets: [
          "Open it with the Archived link at the top of the Jobs page.",
          "Restore puts a job back in Jobs. A restored job is also protected, so Cleanup will not clear it again.",
          "Delete on a single row removes that job for good, with its notes and generated resumes.",
          "Delete all archived empties the whole page at once. It cannot be undone, so only use it when you are sure none of those jobs matter any more.",
        ],
      },
    ],
    related: ["job-search", "insights", "privacy-data"],
  },
  {
    slug: "insights",
    title: "Learn from your search: Analytics, the Evidence bank, and Strategy",
    shortTitle: "Analytics and strategy",
    description: "See which jobs you actually apply to, answer the gaps employers keep raising once, and decide which kinds of role are worth your time.",
    category: "Track",
    readTime: "7 min",
    icon: "search",
    highlights: [
      "Analytics counts what you have done — jobs scored, applications sent, interviews — so you can see where your effort goes.",
      "The Evidence bank collects every gap the job scores raised. Answer a gap once and the app reuses that answer for every resume after.",
      "Strategy sorts kinds of role into Direct, Adjacent, Selective, and Avoid, so you know where to spend your energy.",
    ],
    sections: [
      {
        id: "analytics",
        title: "Read the Analytics page",
        intro:
          "Analytics is in the top menu. It is built only from what is already in your app — jobs, scores, and application statuses. It sends nothing anywhere and costs nothing to open.",
        bullets: [
          "The four numbers at the top show how many jobs you are tracking, how many you have scored, how many you applied to, and how many reached an interview.",
          "Pipeline funnel shows how many jobs sit at each stage, from found to offer.",
          "Score vs. outcome groups your applications by fit score. If you keep applying to low scores, this is where you will see it.",
          "Remote policy shows how many remote, hybrid, and on-site jobs you found, and how many of each you applied to.",
          "Archetype performance lists the kinds of role your scores found most often, with an average score for each.",
          "Top gap patterns lists the six gaps that came up most often across your scored jobs, and links to the Evidence bank to answer them.",
          "Recent evaluations links back to the jobs you scored most recently.",
        ],
        callout: {
          title: "An empty page is normal at first",
          body: "Each card needs data to show anything. Score a few jobs and move a few to Applied, and the cards fill in. Analytics only counts statuses you set, so it is only as accurate as your Applications page.",
        },
      },
      {
        id: "evidence-bank",
        title: "Answer gaps once in the Evidence bank",
        intro:
          "When the app scores a job, it lists gaps — things the posting asks for that your resume does not show. Many jobs raise the same gap. The Evidence bank is where you answer it once. Facts you save while editing a resume land here too, under Answered, headed In your own words. It is not in the top menu: open it from Top gap patterns on Analytics, or from Evidence gaps to finish on the Dashboard.",
        steps: [
          {
            title: "Start with Needs work",
            body: "The list opens on Needs work. It shows answers you started but did not finish, plus gaps that two or more jobs raised. A gap only one job raised is easier to answer on that job's page. Use Answered or Every gap to see the rest.",
          },
          {
            title: "Open a gap",
            body: "Press Answer, Add detail, or Edit on the row. The gap is restated as a plain question, with at most two things the app still needs to know.",
          },
          {
            title: "Write it, or ask for a draft",
            body: "Type what you actually did. Draft with AI suggests a starting answer built only from your resume and gaps you already answered. If your experience does not cover the gap, it says so and lists what you would need to add, instead of making something up. Use this draft puts it in the box; nothing is saved yet.",
          },
          {
            title: "Check every claim, then save",
            body: "Polish wording tidies the text without adding facts. Save to profile checks whether the answer is detailed enough. A complete answer is marked Answered. A thin one stays as Needs detail, with a follow-up question.",
          },
        ],
        bullets: [
          "Only answers marked Answered are used when the app writes a resume. Needs detail answers wait here until you finish them.",
          "Clear everywhere deletes an answer. There is only one copy, so it disappears from every job that raised that gap.",
          "Draft with AI and Save to profile use your AI service, so they send your resume text and the gap to it — unless Ollama is doing the work.",
        ],
      },
      {
        id: "strategy",
        title: "Decide where to aim with Strategy",
        intro:
          "Strategy is under Account → Strategy. It groups the kinds of role you could go for, based on your profile and skills.",
        steps: [
          {
            title: "Generate your map",
            body: "Press Generate with AI. The app reads your profile and skills and writes a list of role directions. This uses your AI service. Press Regenerate with AI later to rebuild the list after your profile changes. Regenerating replaces the current list, including your edits.",
          },
          {
            title: "Read each direction",
            body: "Each one has a fit level, a score, the reasoning, and Gaps to address.",
          },
          {
            title: "Correct anything that is wrong",
            body: "Open Edit this direction to change the fit level, score, reasoning, or gaps, then press Save. You know your career better than the AI does.",
          },
        ],
        bullets: [
          "Direct: apply to strong matches, tailor a resume, and put most of your effort here.",
          "Adjacent: apply when the posting leans on strengths that carry over, and explain the link carefully.",
          "Selective: apply only to very high scores, and look into the team first.",
          "Avoid: skip by default, unless you know the hiring manager or have a strong referral.",
          "Evaluation corrections lists every job score you changed by hand, so you can check whether your map still matches what you believe.",
        ],
      },
      {
        id: "ai-prompts",
        title: "Change how the AI writes",
        intro:
          "Account → Strategy → AI Prompts holds the instructions the app gives the AI when it tailors a resume, drafts application answers, and drafts outreach. You can rewrite them and press Save prompt.",
        bullets: [
          "An edited prompt is marked Custom and saved on your computer. Reset to default puts the original wording back.",
          "Some safety rules cannot be edited away. The app still refuses to invent experience on a resume, and outreach still focuses on how you can help the organization.",
          "If results get worse after an edit, reset the prompt before trying anything else.",
        ],
      },
    ],
    related: ["applications", "evaluate-tailor", "interview-prep"],
  },
  {
    slug: "interview-prep",
    title: "Prepare for interviews",
    shortTitle: "Interview prep",
    description: "Collect the handful of stories you will retell in every interview, and practise saying them out loud.",
    category: "Prep",
    readTime: "8 min",
    icon: "message",
    image: {
      src: "/images/job-search-terminal/job-search-terminal-interview-prep.png",
      alt: "Interview preparation screen with story bank and voice practice tools",
    },
    highlights: [
      "Most interview questions are answered from the same six or eight stories. Get those right and you are prepared for most of what comes.",
      "A story works only if it is specific and actually yours. Detail is what makes it convincing.",
      "The app can shape a rough story into a clearer one, but nothing is saved until you have read it.",
      "Tag your stories so you can find the right one under pressure rather than hunting for it.",
    ],
    sections: [
      {
        id: "star",
        title: "Build your stories",
        intro:
          "STAR is a way of structuring an answer so it lands. Interviewers are trained on it, so an answer shaped this way is easy for them to follow and score. Five parts:",
        bullets: [
          "Situation: what was happening and why it mattered.",
          "Task: what you owned or were expected to change.",
          "Action: what you personally did.",
          "Result: what changed, ideally with a measurable outcome.",
          "Reflection: what you learned and how you would apply it again.",
        ],
      },
      {
        id: "practice",
        title: "Draft, record, or add questions",
        steps: [
          {
            title: "Choose or add a question",
            body: "Open the Practice tab and pick one of the questions already there, or press to add your own — a question a company actually asked you, or one you know is coming. Your own questions are kept for next time.",
          },
          {
            title: "Type or record",
            body: "Open the practice wizard to write rough notes or record a spoken answer. You can also open the standalone story wizard without attaching it to a question.",
          },
          {
            title: "Review before saving",
            body: "The AI structures the draft into Situation, Task, Action, Result, and Reflection, then shows readiness notes before anything is saved.",
          },
          {
            title: "Edit section-by-section",
            body: "After saving, click Edit next to any section to make precise adjustments without creating duplicate stories.",
          },
        ],
      },
      {
        id: "find-stories",
        title: "Find the right story",
        bullets: [
          "Use search for title, STAR text, company, position, or tag.",
          "Filter by grouped taxonomy tags instead of separate skill/theme fields.",
          "Open the Taxonomy tab to review, add, move, archive, alias, or merge tags.",
          "Assign reusable answers to multiple applied, recruiter-responded, or interviewing positions.",
          "Switch to the Story Bank tab when you only need retrieval, review, or editing.",
          "Filter by answered questions, standalone stories, or job evaluation suggestions.",
          "Use quality filters to focus on ready stories or repair stories missing outcomes.",
          "Job-backed stories keep a link to the original role context.",
          "Raw job keywords stay available in story details, while grouped tags make large story banks easier to browse.",
        ],
      },
      {
        id: "consolidate",
        title: "Tidy up old auto-generated story suggestions",
        intro:
          "Older versions of the app added a suggested story every time it scored a job. Those suggestions are mostly the same few experiences, reworded. If your Story bank still has them, it shows a banner with a Consolidate button.",
        steps: [
          {
            title: "Open Consolidate stories",
            body: "Press Consolidate on the Story bank banner, or the to consolidate link at the top of Interview Prep.",
          },
          {
            title: "Press Analyze suggestions",
            body: "Your AI service groups the near-copies and writes one clean story for each group. This can take a minute.",
          },
          {
            title: "Review each proposed story",
            body: "Edit the title, the STAR parts, and the tags. Each proposal lists the suggestions it was built from. Untick any you do not want.",
          },
          {
            title: "Commit",
            body: "Press Commit to save the stories you kept. Nothing changes in your bank until you do. The merged suggestions are removed, and their links to jobs move to the new stories.",
          },
        ],
        callout: {
          title: "You can stop halfway",
          body: "If you leave before committing, the review is kept and waits for you next time. A new install never shows this banner — it only appears when old suggestions exist.",
        },
      },
      {
        id: "use-in-interviews",
        title: "Use stories during interviews",
        bullets: [
          "Prepare examples for leadership, conflict, ambiguity, execution, learning, and impact.",
          "Keep stories concise enough to deliver in two to three minutes.",
          "Choose the story that best matches the interviewer's question, not just the one you like most.",
          "Connect the result back to the role you are interviewing for.",
        ],
      },
    ],
    related: ["evaluate-tailor", "applications", "resume-lanes"],
  },
  {
    slug: "privacy-data",
    title: "Privacy, local data, and safety rules",
    shortTitle: "Privacy and data",
    description: "What stays on your computer, the few things that leave it and why, how to back everything up, and what the app will never do on your behalf.",
    category: "Reference",
    readTime: "10 min",
    icon: "lock",
    highlights: [
      "Your resumes, jobs, notes, and application history sit on your own computer. There is no account and no server holding them.",
      "When you ask for something AI-powered, the relevant text goes to the service you chose. If that matters to you, use Ollama and nothing leaves at all.",
      "The app never applies for a job, never sends a message, and never fills in a form for you.",
    ],
    sections: [
      {
        id: "local-first",
        title: "What stays on your computer",
        bullets: [
          "Profile data and preferences.",
          "Uploaded resume text and lane metadata.",
          "Discovered, imported, manual, archived, and tracked jobs.",
          "Generated resumes and application answers.",
          "Application statuses, follow-up dates, and activity logs.",
        ],
      },
      {
        id: "what-leaves",
        title: "What leaves your computer, and when",
        intro:
          "When you ask the app to score a job or write something, it has to send the AI service enough to work with. That usually means the job description and the parts of your resume and profile that are relevant. It sends this at the moment you press the button, and not otherwise — there is no background upload and nothing is stored on their side by the app.",
        bullets: [
          "If Ollama is doing the work, nothing leaves at all — the AI is running on your own machine.",
          "OpenAI, Anthropic, and Google Gemini receive what is needed for each request. Read the data policy of whichever one you pick; they differ, and they change.",
          "Resume writing can go to a different service from everything else. If Account → Settings → AI Provider → Resume writing uses names a paid service, your resume text, gap answers, and the job posting go to that service whenever you generate or improve a resume.",
          "If your first service runs out of credits, the app moves on to the next one in your list. A bar at the top of the page tells you when that is happening, so you are never surprised about which service received your text.",
          "If a document is genuinely sensitive, do not run a cloud AI feature on it. Use Ollama for that one, or handle it yourself.",
          "If you think anyone else has seen your key, delete it on the service\'s website and make a new one.",
          "To search job boards, a scan sends the words it is searching for: your include keywords or target roles to Himalayas, your target roles and on-site locations to Dice, and, if you set it up, your include keywords and on-site location to Adzuna. Nothing else from your profile, and nothing from your resume, is sent.",
          "When a scan finds a new Himalayas job, or you press Find posting, the app asks Greenhouse, Lever, and Ashby for that company's public list of jobs. The company's name is part of the web address it asks for. Nothing about you, your resume, or your profile is sent.",
          "Once a day the app asks GitHub whether a newer version of Job Search Terminal exists. It sends one code identifying a version that is already published on GitHub — nothing about you, your jobs, or your resumes, and nothing you have written yourself.",
          "When you type at least two letters into a location box under Preferences, the app looks the place up on OpenStreetMap so it can suggest matches. Only the letters you typed are sent.",
          "If you add a Brave Search key, three things use it. Search for companies sends fixed searches for company job boards, with nothing about you in them. Find posting sends the job title and company name. Preparing application answers can send the job title and location to look up typical pay for that role.",
          "If you connect Clay, it only receives something when you press a button on a job's Outreach tab. Find relevant people sends the company's website or LinkedIn page and the job titles to look for. Find email sends the chosen person's LinkedIn link. Clay never receives your resume, notes, the job description, or your answers.",
        ],
        callout: {
          title: "Fully private with Ollama",
          body: "Put Ollama at the top of your list in Settings → AI Provider, leave Resume writing uses on Same as provider priority, and keep Ollama running. Every AI request — job descriptions, resume content, application answers — is then handled on your own computer. For nothing to leave even when Ollama stops, switch off the other services in the list: the app only falls back to services that are switched on.",
        },
      },
      {
        id: "version-updates",
        title: "Version and update checks",
        intro:
          "The footer on every page shows which version you are running and whether the project has moved on since you last pulled.",
        bullets: [
          "The version reads as a number and a short commit code, for example 0.11.0 · b5bcb0d. A star after the code means you have edited files in your copy.",
          "Click the version number to see what changed in each release.",
          "Once a day the app asks GitHub whether newer commits exist. The answer is cached on your machine, so pages never wait on the network.",
          "When you are behind, the footer shows an Update available badge. Open it to see exactly what changed on GitHub.",
          "To update, open a terminal in your Job Search Terminal folder and run git pull, then npm install, then restart the app.",
          "To switch the check off entirely, set JST_UPDATE_CHECK=off in the environment you start the app from. The version still shows; only the GitHub call stops.",
        ],
        callout: {
          title: "Why the check exists",
          body: "Self-hosted copies do not update themselves. Without this you would only learn about a fix by checking GitHub by hand. The check sends no personal data and can be turned off.",
        },
      },
      {
        id: "safety",
        title: "What the app will never do",
        intro:
          "These are deliberate limits, not features that have not been built yet. Applying for a job is a decision, and the app does not make decisions for you.",
        bullets: [
          "It never submits an application. It writes the material; you send it.",
          "It never emails anyone, and never sends a LinkedIn message.",
          "When an AI assistant is reading job boards in your browser, it must never press Apply or contact anyone. If you see it try, stop it.",
          "It never deletes your resumes, documents, or job history on its own. Everything stays until you remove it yourself.",
        ],
      },
      {
        id: "backup",
        title: "Backups and exports",
        bullets: [
          "Open Account → Settings → Data & Backup to create one portable archive before large cleanup, migration work, or moving machines.",
          "A portable backup includes the database, resume files referenced by your resume lanes, generated documents, source configuration, and scanner import history. Other files under assets are always ignored.",
          "You can put a password on the backup file. If you choose not to, the app makes you confirm you understand — the file contains your resumes and your saved AI keys in readable form, so anyone who gets the file gets those too.",
          "Backup creation shows a progress dialog while files are packaged locally. Keep the window open until the browser download starts.",
          "Restore validates the archive in a bounded disk staging area, shows a preview, and creates an automatic rollback backup before replacing managed local data. Unrelated files under assets stay untouched.",
          "Use export when you need a readable snapshot outside the database.",
          "Keep backups private because they may contain resume, application, and credential data.",
        ],
      },
    ],
    related: ["getting-started", "ai-providers", "troubleshooting"],
  },
  {
    slug: "troubleshooting",
    title: "Troubleshooting",
    shortTitle: "Troubleshooting",
    description: "The things that most often go wrong, and what to do about each one.",
    category: "Reference",
    readTime: "12 min",
    icon: "briefcase",
    highlights: [
      "Most problems come down to four things: setup is incomplete, the AI service is not reachable, a company page has moved, or the browser is showing you an old copy of the page.",
      "When anything AI-related misbehaves, press Test connection first. It answers the question in seconds.",
      "If scans return junk, fix your job titles and title filters before anything else. That is nearly always the cause.",
    ],
    sections: [
      {
        id: "posting-check-uncertain",
        title: "A job cannot be verified, or cleanup keeps it",
        bullets: [
          "Could not verify can mean the site needs a login, blocks automated checks, times out, or only shows a general page. Open the checked posting link to inspect it yourself. A job is not marked closed just because its site could not be reached.",
          "If verification stops or loses its connection, completed results remain available. Run Verify active postings again to check the remaining jobs.",
          "A check on a long list is slow on purpose. The app waits between requests to the same job site so it is not mistaken for a bot and blocked. Leave it running, or click Stop and run it again later.",
          "Cleanup keeps jobs with deliberate activity, statuses other than Found, or less than 24 hours in the app. Jobs with a missing or invalid saved date are also kept. If a job changes after preview, it is checked again and may be skipped.",
          "If you imported jobs from a private page before this update, run Verify active postings again. The app now treats the import's automatic link lookup as part of the scan, so untouched Found jobs can appear in the cleanup preview.",
          "If archiving fails, retry. An archive batch is saved together, so a database failure does not leave half the batch archived. Open Why jobs were kept to inspect skipped results.",
          "Older actions that left no saved record may not be recognized as activity. Review the candidates before confirming; you can restore mistakes from Archived.",
        ],
      },
      {
        id: "brave-paused",
        title: "A banner says Brave Search is paused, or searches are nearly used up",
        bullets: [
          "The app makes at most 250 Brave searches a month, so your Brave key is not charged. A yellow banner appears on every page at 200. A red one appears when all 250 are used.",
          "While it is paused, Search for companies stops early and keeps what it already found. Find posting still checks the company's job boards but skips the web search. Salary research uses your AI provider's web search instead, or says it could not look it up.",
          "It starts again on the 1st of the month. Nothing is charged and nothing needs to be turned back on.",
          "Settings → Companies shows how many Brave searches are used this month. One run of Search for companies can use up to 20.",
        ],
      },
      {
        id: "follow-up-stuck",
        title: "A follow-up will not go away",
        bullets: [
          "Press Done on the Applications page, or Mark done on the job's Apply tab. Changing the status does not clear the date — only Rejected, Skipped, Archived, and Offer stop it counting as overdue.",
          "If the overdue box names a job you cannot find on the board, the board only has columns for Applied through Offer. Use the buttons in the box itself, or click the job's name to open its Apply tab.",
          "If a button says Couldn't save. Try again., press it once more. If it keeps failing, reload the page; the app may have been restarted.",
        ],
      },
      {
        id: "app-start",
        title: "The app will not start",
        bullets: [
          "If you have just downloaded an update, run npm install in a terminal in the app\'s folder before starting it. New versions sometimes need new supporting files.",
          "The app normally opens at localhost:3000. If something else on your computer is already using that address, the app picks a different one and prints it in the terminal — read the terminal text and use the address it gives you.",
          "If pages look wrong or show old information, stop the app with Ctrl + C in the terminal and start it again.",
        ],
      },
      {
        id: "ai",
        title: "AI features fail",
        bullets: [
          "Open Account → Settings → AI Provider and press Test connection. Whatever it says is the fastest clue you will get.",
          "For OpenAI, Anthropic, or Gemini: check the key is still saved, then check the service\'s own website for an unpaid bill or a spending limit you have hit. A key that worked yesterday usually stopped for one of those two reasons.",
          "For Ollama: check it is actually running, and that the model you picked is still installed. Type ollama list in a terminal to see what you have.",
          "If you set up more than one service, remember the app works down the list. If the top one is failing, the next one takes over — so features may still work while the service you expected is broken.",
          "A yellow or red bar across the top of the page means a service is out of credits. See An AI service is out of credits below.",
        ],
      },
      {
        id: "credits",
        title: "An AI service is out of credits",
        bullets: [
          "A yellow bar naming a service means it has run out of credits and the app is using the next service in your list. Things keep working, but a different service is doing the work.",
          "A red bar saying No AI provider has credits left means there is nothing else to fall back to. AI buttons show an out-of-credits message until you fix it.",
          "Add credits on the service's own website. A free Gemini allowance that ran out for the day comes back the next day without you doing anything.",
          "Then open Account → Settings → AI Provider and press Test connection for that service. When it passes, the bar disappears.",
          "To keep working while you sort out billing, switch on Ollama in the same settings. It is free and never runs out.",
        ],
      },
      {
        id: "resume-section",
        title: "A section was not tailored, or a suggestion kept my old wording",
        bullets: [
          "If the editor says Not tailored, kept as in your approved resume and names a section, the AI could not write that one part. The rest of the resume was still tailored. Press ↻ Regenerate on that section to try again.",
          "If your summary or key achievements still match your approved resume word for word, the app has already asked the AI to try that part again once. That extra try can take longer or use more paid AI credits. Check the notice above the editor, then use ↻ Regenerate or add an instruction that names the relevant experience you want to lead with.",
          "If a suggestion says it kept the earlier wording on some lines, the new wording claimed something — usually a number, a tool, or a job level — that is not in your resume, gap answers, Evidence bank, or instruction. That is the app protecting you. If the claim is true, press + Add the true fact to your Evidence bank right there, write it as a fact, press Add to Evidence bank, then try again.",
          "You can also just say it. Press Add instruction and type the fact, for example add 8+ years of healthcare experience. The AI may use what you tell it. If that fact is not saved yet, the suggestion says Used what you told it and offers to save it. If you press Accept first, the same offer stays under the section as Not saved yet. Press Add to Evidence bank so you do not have to say it again — until you do, the PDF download will flag it as unsupported. Nothing is saved unless you press the button.",
          "If a suggestion keeps some of your job's words exactly as they were, that is on purpose too: those words already matched the posting, and the rewrite would have lost them.",
          "✨ Improve keeps figures you typed yourself. ↻ Regenerate starts again from your approved resume, so a number you added only in the editor will not survive it.",
          "If the result is not what you wanted, press Add instruction, say what is wrong in a few words, and try again.",
        ],
      },
      {
        id: "resume-slow",
        title: "Making a resume takes several minutes",
        bullets: [
          "Look at the generation window. It names the service doing the work. If it says your local model, the time is being spent on your own computer, and two or three minutes is normal.",
          "For faster resumes, open Account → Settings → AI Provider and set Resume writing uses to a paid service. Scoring and everything else can stay on Ollama. This sends your resume and the posting to that service — see Choose which service writes your resumes.",
          "The app writes each job, your achievements, and your summary one at a time. On a paid service several are written at once; on your own computer they go one after another, so a resume with many jobs takes longer locally.",
          "The first resume for a job takes longest because the app reads the posting first. Generating again for the same job reuses that reading, and the first step says Used this job's saved posting analysis.",
          "If you do not want to wait, press Stop. Nothing is saved and your previous draft is untouched.",
          "If it is slow on Ollama and your computer is also busy, close other heavy programs, or choose a smaller model. A model too big for your memory can be many times slower.",
        ],
      },
      {
        id: "ollama",
        title: "Ollama connection and model issues",
        bullets: [
          "If the connection test fails: run ollama serve in a terminal and try again. The server must be running before the app can reach it.",
          "If the model picker shows no models: run ollama pull llama3.1:8b (or any model) in a terminal, then reopen the picker.",
          "If evaluation errors early in a run: the model may still be loading into memory. Wait a few seconds and retry.",
          "If generation is very slow or the server stops responding: the selected model may not fit in available RAM. Try a smaller model.",
          "If you changed the Ollama port: update the base URL in Settings to match, for example http://localhost:11435.",
          "A yellow dot next to Account means the service at the top of your list cannot be reached, so the app has fallen back to the next one. If that is Ollama, check it is still running.",
          "If a cloud provider is handling requests when you expected Ollama: Ollama is in the chain but the server is not reachable. The app automatically fell over to the next provider.",
        ],
      },
      {
        id: "resume-pdf",
        title: "Resume upload or PDF export fails",
        bullets: [
          "Upload a text-based PDF, not a scanned image.",
          "Try a simpler ATS-friendly resume if extraction is poor.",
          "Make sure Chrome or a compatible Chromium browser is installed for PDF generation.",
          "If an employer requires DOCX instead of PDF, export or convert outside the app according to the employer instructions.",
        ],
      },
      {
        id: "scan-quality",
        title: "Scans return the wrong jobs",
        bullets: [
          "Review target roles in Account → Profile.",
          "Tighten positive and negative title filters.",
          "Review your work arrangement and locations.",
          "Disable noisy sources.",
          "Evaluate a few examples before changing too many settings at once.",
        ],
      },
      {
        id: "scan-stuck",
        title: "A scan seems stuck, or the background check never moves",
        bullets: [
          "A normal scan takes a few minutes. The time in the corner of the This week box shows how long the current one has been running.",
          "If one company page never answers, the app now gives up on it after a few minutes and moves on. The page shows up in the scan results as timed out, and the next scan tries it again.",
          "You can also end a scan or the background check yourself. Press Stop scan in the scan window, or Stop scan or Stop background check in the This week box on the Dashboard. Jobs found so far are kept.",
          "Background check waiting · starts when the scan finishes means the check is holding off on purpose, so the two do not ask the same job board for pages at the same time. It starts by itself once the scan is done. Until then it shows no time estimate, because nothing is being checked yet.",
          "On versions before 0.25.0, a scan could get stuck for hours on its last few pages and hold the background check back the whole time. If you see that, stop the app with Ctrl + C in the terminal and start it again. Jobs that scan already saved stay saved, the background check picks up where it left off, and the next automatic scan runs as usual.",
        ],
      },
      {
        id: "adzuna-redirects",
        title: "An Adzuna job opens a different job, or a robot check",
        bullets: [
          "Some Adzuna jobs are paid ads. Their link passes through other job sites, and those sites can send you to a different job, a page asking you to prove you are not a robot, or an ad for a course. The job you saw in the app is still real — the link was the problem.",
          "Since version 0.21.0, Adzuna jobs link to their own page on Adzuna, which shows the right job. That includes jobs you found before you updated. A few of those were saved twice, once under each kind of link, so you may see the same job listed two times. Archive the one you do not need.",
          "To reach the company, open the job and press Find posting in the Find the employer's posting box, or find the job on the company's careers page and paste its link into Posting URL.",
          "If you skipped jobs because of this, you can change their status back to Found in the Status menu on the job page.",
        ],
      },
      {
        id: "adzuna-empty",
        title: "Adzuna never finds anything",
        bullets: [
          "Open Account → Settings → Scanning → Title filters and read your include keywords. Adzuna is searched with these, and it expects every word you give it to appear in the job title. Short and general works — product design, ux, accessibility. A whole job title like Head of Product Design & Strategy matches nothing anywhere.",
          "Only the first four include keywords are searched, to stay inside the free key's monthly allowance. Put the ones that matter most at the top of the list.",
          "Watch the progress window during a scan. It names each keyword as it searches and says how many jobs came back, so you can see which keyword is the dead one.",
          "If the counts look healthy but nothing reaches Jobs, look for outside your locations in the scan summary. Those jobs were found and then ruled out by your on-site locations and Remote regions.",
          "If you have no include keywords at all, Adzuna falls back to your target roles from Account → Profile. Those are usually full job titles, which is exactly what Adzuna cannot match — add a few short keywords instead.",
        ],
      },
      {
        id: "automatic-scans-not-running",
        title: "Automatic scans are not running",
        bullets: [
          "Open Account → Settings → Scanning and look at the Automatic scans card. If it says Automatic scans are off, tick Scan automatically and press Save schedule.",
          "Scans only happen while the app is running. Nothing scans while your computer is asleep or the app is closed. Start the app and the overdue scan runs shortly after.",
          "Saving the card does not start a scan straight away. The next scan is counted from the last one, so it can be a few hours off. To scan now, press Scan for new jobs on the Dashboard.",
          "You cannot pick a gap shorter than 6 hours. More often would use up Adzuna's free monthly searches and make the job boards slow the app down.",
        ],
      },
      {
        id: "himalayas-scan-notes",
        title: "Himalayas reports a problem in the scan results",
        bullets: [
          "Himalayas was not searched means there was nothing to search for. Add a few include keywords under Account → Settings → Scanning → Title filters, or a target role under Account → Profile.",
          "Not searched back 6h this run names keywords the scan did not finish. The number of hours matches How often under Automatic scans, so it may say 8h, 12h, or 24h instead. Each scan makes at most fifty searches so that Himalayas does not block it, and a long list of broad keywords can use them up. The next scan starts again from the newest jobs. If the same keywords show up every time, remove the ones that rarely find anything useful, or move the important ones to the top of the list.",
          "Himalayas asked the scan to slow down means Himalayas refused more searches for a while. The jobs found before that point are kept. Wait for the next scan; scanning again straight away tends to get refused too.",
          "A note that a search reached its page cap means one keyword matches so many new jobs that the scan could not read back to the previous scan. Make that keyword more specific, for example product designer instead of design. Scanning once a day makes this more likely, because each search has a whole day of new jobs to read through. Scanning more often makes it less likely.",
        ],
      },
      {
        id: "dice-scan-error",
        title: "Dice reports a problem in the scan results",
        bullets: [
          "A Dice row that starts with Dice search failed passes on the reason Dice gave, in Dice's own words.",
          "If the reason mentions a login, an access token, or a password, the trouble is inside Dice's own service. You did not cause it, and nothing in your settings will fix it. Dice needs no account from you. Wait and let the next scans try again.",
          "When Dice fails the same way twice in a row, the scan stops asking it and shows the problem once, not once for every job title. Jobs from company job pages, Himalayas, and Adzuna still come in as usual.",
        ],
      },
      {
        id: "rate-limited",
        title: "The scan says Greenhouse asked us to slow down",
        bullets: [
          "You did nothing wrong, and the companies are fine. The job-board service, Greenhouse, Ashby, or Lever, limited how fast the app could read company pages during this scan.",
          "Do not disable anything. The app checks the remaining pages slowly in the background and adds new jobs as it finds them. Watch the line at the top of Jobs, and press Show N new jobs when it offers.",
          "The check needs the app to stay running. If you closed it, start it again and the check carries on.",
          "Scanning again right away does not help. The next scan leaves the waiting companies to the background check.",
          "Older scans from before version 0.23.0 listed these companies one by one as Other error with HTTP 429 and offered to disable them. Those rows were never real problems. If you disabled companies because of them, open Account → Settings → Cleanup, press Re-check, and re-enable the ones that work.",
        ],
      },
      {
        id: "cleanup-many-disabled",
        title: "Settings → Cleanup lists hundreds of companies",
        bullets: [
          "A company lands in Cleanup when you press Disable source after a scan, or when its address cannot be scanned. If your internet dropped during a scan, every company failed at once and many may have been switched off together.",
          "Click Temporary failure at the top of Cleanup, then press Re-check. Companies that answer now show Works again. Press Re-enable N that work to put them back.",
          "Board not found means the company's job page is gone, usually because it moved to a different job site. Removing it is safe. If you still want the company, add its new careers page under Settings → Companies → Add a company.",
          "Keep the page open while Re-check runs. If you leave, the check stops and the companies you had not reached keep their old reason.",
        ],
      },
      {
        id: "himalayas-links",
        title: "A Himalayas job links to Himalayas, not the company",
        bullets: [
          "This is expected. Himalayas does not share the company's own link, so the app finds it when it can and leaves the job pointing at Himalayas when it cannot.",
          "Open the job and press Find posting in the Find the employer's posting box. If no result appears, the company is not on Greenhouse, Lever, or Ashby, or it lists the job under a different title. Press Open web search, find the job on the company's careers page, and paste the link into Posting URL.",
          "If the app says That is the job board's own page, you pasted a Himalayas link. Use the link from the company's own site instead. Adzuna jobs work the same way.",
          "Jobs found before version 0.18.0 were never looked up. Find posting works on them too.",
        ],
      },
      {
        id: "remote-regions",
        title: "Remote jobs across a whole region are not showing up",
        bullets: [
          "Open Account → Profile → Preferences and look at Remote regions. If it lists only single countries, jobs posted elsewhere in the region are being ruled out.",
          "Type the region name — Europe, EU, EMEA, APAC, Latin America, Nordics, and a dozen more are recognised — and pick it from the Regions heading at the top of the suggestions. Do not pick from the Places heading: those are ordinary map lookups, and typing EU there offers a small town in France.",
          "Check you picked the region you meant. European Union stops at the 27 member states; Europe also covers the UK, Switzerland, and Norway.",
          "If you want remote jobs from anywhere, empty the box entirely. An empty Remote regions accepts everything.",
          "Changing this affects the next scan. Jobs already ruled out by the old setting are not brought back.",
        ],
      },
      {
        id: "linkedin",
        title: "Browser-board scanner issues",
        bullets: [
          "If the assistant reports it has nothing to search for, your profile is missing job titles or locations. Fill those in first.",
          "If CAPTCHA or bot detection appears, stop scanning and reduce scope later.",
          "If no import notification appears, open Jobs and check whether imported jobs are already present.",
          "If all jobs are duplicates, the scan likely overlaps a previous scan.",
        ],
      },
      {
        id: "people-search",
        title: "Find relevant people is unavailable",
        bullets: [
          "Open the job's Outreach tab and read the Before Clay searches checklist. Every item marked Required must be completed before the button turns on.",
          "If Clay is not connected, follow the link to Account → Settings → Integrations, save your Clay API key, and test the connection. A Clay MCP connection in ChatGPT does not connect Job Search Terminal.",
          "If the company is missing, open Overview → Edit job details and add the hiring company's name.",
          "For Company website or LinkedIn page, use the employer's own website, domain, or LinkedIn company page. Do not paste a LinkedIn job, Indeed, Glassdoor, or other job-board link.",
          "Add at least one Role focus. Use functions such as user experience or product design, separated by commas. The app fills this from the job title when it can.",
          "Review Who Clay will look for before searching. The three groups should make sense for the position, and the result counts should add up to five.",
          "If Clay rejects the search after the checklist is ready, check the red message above the People card. It tells you whether the key, allowance, rate limit, or Clay service needs attention.",
          "\"Could not connect to Clay\" means the app never reached Clay. Check your internet connection and try again.",
          "\"Clay had a problem on its side\" is Clay's own fault, not yours. Wait a few minutes and try again.",
          "\"Clay turned down the request\" usually means the company website or LinkedIn page is wrong. Make sure it belongs to the employer, not a job board.",
          "When Find email fails, the message says whether Clay turned the lookup down, the routine failed, or it is still running. If Clay turned it down, check the routine id in Account → Settings → Integrations and the routine itself in Clay.",
          "If the lookup is still running, look for the email in the routine's run history in Clay. Pressing Find email again starts a second lookup, and Clay charges for it again.",
          "When Clay explains a failure, its own words appear under the red message, after \"Clay's reply\". Read them first. They are often more exact than the app's summary.",
          "\"Out of credits or search allowance\" means your Clay account cannot pay for the search or email lookup. Add credits in Clay, or wait for your allowance to reset.",
        ],
      },
      {
        id: "job-description",
        title: "Fetch description does not save a description",
        bullets: [
          "The button tells you what happened. Read the red line that appears under it — the wording points at which of the three problems below you have.",
          "\"This posting is not on a job board the app can read\" — the app can read descriptions from Greenhouse, Ashby, and Lever, and no others. For anything else, open the posting yourself, copy the description, and paste it into Overview → Edit job details.",
          "\"The job board answered, but had no description for this posting\" — this nearly always means the posting has been taken down. Open the link and check. If the job is gone, archive it.",
          "\"Could not reach the job board just now\" — a temporary network problem. Wait a moment and press the button again.",
          "Older versions of the app showed Saved ✓ no matter what happened, so a fetch that got nothing looked exactly like one that worked. If a job has been sitting with no description for a while, press Fetch description again — it may well work now.",
          "If a saved description reads as a jumble of angle brackets and code instead of sentences, it was saved by one of those older versions. Open Overview → Edit job details, empty the description box, save, then press Fetch description for a clean copy. Re-run the evaluation afterwards, because the old score was read from the jumble.",
        ],
      },
      {
        id: "edit-job-url",
        title: "Edit job details says another job already uses this URL",
        bullets: [
          "Each job link can belong to only one job. The message means you already have this posting saved as a separate job, often because two scans found it on different boards.",
          "The app treats a link with and without a slash at the end as the same posting. Adding or removing that slash will not get around the message, and it should not — you would end up with two copies of one job.",
          "Press Open the other job in the message to see the copy you already have. Keep whichever has the better description or the further-along status, and archive the other one.",
          "Your other changes in the form were not saved. Put the old link back, or leave the link box as it was, and save again to keep them.",
        ],
      },
      {
        id: "review-box",
        title: "A job stays in the review box on the Jobs page",
        bullets: [
          "The yellow box lists jobs the app could not read properly. Each row says why: Short or missing description, or Posting not found yet.",
          "For a short description, open the job, press Edit job details, and paste the full description from the job posting. Once a full description is saved, the job leaves the box by itself. (Fetch description only appears when no description is saved at all.)",
          "For Posting not found yet, open the job and use Find posting, or paste the employer's link and press Save URL. Adding a description alone does not clear this one.",
          "If the job is fine as it is, press Keep. Keep also protects the job from Cleanup, the same as anything else you do to a job. If you do not want it, press Archive. You can bring an archived job back from the Archived page.",
        ],
      },
      {
        id: "insights-empty",
        title: "Analytics, Strategy, or the Evidence bank shows nothing",
        bullets: [
          "Analytics only counts jobs you have scored and statuses you have set. Score a few jobs, and move the ones you applied to into Applied on the Applications page.",
          "The Evidence bank fills from job scores. If it says No gaps identified yet, score a job first. If Needs work is empty but you have gaps, open Every gap — gaps only one job raised are hidden from Needs work.",
          "Strategy stays empty until you press Generate with AI. It needs a working AI service and a profile with your skills filled in.",
          "If Generate with AI fails, open Account → Settings → AI Provider and test your service, then try again.",
        ],
      },
      {
        id: "outreach-draft",
        title: "An outreach draft is taking too long or was not saved",
        bullets: [
          "While the AI is working, Draft message changes to Generating message… and a progress panel with a running clock stays visible. Do not click it again.",
          "A local model can take a few minutes. Draft saved appears only after the model finishes and the draft is stored.",
          "If the progress changes to an error, open Account → Settings → AI Provider and test the active provider, then try again.",
          "If the app says the model could not write an organization-first message, no draft was saved. Try again or adjust the outreach prompt while keeping the message focused on how you can help that organization.",
          "Generated outreach is always a draft. Review and edit it before copying it to LinkedIn or email.",
        ],
      },
    ],
    related: ["getting-started", "ai-providers", "job-search"],
  },
];

export const helpPagesBySlug = new Map(helpPages.map((page) => [page.slug, page]));

export const helpCategories = Array.from(new Set(helpPages.map((page) => page.category)));

export function getRelatedPages(page: HelpPage) {
  return page.related.map((slug) => helpPagesBySlug.get(slug)).filter((item): item is HelpPage => Boolean(item));
}
