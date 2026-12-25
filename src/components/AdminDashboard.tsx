import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  Users,
  Database,
  LayoutDashboard,
  MessageSquare,
  FileText,
  Settings,
  Puzzle,
  List,
  Menu,
  X,
  LogOut
} from 'lucide-react';
import { cn } from '@/lib/utils'; // Assuming you have a utils file, usually standard in shadcn-like setups
import { useAuth } from '../context/AuthContext';

export default function AdminDashboard() {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { user, logout } = useAuth();

  const navItems = [
    {
      path: '/admin',
      label: 'Overview',
      icon: LayoutDashboard,
      exact: true
    },
    {
      path: '/admin/submissions',
      label: 'Submissions',
      icon: FileText
    },
    {
      path: '/admin/listings',
      label: 'Listings',
      icon: List
    },
    {
      path: '/admin/skills',
      label: 'Skills',
      icon: Puzzle
    },
    {
      path: '/admin/prompts', // Added new nav item for Prompts
      label: 'Prompts',
      icon: MessageSquare // Assuming MessageSquare is for prompts
    },
    {
      label: 'Resources',
      icon: Database,
      children: [
        { path: '/admin/resources/mcp-servers', label: 'MCP Servers' },
        { path: '/admin/resources/mcp-clients', label: 'MCP Clients' },
        { path: '/admin/resources/ai-tools', label: 'Tools' },
        { path: '/admin/resources/categories', label: 'Categories' },
        { path: '/admin/resources/tiers', label: 'Tiers' },
        { path: '/admin/resources/languages', label: 'Languages' },
      ]
    },
    {
      path: '/admin/users',
      label: 'Users',
      icon: Users
    },
    {
      path: '/admin/settings',
      label: 'Settings',
      icon: Settings
    }
  ];

  // Maintainers review submissions and manage listings; those are their
  // only nav entries.
  const isMaintainer = user?.role === 'maintainer';
  const visibleNavItems = isMaintainer
    ? navItems.filter(item => item.path === '/admin/submissions' || item.path === '/admin/listings')
    : navItems;

  return (
    <div className="min-h-screen bg-[#fbf8ef] dark:bg-[#100e0a] flex">
      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          role="button"
          tabIndex={0}
          aria-label="Close menu"
          onClick={() => setIsMobileMenuOpen(false)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setIsMobileMenuOpen(false); } }}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed lg:static inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col bg-[#fffdf7] dark:bg-[#14120e] border-r border-black/10 dark:border-white/10 transform transition-transform duration-200 ease-in-out lg:translate-x-0",
        isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="h-16 flex items-center justify-between gap-3 px-5 border-b border-black/10 dark:border-white/10">
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-zinc-950 shadow-[2px_2px_0_#ffb020] dark:bg-amber-400">
              <img src="/favicon-v2.svg" alt="" width={36} height={36} className="h-full w-full object-cover [image-rendering:pixelated]" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-base font-black leading-tight text-zinc-950 dark:text-zinc-50">{isMaintainer ? 'Maintainer Panel' : 'Admin Panel'}</span>
              <span className="pixel-label block text-[9px] font-black text-amber-700 dark:text-amber-300">Collective AI Tools</span>
            </span>
          </span>
          <button
            type="button"
            aria-label="Close admin menu"
            onClick={() => setIsMobileMenuOpen(false)}
            className="lg:hidden rounded-md p-1 text-zinc-500 hover:bg-amber-50 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <nav aria-label="Admin" className="flex-1 space-y-1 overflow-y-auto p-4">
          {visibleNavItems.map((item) => {
            if (item.children) {
                return (
                    <div key={item.label} className="space-y-1">
                        <div className="pixel-label flex items-center gap-3 px-3 py-2 text-[11px] font-black text-zinc-500 dark:text-zinc-400">
                            <item.icon className="h-5 w-5" />
                            {item.label}
                        </div>
                        <div className="pl-9 space-y-1">
                            {item.children.map(child => {
                                const isActive = location.pathname === child.path;
                                return (
                                    <Link
                                        key={child.path}
                                        to={child.path}
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className={cn(
                                            "block rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500",
                                            isActive 
                                                ? "bg-zinc-950 text-amber-300 shadow-[2px_2px_0_#ffb020] dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[2px_2px_0_rgb(255_255_255/0.35)]" 
                                                : "text-zinc-600 dark:text-zinc-400 hover:bg-amber-50 hover:text-zinc-950 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50"
                                        )}
                                    >
                                        {child.label}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                );
            }

            const isActive = item.exact 
              ? location.pathname === item.path
              : location.pathname.startsWith(item.path);
            
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileMenuOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500",
                  isActive 
                    ? "bg-zinc-950 text-amber-300 shadow-[2px_2px_0_#ffb020] dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[2px_2px_0_rgb(255_255_255/0.35)]" 
                    : "text-zinc-700 dark:text-zinc-300 hover:bg-amber-50 hover:text-zinc-950 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50"
                )}
              >
                <item.icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        
        <div className="p-4 border-t border-black/10 dark:border-white/10 mt-auto">
             <div className="flex items-center gap-3 px-3 py-2">
                <img src={user?.avatar} alt="" className="h-8 w-8 rounded-full bg-amber-100 ring-2 ring-amber-400/60 dark:bg-amber-400/15" />
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-950 dark:text-zinc-50 truncate">
                        {user?.name}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                        {user?.email}
                    </p>
                </div>
                <button
                    onClick={logout}
                    className="rounded-md p-2 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500"
                    title="Sign out"
                >
                    <LogOut className="w-4 h-4" />
                </button>
             </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header */}
        <header className="lg:hidden h-16 bg-[#fffdf7] dark:bg-[#14120e] border-b border-black/10 dark:border-white/10 flex items-center px-4">
          <button
            type="button"
            aria-label="Open admin menu"
            onClick={() => setIsMobileMenuOpen(true)}
            className="-ml-2 rounded-md p-2 text-zinc-600 hover:bg-amber-50 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <Menu className="h-6 w-6" />
          </button>
          <span className="ml-3 text-lg font-black text-zinc-950 dark:text-zinc-50">{isMaintainer ? 'Maintainer' : 'Admin'}</span><span className="pixel-label ml-2 text-[9px] font-black text-amber-700 dark:text-amber-300">Panel</span>
        </header>

        <main className="flex-1 overflow-auto bg-[#fbf8ef] p-4 text-zinc-950 dark:bg-[#100e0a] dark:text-zinc-50 sm:p-6 lg:p-8">
            <Outlet />
        </main>
      </div>
    </div>
  );
}
