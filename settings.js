// Everything you may want to change is here. Edit, save, upload.
const SETTINGS = {
  email: 'Pratyush@xbotsailab.com',
  emailAlso: 'Pradyun@xbotsailab.com', // shown as the second contact. Leave '' for none
  legalEmail: 'aiuniverse@xbotsailab.com', // privacy, legal and download-access requests
  siteUrl: 'https://www.superintelligentreports.com', // the site's address (also turns on the LinkedIn share button)
  formUrl: '',      // optional: a form service address, so requests and feedback arrive without the visitor's mail app
  specialPrice: 'From $950',
  hotDays: 60,      // reports newer than this appear under Hot reports
  freePages: 4,     // preview pages available to everyone
  gate: 'open',     // Public catalog and report previews. A free account is required to continue to checkout.
  supabaseUrl: 'https://ggqknxxelbalhhmwsibs.supabase.co', // SuperIntelligence Reports project
  supabaseKey: 'sb_publishable_OSDK7Qumi61xuh4gA6DbIg_E2DTzofV', // public browser key only
  termsVersion: '2027-01-01-r2', // version recorded when a member accepts the current terms
  themes: { innovation: 'Innovation', industrial: 'Industrial', medical: 'Medical', energy: 'Energy', patents: 'Patents', datacenter: 'Data center' },
  reports: [
    { id: 'fiber-2026',              // also the folder of its free pages: img/fiber-2026/1.webp to 4.webp
      title: 'Fiber optics R&D intelligence report, 2026 to 2031',
      about: 'Who is winning in fiber, what they are patenting, what fiber costs and where new capacity is being built.',
      date: '2026-12-31', pages: 52, price: '$490',
      payLink: 'https://sireports.gumroad.com/l/fiber-2026',
      themes: ['innovation', 'patents', 'datacenter', 'industrial'],
      includes: ['20 patents published in 2026, each summarized', 'Profiles of Corning, Prysmian, Sumitomo Electric and Lightera (formerly OFS)', 'Top ten makers by global market share', 'Eleven key suppliers with public contacts', 'Ten startups and ten university groups to watch', 'Price scenarios to 2031', 'Sources listed page by page'],
      chapters: [['Introduction', 1, 6], ['Innovation', 7, 15], ['Patents', 16, 22], ['Market', 23, 34], ['Key applications', 35, 42], ['Cost', 43, 46], ['Capacity volumes', 47, 49], ['Next steps and sources', 50, 52]],
      topics: [['Industry news 2026', 5], ['Leader messages: Corning, Prysmian, NVIDIA, YOFC', 6], ['Universities and research labs', 7], ['Ten university research groups: Southampton, Jinan, CREOL, UCL, Aston, Eindhoven', 8], ['Hollow-core fiber', 9], ['Hollow-core loss and cost', 10], ['Transmission capacity records', 11], ['Multicore fiber', 12], ['Co-packaged optics and connectors', 13], ['Startups and funding', 14], ['Ten startups to watch: Relativity Networks, Linfiber, Optics11, Lightsonic, Ayar Labs, iPronics', 15], ['Patent overview', 16], ['High-density cable patents', 17], ['Hollow-core patents', 18], ['Splicing and testing patents', 19], ['Multicore patents', 20], ['Jacket, armor and sensing patents', 21], ['Data center fiber demand', 23], ['Cloud investment: Amazon, Microsoft, Google, Meta', 24], ['Top 20 fiber buyers', 25], ['Countries: United States, China, India, Japan, Europe', 26], ['Company comparison and competitors', 27], ['Global market share, top ten makers: Corning, YOFC, ZTT, Hengtong, FiberHome, Fujikura, STL', 28], ['Market share gains and outlook to 2029', 29], ['Suppliers: preform, coating, yarn, jacket compound, machinery', 30], ['Corning', 31], ['Prysmian', 32], ['Sumitomo Electric', 33], ['Lightera, OFS, Furukawa', 34], ['Applications roadmap', 35], ['Data center cabling', 36], ['GPU and AI cluster links', 38], ['Fiber sensing', 39], ['Specialty fiber market', 40], ['Radiation-resistant and high-temperature fiber', 41], ['Fiber price history', 43], ['Prices by fiber grade', 44], ['LSZH cable prices', 45], ['Price scenarios to 2031', 46], ['Supply shortage', 47], ['Market size forecasts', 48], ['New factories and capacity investment', 49], ['Risks and next steps', 50]]
    },
    { id: "ai-business-2027",
      title: "How to become a millionaire in 2027 with AI: the one-person business report",
      about: "How to start and grow a one-person business from home with AI tools, with the real odds, costs by country and ten beginner examples. No income is promised.",
      date: "2026-12-31", pages: 64, price: "$25",
      payLink: 'https://sireports.gumroad.com/l/Ai-business-2027',
      themes: ["innovation"],
      includes: ["Ten step-by-step examples for people who never worked or earned before", "30 AI tools with prices, and step-by-step guides for ten of them", "Eight markets sized from 2025 to 2031", "How to build your first AI agent", "First ten customers, a 90-day marketing plan and four growth stages", "Living costs in 18 countries, and registration costs where we could check them", "Ten startups, ten key suppliers and ten university studies"],
      chapters: [["Introduction", 1, 3], ["Why now", 4, 7], ["Beginner workshop", 8, 18], ["Money plan", 19, 22], ["Market size", 23, 26], ["AI tools", 27, 40], ["AI agents", 41, 44], ["Marketing and scale", 45, 49], ["Cost by country", 50, 53], ["People and research", 54, 59], ["Action plan and sources", 60, 64]],
      topics: [["Real odds: one-person businesses with $1M in sales", 5], ["Growth of million dollar one-person businesses", 6], ["Why 2027 is a good time to start", 7], ["Beginner guide for students with no work experience", 8], ["Starter job example: café menu and posts", 9], ["Starter job example: Google profile set-up", 10], ["Starter job example: short video clips", 11], ["Starter job example: CV and interview kit", 12], ["Starter job example: exam revision lessons", 13], ["Starter job example: one-page website", 14], ["Starter job example: lesson reminders", 15], ["Starter job example: product listings", 16], ["Starter job example: menus and signs in two languages", 17], ["Starter job example: two-page market check", 18], ["How many customers $1M a year takes", 19], ["Six home business models", 20], ["First-year income scenarios", 21], ["Four-year plan to $1M saved", 22], ["Market size 2025 to 2031: generative AI, low-code, freelance, creator, automation, e-learning", 23], ["AI agents market", 25], ["First offers to test in each market", 26], ["AI tools and prices: Claude, ChatGPT, Gemini, Perplexity, NotebookLM, Grok, Lovable, Replit, Bolt", 27], ["AI tools and prices: Canva, Midjourney, Runway, HeyGen, ElevenLabs, Descript, CapCut, Opus Clip, Suno, Gamma", 28], ["AI tools and prices: n8n, Zapier, Make, Notion, Shopify, Stripe, beehiiv, Buffer, Tidio, Granola", 29], ["Starter kit cost", 30], ["Step by step: Claude", 31], ["Step by step: ChatGPT", 32], ["Step by step: Perplexity", 33], ["Step by step: Lovable", 34], ["Step by step: n8n", 35], ["Step by step: Canva", 36], ["Step by step: HeyGen", 37], ["Step by step: ElevenLabs", 38], ["Step by step: Opus Clip", 39], ["Step by step: Shopify", 40], ["What AI agents can and cannot do", 41], ["Build your first AI agent", 42], ["Five-agent team", 43], ["AI agent risks", 44], ["Marketing channels: LinkedIn, YouTube, TikTok, Reddit", 45], ["First ten customers", 46], ["90-day marketing plan", 47], ["Scaling in four stages", 48], ["Numbers to check each week", 49], ["Costs by country: India, USA, Germany, China, Nigeria, Kenya, South Africa, Brazil", 50], ["First-year budget in 18 countries", 51], ["Registration rules by country", 52], ["First move in each region", 53], ["Public comments: what works", 54], ["Public comments: warnings", 55], ["Ten one-person and tiny businesses: Photo AI, Base44, Photopea, BuiltWith, Carrd", 56], ["Ten key suppliers and backups", 57], ["Ten startups: Cognition, ElevenLabs, Mistral, Perplexity, Lovable, Replit, n8n", 58], ["Ten university studies: Harvard, MIT, Stanford, INSEAD, Wharton, UCLA", 59], ["First seven days", 60], ["2027 plan by quarter", 61], ["AI income scams to avoid", 62]]
    },
    {
      id: "semiconductors-2027",
      title: "Semiconductors worldwide in 2027: market, competition, R&D and opportunities",
      about: "Executive decision report on 2027 semiconductor sales forecasts, memory and AI demand, foundry competition, technology roadmaps, investment opportunities and risks. Sources and assumptions are identified in the report.",
      date: "2026-12-31", pages: 18, freePages: 3, price: "$225",
      payLink: "https://sireports.gumroad.com/l/semiconductors-2027",
      themes: ["innovation", "industrial", "datacenter"],
      includes: ["2025-2027 global market forecast by chip category and scenario sensitivity", "Demand split between data centers, AI, phones and PCs", "Memory supply, prices and contracting scenarios", "Foundry competition: TSMC, Samsung, SMIC, Intel and Rapidus", "HBM, advanced packaging and key technology milestones", "Semiconductor equipment and fab investment outlook", "Regional capacity, public funding and trade-policy risk", "Seven opportunities, five risk indicators and first 90-day decisions"],
      chapters: [["Executive summary", 2, 2], ["Market outlook and demand", 3, 6], ["Foundries, memory and technology", 7, 10], ["Equipment, regions and trade policy", 11, 13], ["Opportunities and risks", 14, 15], ["90-day decisions and sources", 16, 18]],
      topics: [["2027 market outlook: memory prices and AI spending", 2], ["Global semiconductor sales by category", 3], ["Memory-growth forecast sensitivity", 4], ["Data-center demand versus phones and PCs", 5], ["Memory supply and contract scenarios", 6], ["Foundry market shares and 2nm competition", 7], ["High-bandwidth memory and supplier shares", 8], ["Packaging, memory and 2027-2028 milestones", 9], ["Five R&D areas", 10], ["Equipment spending and fab constraints", 11], ["Regional semiconductor sales and investment", 12], ["US trade-policy scenarios", 13], ["Seven semiconductor opportunities", 14], ["Five risks and early signals", 15], ["90-day decisions by company type", 16], ["Sources and method", 17]]
    },
    {
      id: "semiconductor-power-2026-2031",
      title: "Semiconductor Power & IP Map: 2026–2031",
      about: "A 72-page executive report mapping where value, scarcity and bargaining power may move across semiconductor innovation, patents, startups, suppliers and university research through 2031. Facts, estimates and conditional forecasts are labeled separately.",
      date: "2027-01-01", pages: 72, freePages: 5, price: "$499.99",
      payLink: "https://sireports.gumroad.com/l/semiconductor-power-ip-map-2026-2031",
      themes: ["innovation", "patents", "industrial", "datacenter"],
      includes: ["10 innovation briefs with readiness, bottlenecks and strategic implications", "30 verified 2026 patent records with identifiers and source links", "10 semiconductor startup profiles and partnership or acquisition fit", "10 strategic supplier profiles and concentration risks", "10 university research profiles and commercialization paths", "Six visual comparisons, a supplier bottleneck map and an executive action matrix", "Risk indicators, evidence labels and linked source methodology"],
      chapters: [["Executive briefing and strategic map", 1, 5], ["Key innovations", 6, 15], ["Innovation comparisons", 16, 21], ["Patent landscape", 22, 22], ["Thirty semiconductor patents", 23, 37], ["Startup comparison and profiles", 38, 48], ["Supplier bottlenecks and profiles", 49, 59], ["University research profiles", 60, 69], ["Executive action matrix", 70, 70], ["Risks and early indicators", 71, 71], ["Sources and methodology", 72, 72]],
      topics: [["Cover and report scope", 1], ["Founder note and evidence method", 2], ["Full report contents", 3], ["Executive summary", 4], ["2026–2031 strategic map", 5], ["Ten key innovations", 6], ["Visual innovation comparisons", 16], ["Patent landscape overview", 22], ["Thirty semiconductor patents", 23], ["Startup comparison", 38], ["Ten startup profiles", 39], ["Supplier bottleneck map", 49], ["Ten strategic supplier profiles", 50], ["Ten university research profiles", 60], ["Executive action matrix", 70], ["Risks and early indicators", 71], ["Sources and methodology", 72]]
    }
  ]
};

if (typeof module !== 'undefined') module.exports = SETTINGS;
