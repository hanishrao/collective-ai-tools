/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import { useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import Navigation from './components/Navigation';
import Footer from './components/Footer';
import ErrorBoundary from './components/ErrorBoundary';
import BackToTop from './components/BackToTop';
import DiscoverPage from './components/discover/DiscoverPage';
import FavoritesNotice from './components/FavoritesNotice';
import PwaManager from './components/pwa/PwaManager';
import CatLoading from './components/pwa/CatLoading';
import { capturePageview } from './lib/analytics';
import { useLocale } from './lib/i18n';

// Route components are code-split so the landing bundle stays small —
// only the shell + DiscoverPage load up front; everything else on demand.
const ExternalTools = lazy(() => import('./components/ExternalTools'));
const ToolDetail = lazy(() => import('./components/ToolDetail'));
const Leaderboard = lazy(() => import('./components/Leaderboard'));
const SharedCollection = lazy(() => import('./components/SharedCollection'));
const UserDashboard = lazy(() => import('./components/UserDashboard'));
const MCPCatalog = lazy(() => import('./components/MCPCatalog'));
const MCPServerDetail = lazy(() => import('./components/MCPServerDetail'));
const Login = lazy(() => import('./components/Login'));
const Register = lazy(() => import('./components/Register'));
const SubmitTool = lazy(() => import('./components/SubmitTool'));
const AdminGuard = lazy(() => import('./components/AdminGuard'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
const AdminOverview = lazy(() => import('./components/admin/AdminOverview'));
const SubmissionList = lazy(() => import('./components/admin/SubmissionList'));
const AdminListings = lazy(() => import('./components/admin/AdminListings'));
const AdminUsers = lazy(() => import('./components/admin/AdminUsers'));
const AdminPrompts = lazy(() => import('./components/admin/AdminPrompts'));
const AdminMCPServers = lazy(() => import('./components/admin/resources/AdminMCPServers'));
const AdminMCPClients = lazy(() => import('./components/admin/resources/AdminMCPClients'));
const AdminAITools = lazy(() => import('./components/admin/resources/AdminAITools'));
const AdminCategories = lazy(() => import('./components/admin/resources/AdminCategories'));
const AdminTiers = lazy(() => import('./components/admin/resources/AdminTiers'));
const AdminLanguages = lazy(() => import('./components/admin/resources/AdminLanguages'));
const AdminSkills = lazy(() => import('./components/admin/AdminSkills'));
const ComparisonPage = lazy(() => import('./components/ComparisonPage'));
const TrendingPage = lazy(() => import('./components/TrendingPage'));
const CommunityPromptsPage = lazy(() => import('./components/CommunityPromptsPage'));
const SkillsMarketplace = lazy(() => import('./components/SkillsMarketplace'));
const AboutPage = lazy(() => import('./components/AboutPage'));
const FaqPage = lazy(() => import('./components/FaqPage'));
const AgentsPage = lazy(() => import('./components/AgentsPage'));
const BadgePage = lazy(() => import('./components/badge/BadgePage'));
const BlogIndexPage = lazy(() => import('./components/BlogPage').then(m => ({ default: m.BlogIndexPage })));
const BlogPostPage = lazy(() => import('./components/BlogPage').then(m => ({ default: m.BlogPostPage })));
const TermsPage = lazy(() => import('./components/InfoPages').then(m => ({ default: m.TermsPage })));
const PrivacyPage = lazy(() => import('./components/InfoPages').then(m => ({ default: m.PrivacyPage })));
const SponsorPage = lazy(() => import('./components/InfoPages').then(m => ({ default: m.SponsorPage })));


function RouteFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <CatLoading label="Loading page" />
    </div>
  );
}

const notFoundLinkClass =
  'inline-flex items-center justify-center rounded-md px-4 py-2.5 text-sm font-bold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#fbf8ef] dark:focus-visible:ring-offset-[#100e0a]';

function NotFound() {
  const { t } = useLocale();
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-16 text-center sm:py-24">
      <span className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-xl bg-zinc-950 shadow-[4px_4px_0_#ffb020] dark:bg-amber-400 dark:shadow-[4px_4px_0_rgb(255_255_255/0.35)]">
        <img src="/mascot/cat.svg" alt="" width={96} height={96} className="h-full w-full object-contain p-1 [image-rendering:pixelated]" />
      </span>
      <p className="pixel-label mt-8 text-[11px] font-black text-amber-700 dark:text-amber-300">Error 404</p>
      <h1 className="mt-3 text-4xl font-black tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-5xl">
        {t('notFoundTitle')}
      </h1>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
        {t('notFoundText')}
      </p>
      <nav aria-label="Popular pages" className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className={`${notFoundLinkClass} bg-zinc-950 text-amber-300 shadow-[3px_3px_0_#ffb020] hover:bg-zinc-900 dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)] dark:hover:bg-amber-300`}
        >
          {t('home')}
        </Link>
        <Link
          to="/tools"
          className={`${notFoundLinkClass} border border-black/15 bg-white text-zinc-800 hover:border-amber-500 hover:bg-amber-50 hover:text-zinc-950 dark:border-white/15 dark:bg-[#14120e] dark:text-zinc-100 dark:hover:border-amber-400 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50`}
        >
          {t('tools')}
        </Link>
        <Link
          to="/mcp-catalog"
          className={`${notFoundLinkClass} border border-black/15 bg-white text-zinc-800 hover:border-amber-500 hover:bg-amber-50 hover:text-zinc-950 dark:border-white/15 dark:bg-[#14120e] dark:text-zinc-100 dark:hover:border-amber-400 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50`}
        >
          MCP
        </Link>
      </nav>
    </section>
  );
}

function AdminSettingsPlaceholder() {
  return (
    <section className="max-w-2xl rounded-xl border border-black/10 bg-white p-6 shadow-[3px_3px_0_rgb(23_19_10/0.06)] dark:border-white/10 dark:bg-[#14120e] dark:shadow-[3px_3px_0_rgb(255_176_32/0.14)] sm:p-8">
      <p className="pixel-label text-[11px] font-black text-amber-700 dark:text-amber-300">Admin</p>
      <h1 className="mt-2 text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">Settings</h1>
      <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        Settings coming soon... Nothing here can be changed yet, and no existing admin options have moved.
      </p>
      <Link
        to="/admin"
        className="mt-6 inline-flex items-center justify-center rounded-md bg-zinc-950 px-4 py-2.5 text-sm font-bold text-amber-300 shadow-[2px_2px_0_#ffb020] transition-colors hover:bg-zinc-900 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[2px_2px_0_rgb(255_255_255/0.35)] dark:hover:bg-amber-300 dark:focus-visible:ring-offset-[#14120e]"
      >
        Back to overview
      </Link>
    </section>
  );
}

function HydrationReady() {
  useEffect(() => {
    document.getElementById('root')?.setAttribute('data-hydrated', 'true');
  }, []);
  return null;
}

function App() {
  const location = useLocation();
  useEffect(() => {
    // Initialize theme from saved preference or system setting.
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.body.dataset.theme = savedTheme || (prefersDark ? 'dark' : 'light');
  }, []);

  // Cookieless analytics: record a pageview on every route change.
  // This lazily loads posthog-js after first paint, off the critical path.
  useEffect(() => {
    if (!location.pathname.startsWith('/collections/shared/') && !location.pathname.startsWith('/dashboard')) capturePageview(location.pathname);
  }, [location.pathname]);

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#fbf8ef] text-zinc-950 dark:bg-[#100e0a] dark:text-zinc-50 flex flex-col">
        <Navigation currentPath={location.pathname} />
        <FavoritesNotice />
        <main className="flex-1">
          <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route index element={<DiscoverPage />} />
            <Route path="tools" element={<ExternalTools />} />
            <Route path="tools/:toolId" element={<ToolDetail />} />
            <Route path="leaderboard" element={<Leaderboard />} />
            <Route path="collections/shared/:token" element={<SharedCollection />} />
            <Route path="dashboard" element={<UserDashboard />} />
          <Route path="/trending" element={<TrendingPage />} />
          <Route path="/skills" element={<SkillsMarketplace />} />
          <Route path="/prompts" element={<CommunityPromptsPage />} />
            <Route path="mcp-catalog" element={<MCPCatalog />} />
            <Route path="prompt-studio" element={<Navigate to="/prompts" replace />} />
            <Route path="compare/:comparisonId" element={<ComparisonPage />} />

            <Route path="mcp-catalog/:serverId" element={<MCPServerDetail />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="submit" element={<SubmitTool />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="faq" element={<FaqPage />} />
            <Route path="agents" element={<AgentsPage />} />
            <Route path="badge" element={<BadgePage />} />
            <Route path="blog" element={<BlogIndexPage />} />
            <Route path="blog/:slug" element={<BlogPostPage />} />
            <Route path="terms" element={<TermsPage />} />
            <Route path="privacy" element={<PrivacyPage />} />
            <Route path="sponsor" element={<SponsorPage />} />
            
            {/* Admin Routes */}
            <Route path="admin" element={<AdminGuard />}>
              <Route element={<AdminDashboard />}>
                <Route index element={<AdminOverview />} />
                <Route path="submissions" element={<SubmissionList />} />
                <Route path="listings" element={<AdminListings />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="prompts" element={<AdminPrompts />} />
                <Route path="resources/mcp-servers" element={<AdminMCPServers />} />
                <Route path="resources/mcp-clients" element={<AdminMCPClients />} />
                <Route path="resources/ai-tools" element={<AdminAITools />} />
                <Route path="resources/categories" element={<AdminCategories />} />
                <Route path="resources/tiers" element={<AdminTiers />} />
                <Route path="resources/languages" element={<AdminLanguages />} />
                <Route path="skills" element={<AdminSkills />} />
                <Route path="settings" element={<AdminSettingsPlaceholder />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
          <HydrationReady />
          </Suspense>
        </main>
        <Footer />
        <BackToTop />
        <PwaManager />
      </div>
    </ErrorBoundary>
  );
}

export default App;
