// Shared i18n for React + SSR. Phase 1: UI chrome, home, nav, search,
// sections, categories, pricing labels, meta, About/FAQ. Listing names,
// pricing tiers and descriptions stay as contributed (English fallback);
// description translation is phase 2. No backend involvement.
export const LOCALES = [
  { code: 'en', prefix: '', htmlLang: 'en', hreflang: 'en', ogLocale: 'en_US', label: 'English', short: 'EN' },
  { code: 'es', prefix: '/es', htmlLang: 'es', hreflang: 'es', ogLocale: 'es_ES', label: 'Español', short: 'ES' },
  { code: 'hi', prefix: '/hi', htmlLang: 'hi', hreflang: 'hi', ogLocale: 'hi_IN', label: 'हिन्दी', short: 'हिं' },
  { code: 'zh', prefix: '/zh', htmlLang: 'zh-CN', hreflang: 'zh-CN', ogLocale: 'zh_CN', label: '简体中文', short: '中文' },
  { code: 'ja', prefix: '/ja', htmlLang: 'ja', hreflang: 'ja', ogLocale: 'ja_JP', label: '日本語', short: '日本語' },
];
export const localeByCode = code => LOCALES.find(l => l.code === code) ?? LOCALES[0];

export function parseLocalePath(path) {
  const clean = typeof path === 'string' && path.startsWith('/') ? path : '/';
  for (const locale of LOCALES.slice(1)) {
    if (clean === locale.prefix) return { locale: locale.code, path: '/' };
    if (clean.startsWith(`${locale.prefix}/`))
      return { locale: locale.code, path: clean.slice(locale.prefix.length) || '/' };
  }
  return { locale: 'en', path: clean };
}

export function localizePath(locale, path) {
  const { prefix } = localeByCode(locale);
  const clean = typeof path === 'string' && path.startsWith('/') ? path : `/${path ?? ''}`;
  if (!prefix) return clean;
  return clean === '/' ? `${prefix}/` : `${prefix}${clean}`;
}

// Chinese listing descriptions come from the backend: on zh pages, ai-tools
// list/detail/leaderboard reads ask for them with lang=zh. Names and pricing
// are unaffected (backend keeps them as contributed). Other locales and
// endpoints (mcp, prompts, votes, admin, ...) pass through untouched, and
// existing query params keep their exact encoding and order.
export function withAiToolsLang(endpoint, locale) {
  if (locale !== 'zh' || typeof endpoint !== 'string') return endpoint;
  if (!/^\/api\/ai-tools(?:\/[^/?#]+)?(?:\?[^#]*)?(?:#.*)?$/.test(endpoint))
    return endpoint;
  const hashAt = endpoint.indexOf('#');
  const hash = hashAt === -1 ? '' : endpoint.slice(hashAt);
  const base = hashAt === -1 ? endpoint : endpoint.slice(0, hashAt);
  if (/[?&]lang=/.test(base))
    return base.replace(/([?&]lang=)[^&]*/, '$1zh') + hash;
  const joiner = base.includes('?') ? (base.endsWith('?') ? '' : '&') : '?';
  return `${base}${joiner}lang=zh${hash}`;
}

// [hreflang, absoluteUrl] pairs incl. x-default, for a base (unlocalized) path.
export function alternateLinks(site, basePath) {
  const path = basePath.startsWith('/') ? basePath : `/${basePath}`;
  return [
    ...LOCALES.map(l => [l.hreflang, site + localizePath(l.code, path)]),
    ['x-default', site + path],
  ];
}

const en = {
  tools: 'Tools', mcpServers: 'MCP Servers', leaderboard: 'Leaderboard', categories: 'Categories',
  more: 'More', saved: 'Saved', submitTool: 'Submit tool', home: 'Home', skills: 'Skills',
  promptsLibrary: 'Prompts Library', trending: 'Trending',
  skillsDesc: 'Agent skills for coding tools', promptsDesc: 'Community prompts',
  trendingDesc: 'Trending repos, models & datasets', blog: 'Blog', blogDesc: 'News, guides & updates', sponsor: 'Sponsor', sponsorDesc: 'Reach AI users & agents',
  allCategories: 'All categories', menu: 'Menu', search: 'Search', language: 'Language',
  openMenu: 'Open menu', closeMenu: 'Close menu', toggleTheme: 'Toggle theme',
  dashboard: 'Dashboard', myDashboard: 'My dashboard', admin: 'Admin', logOut: 'Log out',
  logIn: 'Log in', signUp: 'Sign up', contribute: 'Contribute', donate: 'Donate',
  heroTitleA: 'Find AI tools', heroTitleB: 'actually worth', heroTitleC: 'using.',
  heroLead: 'Collective AI Tools is the open index of AI tools and MCP servers. Search by job, compare pricing tiers, and let your agent use the same public data.', heroLeadShort: 'The open index of AI tools & MCP servers.',
  searchPlaceholder: 'Search tools, MCP servers, prompts, skills, repos…',
  searchLabel: 'Search Collective AI Tools',
  intentFree: 'Free tools', intentClaude: 'MCP for Claude', intentAgents: 'Build agents',
  intentReview: 'Code review', intentOpen: 'Open source',
  house: 'House', houseText: 'Built an AI tool or MCP server? Get listed in the open index and earn a Featured badge.',
  submitYourTool: 'Submit your tool',
  whatIs: 'What is Collective AI Tools?',
  whatIsText: 'An open-source, community-curated directory for people and agents: AI tools, MCP servers, prompts, skills, and trending repositories in one searchable index.',
  pricingQ: 'What does pricing checked mean?',
  pricingText: 'Contributors must declare Free, Freemium, Paid, or Open Source. Reviewers check the tag against the live product before merge; always confirm current plans with the provider.',
  agentsQ: 'Built for agents too',
  agentsText: 'Public JSON endpoints and llms.txt expose the same listings machines can cite.',
  latestAdditions: 'Latest additions', popularNow: 'Popular additions',
  latest: 'Latest', popular: 'Popular', seeAll: 'See all', showMore: 'Show more',
  nothingHere: 'Nothing here right now.', loading: 'Loading…', visit: 'Visit', verified: 'Verified',
  rank: 'Rank', addFav: 'Add to favorites', removeFav: 'Remove from favorites',
  typeTool: 'Tools', typeMcp: 'MCP', typePrompt: 'Prompts', typeSkill: 'Skills', typeRepo: 'Repos',
  typeModel: 'Models', typeDataset: 'Datasets',
  nounTool: 'Tools', nounMcp: 'MCP Servers', nounPrompt: 'Prompts', nounSkill: 'Skills',
  nounRepo: 'Repos', nounModel: 'Models', nounDataset: 'Datasets',
  sectionLatest: 'Latest {noun}', sectionPopular: 'Popular {noun}', sectionTrending: 'Trending {noun}',
  browseCategories: 'Browse categories', loadingCategories: 'Loading categories…',
  leaderboardTop5: 'Leaderboard top 5', freeOpen: 'Free & open source',
  topVoted: 'Top voted tools', seeFullLeaderboard: 'See full leaderboard',
  footerTagline: 'The open index of AI tools and MCP servers. Pricing tags are checked during community review, and rank is never for sale.',
  footerMeta: 'Open source · MIT · Community curated', directory: 'Directory', project: 'Project',
  aiTools: 'AI Tools', agentSkills: 'Agent Skills', about: 'About', faq: 'FAQ',
  submitATool: 'Submit a tool', getBadge: 'Get your badge', forAgents: 'For agents (MCP)',
  builtOpen: 'Built in the open by the community.',
  collectiveIndex: 'Collective index', readFaq: 'Read the FAQ', viewSource: 'view the source on GitHub', or: 'or',
  listingNote: 'Listing descriptions are shown in their original language for now.',
  notFoundTitle: 'The cat knocked this page off the shelf.',
  notFoundText: 'Page not found. The link may be old, or the listing may have moved — the index itself is still right where you left it.',
  loadingTopTools: 'Loading top tools…', leaderboardNapping: 'Leaderboard is napping, check back soon.',
  homeTitle: 'Collective AI Tools — Open Index of AI Tools & MCP Servers',
  homeDesc: 'The open index of AI tools and MCP servers. Community curated, pricing checked, no pay-to-rank. Search tools, prompts, agent skills, and trending repositories.',
};

const es = {
  tools: 'Herramientas', mcpServers: 'Servidores MCP', leaderboard: 'Clasificación', categories: 'Categorías',
  more: 'Más', saved: 'Guardados', submitTool: 'Enviar herramienta', home: 'Inicio', skills: 'Skills',
  promptsLibrary: 'Biblioteca de prompts', trending: 'Tendencias',
  skillsDesc: 'Skills de agente para herramientas de código', promptsDesc: 'Prompts de la comunidad',
  trendingDesc: 'Repos, modelos y datasets en tendencia', blog: 'Blog', blogDesc: 'Noticias y guías', sponsor: 'Patrocinar', sponsorDesc: 'Llega a usuarios y agentes de IA',
  allCategories: 'Todas las categorías', menu: 'Menú', search: 'Buscar', language: 'Idioma',
  openMenu: 'Abrir menú', closeMenu: 'Cerrar menú', toggleTheme: 'Cambiar tema',
  dashboard: 'Panel', myDashboard: 'Mi panel', admin: 'Admin', logOut: 'Cerrar sesión',
  logIn: 'Iniciar sesión', signUp: 'Registrarse', contribute: 'Contribuir', donate: 'Donar',
  heroTitleA: 'Encuentra herramientas de IA', heroTitleB: 'que realmente vale', heroTitleC: 'la pena usar.',
  heroLead: 'Collective AI Tools es el índice abierto de herramientas de IA y servidores MCP. Busca por tarea, compara niveles de precio y deja que tu agente use los mismos datos públicos.', heroLeadShort: 'El índice abierto de herramientas de IA y MCP.',
  searchPlaceholder: 'Busca herramientas, servidores MCP, prompts, skills, repos…',
  searchLabel: 'Buscar en Collective AI Tools',
  intentFree: 'Herramientas gratis', intentClaude: 'MCP para Claude', intentAgents: 'Crear agentes',
  intentReview: 'Revisión de código', intentOpen: 'Código abierto',
  house: 'Casa', houseText: '¿Creaste una herramienta de IA o un servidor MCP? Aparece en el índice abierto y gana una insignia de destacado.',
  submitYourTool: 'Envía tu herramienta',
  whatIs: '¿Qué es Collective AI Tools?',
  whatIsText: 'Un directorio de código abierto curado por la comunidad, para personas y agentes: herramientas de IA, servidores MCP, prompts, skills y repositorios en tendencia en un solo índice con buscador.',
  pricingQ: '¿Qué significa precios verificados?',
  pricingText: 'Quien contribuye debe declarar Gratis, Freemium, De pago o Código abierto. Los revisores comprueban la etiqueta con el producto real antes de fusionar; confirma siempre los planes actuales con el proveedor.',
  agentsQ: 'Hecho también para agentes',
  agentsText: 'Los endpoints JSON públicos y llms.txt exponen las mismas fichas que las máquinas pueden citar.',
  latestAdditions: 'Últimas incorporaciones', popularNow: 'Incorporaciones populares',
  latest: 'Recientes', popular: 'Populares', seeAll: 'Ver todo', showMore: 'Mostrar más',
  nothingHere: 'Nada por aquí por ahora.', loading: 'Cargando…', visit: 'Visitar', verified: 'Verificado',
  rank: 'Puesto', addFav: 'Añadir a favoritos', removeFav: 'Quitar de favoritos',
  typeTool: 'Herramientas', typeMcp: 'MCP', typePrompt: 'Prompts', typeSkill: 'Skills', typeRepo: 'Repos',
  typeModel: 'Modelos', typeDataset: 'Datasets',
  nounTool: 'herramientas', nounMcp: 'servidores MCP', nounPrompt: 'prompts', nounSkill: 'skills',
  nounRepo: 'repos', nounModel: 'modelos', nounDataset: 'datasets',
  sectionLatest: 'Últimos {noun}', sectionPopular: '{noun} populares', sectionTrending: '{noun} en tendencia',
  browseCategories: 'Explorar categorías', loadingCategories: 'Cargando categorías…',
  leaderboardTop5: 'Top 5 de la clasificación', freeOpen: 'Gratis y código abierto',
  topVoted: 'Herramientas más votadas', seeFullLeaderboard: 'Ver clasificación completa',
  footerTagline: 'El índice abierto de herramientas de IA y servidores MCP. Las etiquetas de precios se verifican en la revisión comunitaria y la posición nunca está a la venta.',
  footerMeta: 'Código abierto · MIT · Curado por la comunidad', directory: 'Directorio', project: 'Proyecto',
  aiTools: 'Herramientas de IA', agentSkills: 'Skills de agente', about: 'Acerca de', faq: 'Preguntas frecuentes',
  submitATool: 'Enviar una herramienta', getBadge: 'Obtén tu insignia', forAgents: 'Para agentes (MCP)',
  builtOpen: 'Hecho en abierto por la comunidad.',
  collectiveIndex: 'Índice colectivo', readFaq: 'Leer las preguntas frecuentes', viewSource: 'ver el código fuente en GitHub', or: 'o',
  listingNote: 'Las descripciones de las fichas se muestran por ahora en su idioma original.',
  notFoundTitle: 'El gato tiró esta página del estante.',
  notFoundText: 'Página no encontrada. El enlace puede ser antiguo o la ficha se movió; el índice sigue justo donde lo dejaste.',
  loadingTopTools: 'Cargando mejores herramientas…', leaderboardNapping: 'La clasificación está dormida, vuelve pronto.',
  homeTitle: 'Collective AI Tools — Índice abierto de herramientas de IA y servidores MCP',
  homeDesc: 'El índice abierto de herramientas de IA y servidores MCP. Curado por la comunidad, precios verificados, sin pagar por posición. Busca herramientas, prompts, skills de agente y repositorios en tendencia.',
};

const hi = {
  tools: 'टूल्स', mcpServers: 'MCP सर्वर', leaderboard: 'लीडरबोर्ड', categories: 'श्रेणियाँ',
  more: 'और', saved: 'सेव किए गए', submitTool: 'टूल सबमिट करें', home: 'होम', skills: 'स्किल्स',
  promptsLibrary: 'प्रॉम्प्ट्स लाइब्रेरी', trending: 'ट्रेंडिंग',
  skillsDesc: 'कोडिंग टूल्स के लिए एजेंट स्किल्स', promptsDesc: 'समुदाय के प्रॉम्प्ट्स',
  trendingDesc: 'ट्रेंडिंग रिपो, मॉडल और डेटासेट', blog: 'ब्लॉग', blogDesc: 'खबरें और गाइड', sponsor: 'स्पॉन्सर', sponsorDesc: 'AI यूज़र्स और एजेंट्स तक पहुँचें',
  allCategories: 'सभी श्रेणियाँ', menu: 'मेनू', search: 'खोजें', language: 'भाषा',
  openMenu: 'मेनू खोलें', closeMenu: 'मेनू बंद करें', toggleTheme: 'थीम बदलें',
  dashboard: 'डैशबोर्ड', myDashboard: 'मेरा डैशबोर्ड', admin: 'एडमिन', logOut: 'लॉग आउट',
  logIn: 'लॉग इन', signUp: 'साइन अप', contribute: 'योगदान दें', donate: 'दान करें',
  heroTitleA: 'ऐसे AI टूल्स खोजें', heroTitleB: 'जो सच में', heroTitleC: 'इस्तेमाल के लायक हों।',
  heroLead: 'Collective AI Tools AI टूल्स और MCP सर्वरों का खुला सूचकांक है। काम के अनुसार खोजें, प्राइसिंग स्तर तुलना करें, और अपने एजेंट को वही सार्वजनिक डेटा इस्तेमाल करने दें।', heroLeadShort: 'AI टूल्स और MCP सर्वरों का खुला सूचकांक।',
  searchPlaceholder: 'टूल्स, MCP सर्वर, प्रॉम्प्ट्स, स्किल्स, रिपो खोजें…',
  searchLabel: 'Collective AI Tools में खोजें',
  intentFree: 'मुफ़्त टूल्स', intentClaude: 'Claude के लिए MCP', intentAgents: 'एजेंट बनाएं',
  intentReview: 'कोड रिव्यू', intentOpen: 'ओपन सोर्स',
  house: 'हाउस', houseText: 'AI टूल या MCP सर्वर बनाया है? खुले सूचकांक में सूचीबद्ध हों और Featured बैज पाएं।',
  submitYourTool: 'अपना टूल सबमिट करें',
  whatIs: 'Collective AI Tools क्या है?',
  whatIsText: 'लोगों और एजेंटों के लिए ओपन-सोर्स, समुदाय द्वारा चुनी गई डायरेक्टरी: AI टूल्स, MCP सर्वर, प्रॉम्प्ट्स, स्किल्स और ट्रेंडिंग रिपॉज़िटरी एक ही खोज योग्य सूचकांक में।',
  pricingQ: 'प्राइसिंग जांची गई का मतलब क्या है?',
  pricingText: 'योगदानकर्ता को मुफ़्त, Freemium, Paid या Open Source घोषित करना होता है। मर्ज से पहले समीक्षक टैग को असली प्रोडक्ट से जांचते हैं; वर्तमान प्लान हमेशा प्रदाता से पुष्टि करें।',
  agentsQ: 'एजेंटों के लिए भी बनाया गया',
  agentsText: 'सार्वजनिक JSON एंडपॉइंट और llms.txt वही लिस्टिंग देते हैं जिन्हें मशीनें उद्धृत कर सकती हैं।',
  latestAdditions: 'नए जोड़े गए', popularNow: 'लोकप्रिय नए',
  latest: 'नए', popular: 'लोकप्रिय', seeAll: 'सभी देखें', showMore: 'और दिखाएं',
  nothingHere: 'अभी यहाँ कुछ नहीं है।', loading: 'लोड हो रहा है…', visit: 'देखें', verified: 'सत्यापित',
  rank: 'रैंक', addFav: 'पसंदीदा में जोड़ें', removeFav: 'पसंदीदा से हटाएं',
  typeTool: 'टूल्स', typeMcp: 'MCP', typePrompt: 'प्रॉम्प्ट्स', typeSkill: 'स्किल्स', typeRepo: 'रिपो',
  typeModel: 'मॉडल', typeDataset: 'डेटासेट',
  nounTool: 'टूल्स', nounMcp: 'MCP सर्वर', nounPrompt: 'प्रॉम्प्ट्स', nounSkill: 'स्किल्स',
  nounRepo: 'रिपो', nounModel: 'मॉडल', nounDataset: 'डेटासेट',
  sectionLatest: 'नए {noun}', sectionPopular: 'लोकप्रिय {noun}', sectionTrending: 'ट्रेंडिंग {noun}',
  browseCategories: 'श्रेणियाँ देखें', loadingCategories: 'श्रेणियाँ लोड हो रही हैं…',
  leaderboardTop5: 'लीडरबोर्ड टॉप 5', freeOpen: 'मुफ़्त और ओपन सोर्स',
  topVoted: 'सबसे अधिक वोट वाले टूल्स', seeFullLeaderboard: 'पूरा लीडरबोर्ड देखें',
  footerTagline: 'AI टूल्स और MCP सर्वरों का खुला सूचकांक। प्राइसिंग टैग समुदाय समीक्षा में जांचे जाते हैं, और रैंक कभी बिक्री के लिए नहीं होती।',
  footerMeta: 'ओपन सोर्स · MIT · समुदाय द्वारा चुना गया', directory: 'डायरेक्टरी', project: 'प्रोजेक्ट',
  aiTools: 'AI टूल्स', agentSkills: 'एजेंट स्किल्स', about: 'परिचय', faq: 'अक्सर पूछे जाने वाले प्रश्न',
  submitATool: 'टूल सबमिट करें', getBadge: 'अपना बैज पाएं', forAgents: 'एजेंटों के लिए (MCP)',
  builtOpen: 'समुदाय द्वारा खुले में बनाया गया।',
  collectiveIndex: 'सामूहिक सूचकांक', readFaq: 'अक्सर पूछे जाने वाले प्रश्न पढ़ें', viewSource: 'GitHub पर सोर्स कोड देखें', or: 'या',
  listingNote: 'लिस्टिंग विवरण अभी उनकी मूल भाषा में दिखाए जाते हैं।',
  notFoundTitle: 'बिल्ली ने यह पेज शेल्फ से गिरा दिया।',
  notFoundText: 'पेज नहीं मिला। लिंक पुराना हो सकता है या लिस्टिंग स्थानांतरित हो गई है — सूचकांक वहीं है जहाँ आपने छोड़ा था।',
  loadingTopTools: 'टॉप टूल्स लोड हो रहे हैं…', leaderboardNapping: 'लीडरबोर्ड सो रहा है, जल्द फिर देखें।',
  homeTitle: 'Collective AI Tools — AI टूल्स और MCP सर्वरों का खुला सूचकांक',
  homeDesc: 'AI टूल्स और MCP सर्वरों का खुला सूचकांक। समुदाय द्वारा चुना गया, प्राइसिंग जांची गई, रैंक के लिए भुगतान नहीं। टूल्स, प्रॉम्प्ट्स, एजेंट स्किल्स और ट्रेंडिंग रिपॉज़िटरी खोजें।',
};

const zh = {
  tools: '工具', mcpServers: 'MCP 服务器', leaderboard: '排行榜', categories: '分类',
  more: '更多', saved: '已收藏', submitTool: '提交工具', home: '首页', skills: '技能',
  promptsLibrary: '提示词库', trending: '热门',
  skillsDesc: '面向编程工具的智能体技能', promptsDesc: '社区提示词',
  trendingDesc: '热门仓库、模型与数据集', blog: '博客', blogDesc: '新闻与指南', sponsor: '赞助', sponsorDesc: '触达 AI 用户与智能体',
  allCategories: '全部分类', menu: '菜单', search: '搜索', language: '语言',
  openMenu: '打开菜单', closeMenu: '关闭菜单', toggleTheme: '切换主题',
  dashboard: '控制台', myDashboard: '我的控制台', admin: '管理', logOut: '退出登录',
  logIn: '登录', signUp: '注册', contribute: '参与贡献', donate: '捐赠',
  heroTitleA: '找到真正', heroTitleB: '值得使用的', heroTitleC: 'AI 工具。',
  heroLead: 'Collective AI Tools 是 AI 工具与 MCP 服务器的开放索引。按任务搜索、比较定价等级，让你的智能体使用同一份公开数据。', heroLeadShort: 'AI 工具与 MCP 服务器的开放索引。',
  searchPlaceholder: '搜索工具、MCP 服务器、提示词、技能、仓库…',
  searchLabel: '搜索 Collective AI Tools',
  intentFree: '免费工具', intentClaude: 'Claude 的 MCP', intentAgents: '构建智能体',
  intentReview: '代码审查', intentOpen: '开源',
  house: '站内推荐', houseText: '做了 AI 工具或 MCP 服务器？加入开放索引，获得精选徽章。',
  submitYourTool: '提交你的工具',
  whatIs: '什么是 Collective AI Tools？',
  whatIsText: '一个由社区精选、开源的目录，面向用户与智能体：AI 工具、MCP 服务器、提示词、技能与热门仓库，汇集在一个可搜索的索引中。',
  pricingQ: '“定价已核查”是什么意思？',
  pricingText: '贡献者必须声明免费、免费增值、付费或开源。合并前审核者会对照真实产品核查标签；请始终向服务商确认当前方案。',
  agentsQ: '也为智能体而建',
  agentsText: '公开 JSON 接口与 llms.txt 提供机器可引用的同一份条目数据。',
  latestAdditions: '最新收录', popularNow: '热门收录',
  latest: '最新', popular: '热门', seeAll: '查看全部', showMore: '显示更多',
  nothingHere: '这里暂时没有内容。', loading: '加载中…', visit: '访问', verified: '已验证',
  rank: '排名', addFav: '加入收藏', removeFav: '取消收藏',
  typeTool: '工具', typeMcp: 'MCP', typePrompt: '提示词', typeSkill: '技能', typeRepo: '仓库',
  typeModel: '模型', typeDataset: '数据集',
  nounTool: '工具', nounMcp: 'MCP 服务器', nounPrompt: '提示词', nounSkill: '技能',
  nounRepo: '仓库', nounModel: '模型', nounDataset: '数据集',
  sectionLatest: '最新{noun}', sectionPopular: '热门{noun}', sectionTrending: '趋势{noun}',
  browseCategories: '浏览分类', loadingCategories: '正在加载分类…',
  leaderboardTop5: '排行榜前 5', freeOpen: '免费与开源',
  topVoted: '得票最高的工具', seeFullLeaderboard: '查看完整排行榜',
  footerTagline: 'AI 工具与 MCP 服务器的开放索引。定价标签在社区审核时核查，排名永不出售。',
  footerMeta: '开源 · MIT · 社区精选', directory: '目录', project: '项目',
  aiTools: 'AI 工具', agentSkills: '智能体技能', about: '关于', faq: '常见问题',
  submitATool: '提交工具', getBadge: '获取徽章', forAgents: '面向智能体 (MCP)',
  builtOpen: '由社区公开共建。',
  collectiveIndex: '集体索引', readFaq: '查看常见问题', viewSource: '在 GitHub 上查看源代码', or: '或',
  listingNote: '条目描述目前以原文显示。',
  notFoundTitle: '猫把这一页从架子上碰掉了。',
  notFoundText: '页面未找到。链接可能已过期，或条目已迁移——索引本身还在你离开的地方。',
  loadingTopTools: '正在加载热门工具…', leaderboardNapping: '排行榜正在打盹，请稍后再来。',
  homeTitle: 'Collective AI Tools — AI 工具与 MCP 服务器的开放索引',
  homeDesc: 'AI 工具与 MCP 服务器的开放索引。社区精选、定价已核查、排名不出售。搜索工具、提示词、智能体技能与热门仓库。',
};

const ja = {
  tools: 'ツール', mcpServers: 'MCP サーバー', leaderboard: 'ランキング', categories: 'カテゴリ',
  more: 'その他', saved: '保存済み', submitTool: 'ツールを投稿', home: 'ホーム', skills: 'スキル',
  promptsLibrary: 'プロンプト集', trending: 'トレンド',
  skillsDesc: 'コーディングツール向けエージェントスキル', promptsDesc: 'コミュニティのプロンプト',
  trendingDesc: 'トレンドのリポジトリ・モデル・データセット', blog: 'ブログ', blogDesc: 'ニュースとガイド', sponsor: 'スポンサー', sponsorDesc: 'AIユーザーとエージェントに届く',
  allCategories: 'すべてのカテゴリ', menu: 'メニュー', search: '検索', language: '言語',
  openMenu: 'メニューを開く', closeMenu: 'メニューを閉じる', toggleTheme: 'テーマを切り替え',
  dashboard: 'ダッシュボード', myDashboard: 'マイダッシュボード', admin: '管理', logOut: 'ログアウト',
  logIn: 'ログイン', signUp: '登録', contribute: '貢献する', donate: '寄付',
  heroTitleA: '本当に使う価値のある', heroTitleB: 'AI ツールを', heroTitleC: '見つけよう。',
  heroLead: 'Collective AI Tools は、AI ツールと MCP サーバーのオープンなインデックスです。目的で検索し、料金プランを比べ、エージェントにも同じ公開データを使わせましょう。', heroLeadShort: 'AIツールとMCPサーバーのオープンなインデックス。',
  searchPlaceholder: 'ツール、MCP サーバー、プロンプト、スキル、リポジトリを検索…',
  searchLabel: 'Collective AI Tools を検索',
  intentFree: '無料ツール', intentClaude: 'Claude 向け MCP', intentAgents: 'エージェントを作る',
  intentReview: 'コードレビュー', intentOpen: 'オープンソース',
  house: 'お知らせ', houseText: 'AI ツールや MCP サーバーを作りましたか？オープンインデックスに掲載して Featured バッジを獲得しましょう。',
  submitYourTool: 'ツールを投稿する',
  whatIs: 'Collective AI Tools とは？',
  whatIsText: '人とエージェントのための、コミュニティが厳選するオープンソースのディレクトリです。AI ツール、MCP サーバー、プロンプト、スキル、トレンドリポジトリを検索可能な一つのインデックスにまとめています。',
  pricingQ: '「料金確認済み」とは？',
  pricingText: '投稿者は無料・フリーミアム・有料・オープンソースのいずれかを申告します。マージ前にレビュアーが実際の製品と照合します。現在のプランは必ず提供元で確認してください。',
  agentsQ: 'エージェントのためにも',
  agentsText: '公開 JSON エンドポイントと llms.txt が、機械が引用できる同じ掲載データを提供します。',
  latestAdditions: '新着', popularNow: '人気の新着',
  latest: '新着', popular: '人気', seeAll: 'すべて見る', showMore: 'もっと見る',
  nothingHere: 'ここにはまだ何もありません。', loading: '読み込み中…', visit: '訪問', verified: '確認済み',
  rank: '順位', addFav: 'お気に入りに追加', removeFav: 'お気に入りから削除',
  typeTool: 'ツール', typeMcp: 'MCP', typePrompt: 'プロンプト', typeSkill: 'スキル', typeRepo: 'リポジトリ',
  typeModel: 'モデル', typeDataset: 'データセット',
  nounTool: 'ツール', nounMcp: 'MCP サーバー', nounPrompt: 'プロンプト', nounSkill: 'スキル',
  nounRepo: 'リポジトリ', nounModel: 'モデル', nounDataset: 'データセット',
  sectionLatest: '新着{noun}', sectionPopular: '人気の{noun}', sectionTrending: 'トレンドの{noun}',
  browseCategories: 'カテゴリを見る', loadingCategories: 'カテゴリを読み込み中…',
  leaderboardTop5: 'ランキング トップ5', freeOpen: '無料＆オープンソース',
  topVoted: '投票上位のツール', seeFullLeaderboard: 'ランキング全体を見る',
  footerTagline: 'AI ツールと MCP サーバーのオープンなインデックス。料金タグはコミュニティレビューで確認され、順位が販売されることはありません。',
  footerMeta: 'オープンソース · MIT · コミュニティ厳選', directory: 'ディレクトリ', project: 'プロジェクト',
  aiTools: 'AI ツール', agentSkills: 'エージェントスキル', about: '概要', faq: 'よくある質問',
  submitATool: 'ツールを投稿', getBadge: 'バッジを取得', forAgents: 'エージェント向け (MCP)',
  builtOpen: 'コミュニティがオープンに構築。',
  collectiveIndex: 'コレクティブ・インデックス', readFaq: 'FAQ を読む', viewSource: 'GitHub でソースを見る', or: 'または',
  listingNote: '掲載説明は現在、原文のまま表示されます。',
  notFoundTitle: '猫がこのページを棚から落としてしまいました。',
  notFoundText: 'ページが見つかりません。リンクが古いか、掲載が移動した可能性があります。インデックス自体は元の場所にあります。',
  loadingTopTools: '上位ツールを読み込み中…', leaderboardNapping: 'ランキングはお昼寝中です。少し待ってからどうぞ。',
  homeTitle: 'Collective AI Tools — AI ツールと MCP サーバーのオープンインデックス',
  homeDesc: 'AI ツールと MCP サーバーのオープンなインデックス。コミュニティ厳選、料金確認済み、順位は売りません。ツール、プロンプト、エージェントスキル、トレンドリポジトリを検索できます。',
};

export const STRINGS = { en, es, hi, zh, ja };
export function t(locale, key, vars = {}) {
  const value = STRINGS[locale]?.[key] ?? en[key] ?? key;
  return value.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? '');
}

// Pricing tier labels (values unchanged; only display label localizes).
const PRICING = {
  es: { Free: 'Gratis', Freemium: 'Freemium', Paid: 'De pago', 'Open Source': 'Código abierto', Enterprise: 'Empresarial' },
  hi: { Free: 'मुफ़्त', Freemium: 'Freemium', Paid: 'पेड', 'Open Source': 'ओपन सोर्स', Enterprise: 'एंटरप्राइज़' },
  zh: { Free: '免费', Freemium: '免费增值', Paid: '付费', 'Open Source': '开源', Enterprise: '企业版' },
  ja: { Free: '無料', Freemium: 'フリーミアム', Paid: '有料', 'Open Source': 'オープンソース', Enterprise: 'エンタープライズ' },
};
export const translatePricing = (locale, name) =>
  name ? (PRICING[locale]?.[name] ?? name) : name;

// Category display names; unknown categories fall back to the English name.
const CATEGORIES = {
  es: { 'Developer Tools': 'Herramientas para desarrolladores', Developer: 'Desarrollo', 'Image Generator': 'Generador de imágenes', 'Image Editing': 'Edición de imágenes', 'Image Classification': 'Clasificación de imágenes', Video: 'Video', Writing: 'Escritura', Marketing: 'Marketing', Productivity: 'Productividad', Finance: 'Finanzas', Education: 'Educación', Design: 'Diseño', Research: 'Investigación', 'Audio & Speech': 'Audio y voz', Business: 'Negocios', Chatbots: 'Chatbots', 'Customer Support': 'Atención al cliente', 'Data & BI': 'Datos y BI', 'E-Commerce': 'Comercio electrónico', Email: 'Correo', 'Email Assistant': 'Asistente de correo', Gaming: 'Juegos', HealthCare: 'Salud', 'Human Resources': 'Recursos humanos', Legal: 'Legal', 'Legal Assistant': 'Asistente legal', Meeting: 'Reuniones', Music: 'Música', 'Personal Assistant': 'Asistente personal', Presentation: 'Presentaciones', Presentations: 'Presentaciones', Sales: 'Ventas', 'Search Engine': 'Buscador', 'Social Media': 'Redes sociales', Translation: 'Traducción', Travel: 'Viajes', Weather: 'Clima', Art: 'Arte', Avatars: 'Avatares', Browsers: 'Navegadores', Cooking: 'Cocina', Copywriting: 'Redacción publicitaria', Crypto: 'Cripto', Dating: 'Citas', 'Document Processing': 'Procesamiento de documentos', Experiments: 'Experimentos', Fashion: 'Moda', Fitness: 'Fitness', 'Fun Tools': 'Herramientas divertidas', 'Gift Ideas': 'Ideas de regalo', 'Interior Designing': 'Diseño de interiores', Model: 'Modelos', Models: 'Modelos', Paraphraser: 'Parafraseo', Prompts: 'Prompts', Psychology: 'Psicología', 'Real Estate': 'Bienes raíces', Religion: 'Religión', Resume: 'Currículum', SEO: 'SEO', Summarizer: 'Resumidor', '3D': '3D', Agriculture: 'Agricultura', 'App Builder': 'Creador de apps' },
  hi: { 'Developer Tools': 'डेवलपर टूल्स', Developer: 'डेवलपर', 'Image Generator': 'इमेज जनरेटर', 'Image Editing': 'इमेज एडिटिंग', 'Image Classification': 'इमेज वर्गीकरण', Video: 'वीडियो', Writing: 'लेखन', Marketing: 'मार्केटिंग', Productivity: 'उत्पादकता', Finance: 'वित्त', Education: 'शिक्षा', Design: 'डिज़ाइन', Research: 'शोध', 'Audio & Speech': 'ऑडियो और वाणी', Business: 'व्यवसाय', Chatbots: 'चैटबॉट्स', 'Customer Support': 'ग्राहक सहायता', 'Data & BI': 'डेटा और BI', 'E-Commerce': 'ई-कॉमर्स', 'Email Assistant': 'ईमेल सहायक', Gaming: 'गेमिंग', HealthCare: 'स्वास्थ्य', 'Human Resources': 'मानव संसाधन', Legal: 'कानूनी', 'Legal Assistant': 'कानूनी सहायक', Meeting: 'मीटिंग', Music: 'संगीत', 'Personal Assistant': 'व्यक्तिगत सहायक', Presentation: 'प्रेज़ेंटेशन', Presentations: 'प्रेज़ेंटेशन', Sales: 'बिक्री', 'Search Engine': 'सर्च इंजन', 'Social Media': 'सोशल मीडिया', Translation: 'अनुवाद', Travel: 'यात्रा', Weather: 'मौसम', Art: 'कला', Avatars: 'अवतार', Browsers: 'ब्राउज़र', Cooking: 'खाना बनाना', Copywriting: 'कॉपीराइटिंग', Crypto: 'क्रिप्टो', Dating: 'डेटिंग', 'Document Processing': 'दस्तावेज़ प्रसंस्करण', Experiments: 'प्रयोग', Fashion: 'फ़ैशन', Fitness: 'फ़िटनेस', 'Fun Tools': 'मज़ेदार टूल्स', 'Gift Ideas': 'उपहार विचार', 'Interior Designing': 'इंटीरियर डिज़ाइन', Model: 'मॉडल', Models: 'मॉडल', Paraphraser: 'पैराफ़्रेज़र', Prompts: 'प्रॉम्प्ट्स', Psychology: 'मनोविज्ञान', 'Real Estate': 'रियल एस्टेट', Religion: 'धर्म', Resume: 'रिज़्यूमे', SEO: 'SEO', Summarizer: 'सारांश', '3D': '3D', Agriculture: 'कृषि', 'App Builder': 'ऐप बिल्डर' },
  zh: { 'Developer Tools': '开发者工具', Developer: '开发者', 'Image Generator': '图像生成', 'Image Editing': '图像编辑', 'Image Classification': '图像分类', Video: '视频', Writing: '写作', Marketing: '营销', Productivity: '效率', Finance: '金融', Education: '教育', Design: '设计', Research: '研究', 'Audio & Speech': '音频与语音', Business: '商业', Chatbots: '聊天机器人', 'Customer Support': '客户支持', 'Data & BI': '数据与 BI', 'E-Commerce': '电子商务', 'Email Assistant': '邮件助手', Gaming: '游戏', HealthCare: '医疗健康', 'Human Resources': '人力资源', Legal: '法律', 'Legal Assistant': '法律助手', Meeting: '会议', Music: '音乐', 'Personal Assistant': '个人助手', Presentation: '演示文稿', Presentations: '演示文稿', Sales: '销售', 'Search Engine': '搜索引擎', 'Social Media': '社交媒体', Translation: '翻译', Travel: '旅行', Weather: '天气', Art: '艺术', Avatars: '虚拟形象', Browsers: '浏览器', Cooking: '烹饪', Copywriting: '文案', Crypto: '加密货币', Dating: '交友', 'Document Processing': '文档处理', Experiments: '实验', Fashion: '时尚', Fitness: '健身', 'Fun Tools': '趣味工具', 'Gift Ideas': '礼物灵感', 'Interior Designing': '室内设计', Model: '模型', Models: '模型', Paraphraser: '改写', Prompts: '提示词', Psychology: '心理学', 'Real Estate': '房地产', Religion: '宗教', Resume: '简历', SEO: 'SEO', Summarizer: '摘要', '3D': '3D', Agriculture: '农业', 'App Builder': '应用构建' },
  ja: { 'Developer Tools': '開発者ツール', Developer: '開発', 'Image Generator': '画像生成', 'Image Editing': '画像編集', 'Image Classification': '画像分類', Video: '動画', Writing: 'ライティング', Marketing: 'マーケティング', Productivity: '生産性', Finance: '金融', Education: '教育', Design: 'デザイン', Research: 'リサーチ', 'Audio & Speech': '音声・スピーチ', Business: 'ビジネス', Chatbots: 'チャットボット', 'Customer Support': 'カスタマーサポート', 'Data & BI': 'データ＆BI', 'E-Commerce': 'EC', 'Email Assistant': 'メールアシスタント', Gaming: 'ゲーム', HealthCare: 'ヘルスケア', 'Human Resources': '人事', Legal: '法務', 'Legal Assistant': '法務アシスタント', Meeting: '会議', Music: '音楽', 'Personal Assistant': 'パーソナルアシスタント', Presentation: 'プレゼンテーション', Presentations: 'プレゼンテーション', Sales: '営業', 'Search Engine': '検索エンジン', 'Social Media': 'SNS', Translation: '翻訳', Travel: '旅行', Weather: '天気', Art: 'アート', Avatars: 'アバター', Browsers: 'ブラウザ', Cooking: '料理', Copywriting: 'コピーライティング', Crypto: '暗号資産', Dating: 'マッチング', 'Document Processing': '文書処理', Experiments: '実験', Fashion: 'ファッション', Fitness: 'フィットネス', 'Fun Tools': '楽しいツール', 'Gift Ideas': 'ギフトアイデア', 'Interior Designing': 'インテリアデザイン', Model: 'モデル', Models: 'モデル', Paraphraser: '言い換え', Prompts: 'プロンプト', Psychology: '心理学', 'Real Estate': '不動産', Religion: '宗教', Resume: '履歴書', SEO: 'SEO', Summarizer: '要約', '3D': '3D', Agriculture: '農業', 'App Builder': 'アプリビルダー' },
};
export const translateCategory = (locale, name) =>
  name ? (CATEGORIES[locale]?.[name] ?? name) : name;

// Localized title/description for static public paths (meta + SSR).
export const PAGE_META = {
  '/tools': {
    es: ['Directorio de herramientas de IA | Collective AI Tools', 'Explora el índice abierto de herramientas de IA por categoría y nivel de precio. Curado por la comunidad, precios verificados, sin pagar por posición.'],
    hi: ['AI टूल्स डायरेक्टरी | Collective AI Tools', 'श्रेणी और प्राइसिंग स्तर के अनुसार AI टूल्स का खुला सूचकांक देखें। समुदाय द्वारा चुना गया, प्राइसिंग जांची गई, रैंक के लिए भुगतान नहीं।'],
    zh: ['AI 工具目录 | Collective AI Tools', '按分类与定价等级浏览 AI 工具开放索引。社区精选、定价已核查、排名不出售。'],
    ja: ['AI ツールディレクトリ | Collective AI Tools', 'カテゴリと料金プランで AI ツールのオープンインデックスを閲覧。コミュニティ厳選、料金確認済み、順位は売りません。'],
  },
  '/mcp-catalog': {
    es: ['Catálogo de servidores MCP | Collective AI Tools', 'Servidores y clientes del Model Context Protocol para Claude, Cursor, Codex y otros agentes de IA, con autores, categorías y estrellas de GitHub.'],
    hi: ['MCP सर्वर कैटलॉग | Collective AI Tools', 'Claude, Cursor, Codex और अन्य AI एजेंटों के लिए Model Context Protocol सर्वर और क्लाइंट, लेखकों, श्रेणियों और GitHub स्टार्स के साथ।'],
    zh: ['MCP 服务器目录 | Collective AI Tools', '面向 Claude、Cursor、Codex 等 AI 智能体的 Model Context Protocol 服务器与客户端，含作者、分类与 GitHub 星标。'],
    ja: ['MCP サーバーカタログ | Collective AI Tools', 'Claude、Cursor、Codex などの AI エージェント向け Model Context Protocol サーバーとクライアント。作者、カテゴリ、GitHub スター付き。'],
  },
  '/prompts': {
    es: ['Prompts de IA de la comunidad | Collective AI Tools', 'Descubre, valora y comparte prompts de IA para código, escritura y productividad.'],
    hi: ['समुदाय AI प्रॉम्प्ट्स | Collective AI Tools', 'कोडिंग, लेखन और उत्पादकता के लिए AI प्रॉम्प्ट्स खोजें, रेट करें और साझा करें।'],
    zh: ['社区 AI 提示词 | Collective AI Tools', '发现、评分并分享用于编程、写作与效率的 AI 提示词。'],
    ja: ['コミュニティ AI プロンプト | Collective AI Tools', 'コーディング、ライティング、生産性のための AI プロンプトを発見・評価・共有。'],
  },
  '/skills': {
    es: ['Mercado de skills de agente | Collective AI Tools', 'Descubre skills de agente para herramientas de programación con IA y flujos de desarrollo.'],
    hi: ['एजेंट स्किल्स मार्केटप्लेस | Collective AI Tools', 'AI कोडिंग टूल्स और विकास वर्कफ़्लो के लिए एजेंट स्किल्स खोजें।'],
    zh: ['智能体技能市场 | Collective AI Tools', '发现适用于 AI 编程工具与开发工作流的智能体技能。'],
    ja: ['エージェントスキル市場 | Collective AI Tools', 'AI コーディングツールと開発ワークフローのためのエージェントスキルを発見。'],
  },
  '/trending': {
    es: ['Repos, modelos y datasets de IA en tendencia | Collective AI Tools', 'Repositorios de IA en tendencia diaria en GitHub, más modelos y datasets de Hugging Face por puntuación, descargas y me gusta.'],
    hi: ['ट्रेंडिंग AI रिपो, मॉडल और डेटासेट | Collective AI Tools', 'GitHub पर रोज़ ट्रेंडिंग AI रिपॉज़िटरी, साथ ही Hugging Face मॉडल और डेटासेट ट्रेंडिंग स्कोर, डाउनलोड और लाइक्स के अनुसार।'],
    zh: ['热门 AI 仓库、模型与数据集 | Collective AI Tools', 'GitHub 每日热门 AI 仓库，以及按趋势分、下载量与点赞排序的 Hugging Face 模型与数据集。'],
    ja: ['トレンド AI リポジトリ・モデル・データセット | Collective AI Tools', 'GitHub の日次トレンド AI リポジトリと、トレンドスコア・ダウンロード・いいねで並ぶ Hugging Face モデル＆データセット。'],
  },
  '/leaderboard': {
    es: ['Clasificación de herramientas de IA — Votos de la comunidad | Collective AI Tools', 'Herramientas de IA ordenadas por votos de la comunidad con sesión iniciada. Sin pagar por posición y totales de votos ocultos a propósito.'],
    hi: ['AI टूल्स लीडरबोर्ड — समुदाय वोट | Collective AI Tools', 'लॉग इन समुदाय वोटों से क्रमबद्ध AI टूल्स। रैंक के लिए भुगतान नहीं, वोट कुल जानबूझकर छिपाए गए।'],
    zh: ['AI 工具排行榜 — 社区投票 | Collective AI Tools', '按登录社区投票排序的 AI 工具。排名不出售，票数特意不公开。'],
    ja: ['AI ツールランキング — コミュニティ投票 | Collective AI Tools', 'ログインしたコミュニティの投票で並ぶ AI ツール。順位は売らず、票数は意図的に非公開。'],
  },
  '/about': {
    es: ['Acerca de Collective AI Tools | Directorio abierto de herramientas de IA', 'Collective AI Tools es un directorio de código abierto curado por la comunidad: herramientas de IA, servidores MCP, prompts y skills de agente.'],
    hi: ['Collective AI Tools के बारे में | ओपन-सोर्स AI टूल्स डायरेक्टरी', 'Collective AI Tools ओपन-सोर्स, समुदाय द्वारा चुनी गई डायरेक्टरी है: AI टूल्स, MCP सर्वर, प्रॉम्प्ट्स और एजेंट स्किल्स।'],
    zh: ['关于 Collective AI Tools | 开源 AI 工具目录', 'Collective AI Tools 是由社区精选的开源目录：AI 工具、MCP 服务器、提示词与智能体技能。'],
    ja: ['Collective AI Tools について | オープンソース AI ツールディレクトリ', 'Collective AI Tools はコミュニティが厳選するオープンソースのディレクトリです。AI ツール、MCP サーバー、プロンプト、エージェントスキル。'],
  },
  '/faq': {
    es: ['Preguntas frecuentes | Collective AI Tools', 'Respuestas sobre Collective AI Tools: qué lista, servidores MCP, cómo enviar una herramienta, la clasificación y la licencia abierta.'],
    hi: ['अक्सर पूछे जाने वाले प्रश्न | Collective AI Tools', 'Collective AI Tools के बारे में जवाब: क्या सूचीबद्ध है, MCP सर्वर, टूल कैसे सबमिट करें, लीडरबोर्ड और ओपन-सोर्स लाइसेंस।'],
    zh: ['常见问题 | Collective AI Tools', '关于 Collective AI Tools 的解答：收录内容、MCP 服务器、如何提交工具、排行榜与开源许可。'],
    ja: ['よくある質問 | Collective AI Tools', 'Collective AI Tools についての回答：掲載内容、MCP サーバー、投稿方法、ランキング、オープンソースライセンス。'],
  },
  '/agents': {
    es: ['Para agentes — Servidor MCP y API de Collective | Collective AI Tools', 'Conecta Claude, Cursor o Codex al índice de Collective AI Tools por MCP: busca herramientas con precios verificados, compáralas y encuentra servidores MCP, prompts y skills. Solo lectura, sin autenticación, cita la ficha.'],
    hi: ['एजेंटों के लिए — Collective MCP सर्वर और API | Collective AI Tools', 'Claude, Cursor या Codex को MCP से Collective AI Tools सूचकांक से जोड़ें: जांची प्राइसिंग वाले टूल्स खोजें, तुलना करें, MCP सर्वर, प्रॉम्प्ट्स और स्किल्स खोजें। केवल पढ़ने योग्य, बिना लॉगिन, लिस्टिंग उद्धृत करें।'],
    zh: ['面向智能体 — Collective MCP 服务器与 API | Collective AI Tools', '通过 MCP 将 Claude、Cursor 或 Codex 连接到 Collective AI Tools 索引：搜索定价已核查的工具、比较工具、查找 MCP 服务器、提示词与技能。只读、无需认证、引用条目。'],
    ja: ['エージェント向け — Collective MCP サーバー＆API | Collective AI Tools', 'Claude、Cursor、Codex を MCP で Collective AI Tools インデックスに接続。料金確認済みツールの検索・比較、MCP サーバー、プロンプト、スキルの発見。読み取り専用、認証不要、掲載を引用。'],
  },
  '/badge': {
    es: ['Obtén tu insignia | Collective AI Tools', 'Reclama una insignia «Destacado en Collective AI Tools» para tu herramienta o servidor MCP, más un widget de mejores herramientas para blogs.'],
    hi: ['अपना बैज पाएं | Collective AI Tools', 'अपने टूल या MCP सर्वर के लिए Featured on Collective AI Tools बैज पाएं, साथ ही ब्लॉग के लिए Top Tools विजेट।'],
    zh: ['获取徽章 | Collective AI Tools', '为你的工具或 MCP 服务器领取「Featured on Collective AI Tools」徽章，还有面向博客的热门工具小部件。'],
    ja: ['バッジを取得 | Collective AI Tools', 'ツールや MCP サーバー向け Featured on Collective AI Tools バッジと、ブログ用 Top Tools ウィジェット。'],
  },
  '/submit': {
    es: ['Enviar una herramienta | Collective AI Tools', 'Envía tu herramienta de IA o servidor MCP al índice abierto.'],
    hi: ['टूल सबमिट करें | Collective AI Tools', 'अपना AI टूल या MCP सर्वर खुले सूचकांक में सबमिट करें।'],
    zh: ['提交工具 | Collective AI Tools', '将你的 AI 工具或 MCP 服务器提交到开放索引。'],
    ja: ['ツールを投稿 | Collective AI Tools', 'AI ツールや MCP サーバーをオープンインデックスに投稿。'],
  },
};
export const pageMeta = (locale, path) => PAGE_META[path]?.[locale];

// About page localized content (PAGES names/descriptions reuse PAGE_META-ish copy).
export const ABOUT_I18N = {
  es: {
    title: 'Acerca de Collective AI Tools',
    lead: 'Collective AI Tools es el índice abierto de herramientas de IA y servidores MCP: un directorio de código abierto, curado por la comunidad, para desarrolladores, investigadores y entusiastas. Las etiquetas de precios se verifican durante la revisión, la posición nunca está a la venta y cualquiera puede aportar fichas a una base de código con licencia MIT.',
    featuresHeading: 'Qué puedes hacer aquí', openSourceHeading: 'Código abierto y comunidad',
    openSource: ['El código fuente es público en GitHub y se publica con licencia MIT.', 'Las herramientas nuevas pueden enviarse en el sitio o proponerse como pull requests a la lista README del repositorio. Las guías de contribución explican el formato.', 'Las novedades del proyecto y las herramientas recién enviadas se comparten en el canal de Telegram.'],
    pages: { '/tools': ['Directorio de herramientas de IA', 'Explora herramientas de IA por categoría y nivel de precio. Curado por la comunidad, precios verificados, sin pagar por posición.'], '/mcp-catalog': ['Catálogo MCP', 'Servidores y clientes del Model Context Protocol para Claude, Cursor, Codex y otros agentes de IA, con autores, categorías y estrellas de GitHub.'], '/prompts': ['Biblioteca de prompts', 'Prompts de la comunidad para código, escritura y productividad que pueden valorarse y compartirse.'], '/skills': ['Mercado de skills', 'Skills de agente para herramientas de programación con IA y flujos de desarrollo.'], '/trending': ['Repos, modelos y datasets en tendencia', 'Repositorios de IA en tendencia diaria en GitHub, más modelos y datasets de Hugging Face por puntuación, descargas y me gusta.'], '/leaderboard': ['Clasificación', 'Herramientas de IA ordenadas por votos de la comunidad con sesión iniciada. Sin pagar por posición y totales ocultos a propósito.'], '/agents': ['Para agentes (servidor MCP y API)', 'Conecta Claude, Cursor o Codex al índice por MCP en collectiveai.tools/mcp: busca herramientas con precios verificados, compáralas y encuentra servidores MCP, prompts y skills. Solo lectura, sin autenticación, cita la ficha.'] },
  },
  hi: {
    title: 'Collective AI Tools के बारे में',
    lead: 'Collective AI Tools AI टूल्स और MCP सर्वरों का खुला सूचकांक है: डेवलपर्स, शोधकर्ताओं और उत्साही लोगों के लिए एक ओपन-सोर्स, समुदाय द्वारा चुनी गई डायरेक्टरी। समीक्षा के दौरान प्राइसिंग टैग जांचे जाते हैं, रैंक कभी बिक्री के लिए नहीं होती, और कोई भी MIT-लाइसेंस प्राप्त कोडबेस में लिस्टिंग का योगदान दे सकता है।',
    featuresHeading: 'यहाँ क्या-क्या उपलब्ध है', openSourceHeading: 'ओपन सोर्स और समुदाय',
    openSource: ['सोर्स कोड GitHub पर सार्वजनिक है और MIT लाइसेंस के तहत जारी है।', 'नए टूल्स साइट पर सबमिट किए जा सकते हैं या रिपॉज़िटरी की README सूची में पुल रिक्वेस्ट के रूप में प्रस्तावित किए जा सकते हैं। योगदान दिशानिर्देश प्रारूप समझाते हैं।', 'प्रोजेक्ट अपडेट और नए सबमिट किए गए टूल्स Telegram चैनल में साझा किए जाते हैं।'],
    pages: { '/tools': ['AI टूल्स डायरेक्टरी', 'श्रेणी और प्राइसिंग स्तर के अनुसार AI टूल्स देखें। समुदाय द्वारा चुना गया, प्राइसिंग जांची गई, रैंक के लिए भुगतान नहीं।'], '/mcp-catalog': ['MCP कैटलॉग', 'Claude, Cursor, Codex और अन्य AI एजेंटों के लिए Model Context Protocol सर्वर और क्लाइंट, लेखकों, श्रेणियों और GitHub स्टार्स के साथ।'], '/prompts': ['प्रॉम्प्ट्स लाइब्रेरी', 'कोडिंग, लेखन और उत्पादकता के समुदाय प्रॉम्प्ट्स जिन्हें रेट और साझा किया जा सकता है।'], '/skills': ['स्किल्स मार्केटप्लेस', 'AI कोडिंग टूल्स और विकास वर्कफ़्लो के लिए एजेंट स्किल्स।'], '/trending': ['ट्रेंडिंग रिपो, मॉडल और डेटासेट', 'GitHub पर रोज़ ट्रेंडिंग AI रिपॉज़िटरी, साथ ही Hugging Face मॉडल और डेटासेट।'], '/leaderboard': ['लीडरबोर्ड', 'लॉग इन समुदाय वोटों से क्रमबद्ध AI टूल्स। रैंक के लिए भुगतान नहीं, वोट कुल जानबूझकर छिपाए गए।'], '/agents': ['एजेंटों के लिए (MCP सर्वर और API)', 'Claude, Cursor या Codex को collectiveai.tools/mcp पर MCP से सूचकांक से जोड़ें: जांची प्राइसिंग वाले टूल्स खोजें, तुलना करें, MCP सर्वर, प्रॉम्प्ट्स और स्किल्स खोजें। केवल पढ़ने योग्य, बिना लॉगिन, लिस्टिंग उद्धृत करें।'] },
  },
  zh: {
    title: '关于 Collective AI Tools',
    lead: 'Collective AI Tools 是 AI 工具与 MCP 服务器的开放索引：一个由社区精选、开源的目录，面向开发者、研究人员和爱好者。定价标签会在审核时核查，排名永不出售，任何人都可以为这个采用 MIT 许可证的代码库贡献条目。',
    featuresHeading: '你可以在这里做什么', openSourceHeading: '开源与社区',
    openSource: ['源代码在 GitHub 上公开，采用 MIT 许可证发布。', '新工具可以在站内提交，也可以向仓库 README 列表提交拉取请求。贡献指南说明了格式。', '项目动态与新提交的工具会在 Telegram 频道分享。'],
    pages: { '/tools': ['AI 工具目录', '按分类与定价等级浏览 AI 工具。社区精选、定价已核查、排名不出售。'], '/mcp-catalog': ['MCP 目录', '面向 Claude、Cursor、Codex 等 AI 智能体的 Model Context Protocol 服务器与客户端，含作者、分类与 GitHub 星标。'], '/prompts': ['提示词库', '可评分与分享的社区提示词，用于编程、写作与效率。'], '/skills': ['技能市场', '适用于 AI 编程工具与开发工作流的智能体技能。'], '/trending': ['热门仓库、模型与数据集', 'GitHub 每日热门 AI 仓库，以及 Hugging Face 模型与数据集。'], '/leaderboard': ['排行榜', '按登录社区投票排序的 AI 工具。排名不出售，票数特意不公开。'], '/agents': ['面向智能体 (MCP 服务器与 API)', '通过 collectiveai.tools/mcp 用 MCP 连接 Claude、Cursor 或 Codex：搜索定价已核查的工具、比较工具、查找 MCP 服务器、提示词与技能。只读、无需认证、引用条目。'] },
  },
  ja: {
    title: 'Collective AI Tools について',
    lead: 'Collective AI Tools は、AI ツールと MCP サーバーのオープンなインデックスです。開発者、研究者、愛好家のための、コミュニティが厳選するオープンソースのディレクトリで、料金タグはレビュー時に確認され、順位が販売されることは決してありません。MIT ライセンスのコードベースに、誰でも掲載情報を寄稿できます。',
    featuresHeading: 'ここでできること', openSourceHeading: 'オープンソースとコミュニティ',
    openSource: ['ソースコードは GitHub で公開され、MIT ライセンスで提供されています。', '新しいツールはサイトで投稿するか、リポジトリの README リストへのプルリクエストで提案できます。形式は貢献ガイドラインにあります。', 'プロジェクトの更新と新規投稿ツールは Telegram チャンネルで共有されます。'],
    pages: { '/tools': ['AI ツールディレクトリ', 'カテゴリと料金プランで AI ツールを閲覧。コミュニティ厳選、料金確認済み、順位は売りません。'], '/mcp-catalog': ['MCP カタログ', 'Claude、Cursor、Codex などの AI エージェント向け Model Context Protocol サーバーとクライアント。作者、カテゴリ、GitHub スター付き。'], '/prompts': ['プロンプト集', '評価・共有できる、コーディング・ライティング・生産性向けコミュニティプロンプト。'], '/skills': ['スキル市場', 'AI コーディングツールと開発ワークフローのためのエージェントスキル。'], '/trending': ['トレンドリポジトリ・モデル・データセット', 'GitHub の日次トレンド AI リポジトリと Hugging Face モデル＆データセット。'], '/leaderboard': ['ランキング', 'ログインしたコミュニティの投票で並ぶ AI ツール。順位は売らず、票数は意図的に非公開。'], '/agents': ['エージェント向け (MCP サーバー＆API)', 'collectiveai.tools/mcp で Claude、Cursor、Codex を MCP 接続。料金確認済みツールの検索・比較、MCP サーバー、プロンプト、スキルの発見。読み取り専用、認証不要、掲載を引用。'] },
  },
};

// FAQ localized (same 11 items/order as site-content FAQ_ITEMS).
export const FAQ_I18N = {
  es: { title: 'Preguntas frecuentes', items: [
    ['¿Qué es Collective AI Tools?', 'Collective AI Tools es el índice abierto de herramientas de IA y servidores MCP. Es un directorio de código abierto curado por la comunidad que reúne herramientas, servidores MCP, prompts, skills para agentes y repositorios en tendencia de GitHub en un solo lugar con buscador, para personas y agentes de IA.'],
    ['¿Qué puedo encontrar en Collective AI Tools?', 'Puedes explorar el directorio de herramientas de IA por categoría, explorar el catálogo MCP, leer y compartir prompts en la biblioteca de prompts, descubrir skills para agentes en herramientas de programación con IA, seguir repositorios de IA en tendencia en GitHub y votar a favor o en contra de herramientas en la clasificación.'],
    ['¿Qué es un servidor MCP y qué es el catálogo MCP?', 'El Model Context Protocol (MCP) es un protocolo abierto que permite a las aplicaciones de IA conectarse a herramientas y fuentes de datos externas. Un servidor MCP expone esas capacidades a un cliente de IA. El catálogo MCP de este sitio lista servidores MCP que puedes explorar y buscar.'],
    ['¿Qué significa precios verificados?', 'Cada ficha declara un nivel de precio como Gratis, Freemium, De pago o Código abierto. Los revisores comprueban esa etiqueta con el producto real antes de fusionar la ficha, para que una herramienta con plan de pago no se etiquete como gratis. Los precios pueden cambiar tras la revisión, así que confirma los planes actuales con el proveedor.'],
    ['¿Puede una herramienta pagar por una posición más alta?', 'No. Collective AI Tools no vende posición, votos ni estado verificado. El orden de la clasificación viene de los votos de la comunidad con sesión iniciada, y cualquier patrocinio futuro iría etiquetado y separado de la clasificación.'],
    ['¿Cómo se curan las herramientas?', 'Las fichas las aporta la comunidad. Una contribución necesita un enlace directo a la herramienta, una descripción concisa de una frase y una etiqueta de precio como gratis, freemium, de pago o código abierto. Comprueba siempre los planes y detalles actuales con el proveedor.'],
    ['¿Cómo envío una herramienta?', 'Usa la página de envío en https://collectiveai.tools/submit, que requiere una cuenta. También puedes abrir un pull request que añada la herramienta a la lista README en GitHub; las guías de contribución describen el formato.'],
    ['¿Collective AI Tools es de código abierto?', 'Sí. El código fuente es público en GitHub en https://github.com/hanishrao/collective-ai-tools y se publica con licencia MIT. Explorar las páginas públicas no requiere cuenta.'],
    ['¿Cómo funciona la clasificación?', 'Las personas con sesión iniciada votan cada herramienta a favor o en contra, un voto por cuenta, y pueden cambiarlo o retirarlo en cualquier momento. Las herramientas se ordenan por votos netos, con las visitas registradas a la ficha desempatando. Las puntuaciones no se muestran, así la clasificación refleja a la comunidad y no un número que perseguir.'],
    ['¿Qué hay en la página de Tendencias?', 'La página de Tendencias lista repositorios de IA en tendencia en GitHub, cada uno enlazando a su repositorio, además de modelos y datasets de Hugging Face.'],
    ['¿Hay una API o una versión legible por máquinas del sitio?', 'Los agentes pueden usar los mismos datos públicos que el sitio web: JSON de solo lectura en /api/ai-tools, /api/mcp, /api/prompts, /api/skills, /api/trending-repos, /api/ai-tools/leaderboard, /api/filters y /api/stats. Estos endpoints no son una API versionada, así que mantén tasas de petición modestas y cita la página de la ficha. Hay un resumen en texto plano en /llms.txt, una lista más completa en /llms-full.txt y datos legibles por máquinas en /ai-data.json.'],
  ] },
  hi: { title: 'अक्सर पूछे जाने वाले प्रश्न', items: [
    ['Collective AI Tools क्या है?', 'Collective AI Tools AI टूल्स और MCP सर्वरों का खुला सूचकांक है। यह ओपन-सोर्स, समुदाय द्वारा चुनी गई डायरेक्टरी है जो टूल्स, MCP सर्वरों, प्रॉम्प्ट्स, एजेंट स्किल्स और ट्रेंडिंग GitHub रिपॉज़िटरी को लोगों और AI एजेंटों के लिए एक ही खोज योग्य स्थान पर लाती है।'],
    ['आपको Collective AI Tools पर क्या मिल सकता है?', 'आप श्रेणी के अनुसार AI टूल्स डायरेक्टरी ब्राउज़ कर सकते हैं, MCP कैटलॉग देख सकते हैं, प्रॉम्प्ट्स लाइब्रेरी में प्रॉम्प्ट पढ़ और साझा कर सकते हैं, AI कोडिंग टूल्स के लिए एजेंट स्किल्स खोज सकते हैं, GitHub पर ट्रेंडिंग AI रिपॉज़िटरी फ़ॉलो कर सकते हैं और लीडरबोर्ड पर टूल्स को अपवोट या डाउनवोट कर सकते हैं।'],
    ['MCP सर्वर क्या है और MCP कैटलॉग क्या है?', 'Model Context Protocol (MCP) एक खुला प्रोटोकॉल है जो AI एप्लिकेशन को बाहरी टूल्स और डेटा स्रोतों से जोड़ता है। MCP सर्वर ये क्षमताएं AI क्लाइंट को देता है। इस साइट का MCP कैटलॉग ऐसे MCP सर्वरों की सूची है जिन्हें आप देख और खोज सकते हैं।'],
    ['प्राइसिंग जांची गई का मतलब क्या है?', 'हर लिस्टिंग मुफ़्त, Freemium, Paid या Open Source जैसा प्राइसिंग स्तर घोषित करती है। मर्ज से पहले समीक्षक उस टैग को असली प्रोडक्ट से जांचते हैं, ताकि पेड प्लान वाला टूल मुफ़्त न कहलाए। समीक्षा के बाद प्राइसिंग बदल सकती है, इसलिए वर्तमान प्लान प्रदाता से पुष्टि करें।'],
    ['क्या कोई टूल ऊंची रैंक के लिए भुगतान कर सकता है?', 'नहीं। Collective AI Tools रैंक, वोट या सत्यापित स्थिति नहीं बेचता। लीडरबोर्ड क्रम लॉग इन समुदाय वोटों से आता है, और भविष्य का कोई प्रायोजन लेबल के साथ रैंकिंग से अलग रखा जाएगा।'],
    ['टूल्स कैसे चुने जाते हैं?', 'लिस्टिंग समुदाय द्वारा योगदान की जाती हैं। योगदान के लिए टूल का सीधा लिंक, एक वाक्य का संक्षिप्त विवरण और मुफ़्त, freemium, paid या open source जैसा प्राइसिंग टैग चाहिए। वर्तमान प्लान और विवरण हमेशा प्रदाता से जांचें।'],
    ['मैं टूल कैसे सबमिट करूं?', 'https://collectiveai.tools/submit पर सबमिट पेज का उपयोग करें, जिसके लिए खाता चाहिए। आप GitHub पर README सूची में टूल जोड़ने वाला पुल रिक्वेस्ट भी खोल सकते हैं; योगदान दिशानिर्देश प्रारूप बताते हैं।'],
    ['क्या Collective AI Tools ओपन सोर्स है?', 'हाँ। सोर्स कोड https://github.com/hanishrao/collective-ai-tools पर GitHub पर सार्वजनिक है और MIT लाइसेंस के तहत जारी है। सार्वजनिक पेज देखने के लिए खाता नहीं चाहिए।'],
    ['लीडरबोर्ड कैसे काम करता है?', 'लॉग इन उपयोगकर्ता हर टूल को अपवोट या डाउनवोट करते हैं, प्रति खाता एक वोट, और कभी भी बदल या हटा सकते हैं। टूल्स शुद्ध वोटों से क्रमबद्ध होते हैं, टूल-पेज व्यू बराबरी तोड़ते हैं। स्कोर नहीं दिखाए जाते, ताकि रैंकिंग किसी संख्या के पीछे भागने के बजाय समुदाय को दर्शाए।'],
    ['ट्रेंडिंग पेज पर क्या है?', 'ट्रेंडिंग पेज GitHub पर ट्रेंडिंग AI रिपॉज़िटरी सूचीबद्ध करता है, हर एक अपने रिपॉज़िटरी से जुड़ा, साथ ही Hugging Face मॉडल और डेटासेट।'],
    ['क्या API या साइट का मशीन-पठनीय संस्करण है?', 'एजेंट वही सार्वजनिक डेटा उपयोग कर सकते हैं जो वेबसाइट करती है: /api/ai-tools, /api/mcp, /api/prompts, /api/skills, /api/trending-repos, /api/ai-tools/leaderboard, /api/filters और /api/stats पर केवल-पढ़ने योग्य JSON। ये एंडपॉइंट वर्शन वाली API नहीं हैं, इसलिए अनुरोध दर संयमित रखें और लिस्टिंग पेज उद्धृत करें। सादा-पाठ सारांश /llms.txt पर, fuller सूची /llms-full.txt पर और मशीन-पठनीय तथ्य /ai-data.json पर हैं।'],
  ] },
  zh: { title: '常见问题', items: [
    ['什么是 Collective AI Tools？', 'Collective AI Tools 是 AI 工具与 MCP 服务器的开放索引。它是一个由社区精选的开源目录，将工具、MCP 服务器、提示词、智能体技能和 GitHub 热门仓库汇集到一个可搜索的地方，供用户和 AI 智能体使用。'],
    ['在 Collective AI Tools 上能找到什么？', '你可以按类别浏览 AI 工具目录、探索 MCP 目录、在提示词库中阅读和分享提示词、发现适用于 AI 编程工具的智能体技能、关注 GitHub 上的热门 AI 仓库，并在排行榜上为工具投赞成票或反对票。'],
    ['什么是 MCP 服务器，什么是 MCP 目录？', 'Model Context Protocol（MCP）是一种开放协议，让 AI 应用连接外部工具与数据源。MCP 服务器向 AI 客户端提供这些能力。本站的 MCP 目录列出了可浏览与搜索的 MCP 服务器。'],
    ['“定价已核查”是什么意思？', '每个条目都会声明定价等级，如免费、免费增值、付费或开源。合并前审核者会对照真实产品核查该标签，避免有付费方案的工具被标为免费。审核后定价仍可能变化，请向服务商确认当前方案。'],
    ['工具可以付费获得更高排名吗？', '不可以。Collective AI Tools 不出售排名、票数或验证状态。排行榜顺序来自登录社区的投票，未来任何赞助都会明确标注并与排名分离。'],
    ['工具如何精选？', '条目由社区贡献。贡献需要工具的直接链接、一句简洁描述，以及免费、免费增值、付费或开源等定价标签。请始终向服务商核对当前方案与详情。'],
    ['如何提交工具？', '使用 https://collectiveai.tools/submit 的提交页面，需要账号。你也可以提交拉取请求，将工具加入 GitHub 上的 README 列表；贡献指南说明了格式。'],
    ['Collective AI Tools 是开源的吗？', '是的。源代码在 GitHub 上公开：https://github.com/hanishrao/collective-ai-tools，采用 MIT 许可证。浏览公开页面无需账号。'],
    ['排行榜如何运作？', '登录用户对每个工具投赞成或反对票，每账号一票，可随时更改或撤销。工具按净票数排序，条目页浏览量用于打破平局。分数不公开，让排名反映社区而非追逐的数字。'],
    ['热门页面有什么？', '热门页面列出 GitHub 上的热门 AI 仓库（每个链接到其仓库），以及 Hugging Face 模型与数据集。'],
    ['有 API 或机器可读版本吗？', '智能体可以使用与网站相同的公开数据：/api/ai-tools、/api/mcp、/api/prompts、/api/skills、/api/trending-repos、/api/ai-tools/leaderboard、/api/filters 与 /api/stats 的只读 JSON。这些接口不是版本化 API，请保持适度请求频率并引用条目页面。纯文本摘要在 /llms.txt，更完整的列表在 /llms-full.txt，机器可读信息在 /ai-data.json。'],
  ] },
  ja: { title: 'よくある質問', items: [
    ['Collective AI Tools とは？', 'Collective AI Tools は、AI ツールと MCP サーバーのオープンなインデックスです。コミュニティが厳選するオープンソースのディレクトリとして、ツール、MCP サーバー、プロンプト、エージェントスキル、GitHub のトレンドリポジトリを、人と AI エージェントの双方が検索できる一か所に集めています。'],
    ['Collective AI Tools では何が見つかりますか？', 'カテゴリ別に AI ツールディレクトリを閲覧し、MCP カタログを探索し、プロンプトライブラリでプロンプトを読んで共有し、AI コーディングツール向けのエージェントスキルを発見し、GitHub のトレンド AI リポジトリを追い、リーダーボードでツールに賛成・反対投票できます。'],
    ['MCP サーバーとは？MCP カタログとは？', 'Model Context Protocol（MCP）は、AI アプリケーションが外部ツールやデータソースに接続できるオープンなプロトコルです。MCP サーバーはその機能を AI クライアントに提供します。このサイトの MCP カタログは、閲覧・検索できる MCP サーバーの一覧です。'],
    ['「料金確認済み」とは？', '各掲載は無料・フリーミアム・有料・オープンソースなどの料金プランを申告します。マージ前にレビュアーが実際の製品と照合するので、有料プランのあるツールが無料と表示されることはありません。レビュー後に料金が変わる場合もあるため、現在のプランは提供元で確認してください。'],
    ['ツールはお金を払って順位を上げられますか？', 'いいえ。Collective AI Tools は順位・票・確認済みステータスを販売しません。ランキング順はログインしたコミュニティの投票で決まり、将来のスポンサーシップは表示され、ランキングとは分離されます。'],
    ['ツールはどう厳選されますか？', '掲載はコミュニティの貢献です。ツールへの直接リンク、一文の簡潔な説明、無料・フリーミアム・有料・オープンソースなどの料金タグが必要です。現在のプランと詳細は必ず提供元で確認してください。'],
    ['ツールを投稿するには？', 'アカウントが必要な https://collectiveai.tools/submit の投稿ページを使ってください。GitHub の README リストにツールを追加するプルリクエストも可能です。形式は貢献ガイドラインにあります。'],
    ['Collective AI Tools はオープンソースですか？', 'はい。ソースコードは https://github.com/hanishrao/collective-ai-tools で公開され、MIT ライセンスです。公開ページの閲覧にアカウントは不要です。'],
    ['ランキングはどう機能しますか？', 'ログインしたユーザーが各ツールに賛成・反対投票します。1アカウント1票で、いつでも変更・取り消しできます。ツールは純票数で並び、掲載ページの閲覧数が同点時の判定に使われます。スコアは表示されず、ランキングは追いかける数字ではなくコミュニティを反映します。'],
    ['トレンドページには何がありますか？', 'トレンドページは GitHub のトレンド AI リポジトリ（各リポジトリへリンク）と、Hugging Face のモデル＆データセットを掲載します。'],
    ['API や機械可読版はありますか？', 'エージェントはウェブサイトと同じ公開データを使えます。/api/ai-tools、/api/mcp、/api/prompts、/api/skills、/api/trending-repos、/api/ai-tools/leaderboard、/api/filters、/api/stats の読み取り専用 JSON です。これらはバージョン付き API ではないため、リクエスト頻度は控えめにし、掲載ページを引用してください。プレーンテキスト要約は /llms.txt、より詳しい一覧は /llms-full.txt、機械可読情報は /ai-data.json にあります。'],
  ] },
};
