'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Users,
  Activity,
  Radio,
  Building2,
  SlidersHorizontal,
  Settings,
  Archive,
  PanelLeftClose,
  PanelLeft,
  ChevronDown,
  LogOut,
  Sun,
  Moon,
  Bell,
  CheckCheck,
  X,
  Coins,
  GraduationCap,
  Layers,
  FileText,
  Briefcase,
  CreditCard,
  Percent,
  Ticket,
  BookOpen,
} from 'lucide-react';
import { Archive as ArsipIcon, Dumbbell as LatihanIcon } from 'lucide-react';
import { api, clearSessionCache, CurrentMember, Project, signInUrl } from '@/lib/api';
import { useInactivityTracker, clearSessionTracking } from '@/lib/session';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { ThemeToggle } from '@/components/theme-toggle';
import { BrandLogo } from '@/components/brand-logo';
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Avatar, AvatarImage, AvatarFallback, AvatarBadge } from '@/components/ui/avatar';
import { getCartoonAvatarUrl } from '@/lib/avatar';
import { AffiliateShell } from '@/components/affiliate/affiliate-shell';

const controlCenterItems = [
  { id: 'tryouts', label: 'Tryouts', icon: GraduationCap },
  { id: 'questions', label: 'Bank Soal', icon: Layers },
  { id: 'practice', label: 'Latihan', icon: LatihanIcon },
  { id: 'soal-asli', label: 'Arsip Soal', icon: ArsipIcon },
  { id: 'curriculum', label: 'Materi & Kurikulum', icon: BookOpen },
  { id: 'pricing', label: 'Pricing & Packages', icon: Coins },
  { id: 'vouchers', label: 'Kode Referal & Voucher', icon: Ticket },
  { id: 'discounts', label: 'Discounts', icon: Percent },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'articles', label: 'Articles', icon: FileText },
  { id: 'careers', label: 'Careers', icon: Briefcase },
  { id: 'payments', label: 'Payments', icon: CreditCard },
];

function ControlCenterSubNav({
  isOpen,
  pathname,
}: {
  isOpen: boolean;
  pathname: string;
}) {
  const searchParams = useSearchParams();
  const currentSection =
    (pathname === '/control-center' ? searchParams.get('section') : null) ||
    'tryouts';

  if (!isOpen) return null;

  return (
    <div className="sidebar-subnav" role="group" aria-label="Control Center Sections">
      {controlCenterItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === '/control-center' && currentSection === item.id;
        return (
          <Link
            key={item.id}
            href={`/control-center?section=${item.id}`}
            className={`sub-nav-link ${isActive ? 'is-active' : ''}`}
            title={item.label}
          >
            <Icon className="sub-nav-icon" />
            <span className="sub-nav-text">{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isInvitationRoute = pathname.startsWith('/invitations/accept');
  const isLoginRoute = pathname === '/login';

  useInactivityTracker(!isInvitationRoute && !isLoginRoute);

  const [member, setMember] = useState<CurrentMember | null>(() => api.getCached<CurrentMember>('/team/me'));
  const [projects, setProjects] = useState<Project[]>(() => api.getCached<Project[]>('/team/projects') ?? []);
  const [fallbackProject, setFallbackProject] = useState<Project | null>(null);
  const [loadError, setLoadError] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
  const [breadcrumbMenuOpen, setBreadcrumbMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [isControlCenterOpen, setIsControlCenterOpen] = useState(
    () => pathname === '/control-center',
  );

  useEffect(() => {
    if (pathname === '/control-center') {
      setIsControlCenterOpen(true);
    }
  }, [pathname]);

  // Notifications
  const [notificationOpen, setNotificationOpen] = useState(false);
  // Live action items for system owners/admins. Each item stays open until the underlying
  // work is done (e.g. the registration is verified), so the badge shows open items, not unread ones.
  type ActionKey = 'pendingVerifications' | 'pendingHiring';
  const NOTIFICATION_DISMISS_KEY = 'jitu-team-notifications-dismissed';
  const [actionCounts, setActionCounts] = useState<Record<ActionKey, number>>({ pendingVerifications: 0, pendingHiring: 0 });
  // Count at the moment each item was dismissed. A dismissed item comes back only when its count grows past that value.
  const [dismissedAt, setDismissedAt] = useState<Record<ActionKey, number>>({ pendingVerifications: 0, pendingHiring: 0 });
  const actionItems: Array<{ key: ActionKey; id: string; title: string; message: string; link: string }> = [
    {
      key: 'pendingVerifications',
      id: 'pending-verification',
      title: 'Verifikasi peserta',
      message: `${actionCounts.pendingVerifications} pendaftaran peserta menunggu verifikasi`,
      link: '/control-center?section=tryouts',
    },
    {
      key: 'pendingHiring',
      id: 'pending-hiring',
      title: 'Lamaran karier',
      message: `${actionCounts.pendingHiring} lamaran baru belum ditinjau`,
      link: '/control-center?section=careers',
    },
  ];
  const notifications = actionItems.filter((item) => actionCounts[item.key] > dismissedAt[item.key]);
  const unreadCount = notifications.length;
  const isSystemAdmin = member?.role === 'SYSTEM_OWNER' || member?.role === 'SYSTEM_ADMIN';

  const dismissNotification = (key: ActionKey) => {
    const next = { ...dismissedAt, [key]: actionCounts[key] };
    setDismissedAt(next);
    try {
      window.localStorage.setItem(NOTIFICATION_DISMISS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(NOTIFICATION_DISMISS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setDismissedAt({
          pendingVerifications: Number(parsed.pendingVerifications) || 0,
          pendingHiring: Number(parsed.pendingHiring) || 0,
        });
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!isSystemAdmin) return;
    let cancelled = false;
    const load = () => {
      api
        .get<{ pendingVerifications: number; pendingHiring: number }>('/team/control-center/notifications/counts', { force: true })
        .then((counts) => {
          if (cancelled) return;
          setActionCounts(counts);
          // If a count dropped below its dismissed value (work was done), lower the dismissed value
          // so the next new pending item shows up again.
          setDismissedAt((prev) => {
            const next = {
              pendingVerifications: Math.min(prev.pendingVerifications, counts.pendingVerifications),
              pendingHiring: Math.min(prev.pendingHiring, counts.pendingHiring),
            };
            if (next.pendingVerifications === prev.pendingVerifications && next.pendingHiring === prev.pendingHiring) return prev;
            try {
              window.localStorage.setItem(NOTIFICATION_DISMISS_KEY, JSON.stringify(next));
            } catch {
              // ignore
            }
            return next;
          });
        })
        .catch(() => {
          // Keep the last known counts if the request fails.
        });
    };
    load();
    const timer = window.setInterval(load, 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isSystemAdmin]);

  const accountControlRef = useRef<HTMLDivElement>(null);
  const accountTriggerRef = useRef<HTMLButtonElement>(null);
  const breadcrumbMenuRef = useRef<HTMLLIElement>(null);
  const notificationControlRef = useRef<HTMLDivElement>(null);
  const notificationBtnRef = useRef<HTMLButtonElement>(null);

  const matchedProject = projects.find((project) => pathname.startsWith(`/projects/${project.id}`));
  const activeProject = matchedProject ?? (fallbackProject && pathname.startsWith(`/projects/${fallbackProject.id}`) ? fallbackProject : undefined);
  const isProjectActivityRoute = Boolean(activeProject && pathname.endsWith('/activity')) || /^\/projects\/[^/]+\/activity$/.test(pathname);
  const isNestedProjectRoute = Boolean(activeProject) || pathname === '/projects/archived' || (pathname.startsWith('/projects/') && pathname !== '/projects');

  const workspaceSlug = pathname.startsWith('/workspaces/')
    ? pathname.split('/')[2] ?? ''
    : '';
  const matchedWorkspaceDept = member?.departments?.find(
    (dept) => dept.slug === workspaceSlug || dept.id === workspaceSlug,
  );
  const workspaceLabel = matchedWorkspaceDept?.name
    ?? (workspaceSlug
      ? workspaceSlug
          .split('-')
          .map((part) => (part ? `${part[0].toUpperCase()}${part.slice(1)}` : ''))
          .join(' ')
      : 'Workspaces');

  const pageLabel = pathname === '/' ? 'Overview'
    : pathname === '/projects' ? 'Projects'
    : pathname === '/projects/archived' ? 'Archived projects'
    : pathname === '/tasks' ? 'Tasks'
    : pathname === '/control-center' ? 'Control Center'
    : pathname === '/monitoring' ? 'Monitoring'
    : pathname === '/settings' ? 'Settings'
    : pathname.startsWith('/team') ? 'Team members'
      : pathname === '/activity' ? 'Team activity'
        : pathname === '/workspaces' || pathname.startsWith('/departments') ? 'Workspaces'
          : pathname.startsWith('/workspaces/') ? workspaceLabel
            : isProjectActivityRoute ? 'Project activity'
              : activeProject?.name ?? (pathname.startsWith('/projects/') ? 'Project' : 'Overview');

  // Dynamically update document.title based on the current page
  useEffect(() => {
    const suffix = 'JituPTN Team';
    if (isLoginRoute) {
      document.title = `Sign In - ${suffix}`;
      return;
    }
    if (isInvitationRoute) {
      document.title = `Accept Invitation - ${suffix}`;
      return;
    }
    if (isProjectActivityRoute && activeProject) {
      document.title = `Activity - ${activeProject.name} - ${suffix}`;
      return;
    }
    document.title = `${pageLabel} - ${suffix}`;
  }, [pathname, pageLabel, activeProject, isLoginRoute, isInvitationRoute, isProjectActivityRoute]);

  // Fetch project metadata if visiting an archived/direct project route not in the active sidebar list
  useEffect(() => {
    if (isInvitationRoute || isLoginRoute) return;
    const match = pathname.match(/^\/projects\/([^/]+)/);
    const routeProjectId = match?.[1];
    if (!routeProjectId || routeProjectId === 'archived' || matchedProject) {
      return;
    }
    let active = true;
    api.get<Project>(`/team/projects/${routeProjectId}`)
      .then((proj) => {
        if (active) setFallbackProject(proj);
      })
      .catch(() => {
        if (active) setFallbackProject(null);
      });
    return () => { active = false; };
  }, [pathname, matchedProject, isInvitationRoute, isLoginRoute]);

  // Load theme and sidebar preferences
  useEffect(() => {
    const savedTheme = window.localStorage.getItem('jitu-team-theme');
    const shouldUseDarkMode = savedTheme === 'dark';
    document.documentElement.classList.toggle('dark', shouldUseDarkMode);
    setDarkMode(shouldUseDarkMode);

    const savedSidebar = window.localStorage.getItem('jitu-team-sidebar-collapsed');
    if (savedSidebar !== null) {
      setIsCollapsed(savedSidebar === 'true');
    }
  }, []);

  function toggleQuickTheme() {
    const nextDark = !darkMode;
    document.documentElement.classList.toggle('dark', nextDark);
    window.localStorage.setItem('jitu-team-theme', nextDark ? 'dark' : 'light');
    setDarkMode(nextDark);
  }

  // Global Ctrl+B shortcut to toggle sidebar
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
        event.preventDefault();
        toggleSidebar();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleSidebar = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem('jitu-team-sidebar-collapsed', String(next));
      return next;
    });
  };

  useEffect(() => {
    setBreadcrumbMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (isInvitationRoute || isLoginRoute) return;
    let active = true;
    api.get<CurrentMember>('/team/me',{ force: true }).then(async currentMember => {
      const projectList = currentMember.role === 'AFFILIATOR' ? [] : await api.get<Project[]>('/team/projects');
      if (!active) return;
      setMember(currentMember);
      setProjects(projectList);
      setLoadError('');
    }).catch((error: Error) => {
      if (!active) return;
      if (error.message === 'SESSION_EXPIRED') {
        window.location.assign(signInUrl());
        return;
      }
      setLoadError(error.message);
    });
    return () => { active = false; };
  }, [isInvitationRoute, isLoginRoute, pathname]);

  useEffect(() => {
    if (!accountOpen && !breadcrumbMenuOpen && !notificationOpen) return;
    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node) {
        if (accountOpen && !accountControlRef.current?.contains(event.target)) {
          setAccountOpen(false);
        }
        if (breadcrumbMenuOpen && !breadcrumbMenuRef.current?.contains(event.target)) {
          setBreadcrumbMenuOpen(false);
        }
        if (notificationOpen && !notificationControlRef.current?.contains(event.target)) {
          setNotificationOpen(false);
        }
      }
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (accountOpen) {
          setAccountOpen(false);
          accountTriggerRef.current?.focus();
        }
        if (breadcrumbMenuOpen) {
          setBreadcrumbMenuOpen(false);
        }
        if (notificationOpen) {
          setNotificationOpen(false);
          notificationBtnRef.current?.focus();
        }
      }
    }
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [accountOpen, breadcrumbMenuOpen, notificationOpen]);

  if (isInvitationRoute || isLoginRoute) {
    return <main className={isLoginRoute ? 'auth-page' : 'invitation-shell'}>{children}</main>;
  }

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError('');
    try {
      clearSessionTracking();
      clearSessionCache();
      api.invalidate();
      const { error } = await createSupabaseBrowserClient().auth.signOut();
      if (error) throw error;
      window.location.replace('/login');
    } catch {
      setSignOutError('Could not sign out. Check your connection and try again.');
      setSigningOut(false);
    }
  }

  if (member?.role === 'AFFILIATOR') return <AffiliateShell member={member} signOut={signOut}>{children}</AffiliateShell>;
  if (!member) return <main className="page-content"><p role="status">{loadError || 'Memuat workspace…'}</p></main>;

  return (
    <div className="workspace" data-variant="inset">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      
      {/* SIDEBAR */}
      <aside className={`sidebar ${isCollapsed ? 'is-collapsed' : ''}`} aria-label="Main navigation">
        <div className="sidebar-header">
          {!isCollapsed && (
            <Link className="brand-mark-link" href="/" aria-label="Jitu Team Home" title="JituPTN Team Platform">
              <BrandLogo size={28} />
            </Link>
          )}
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={() => toggleSidebar()}
            title={isCollapsed ? 'Expand sidebar (Ctrl+B)' : 'Close sidebar (Ctrl+B)'}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Close sidebar'}
          >
            {isCollapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        <div className="sidebar-content">
          <div className="sidebar-label">Dashboards</div>
          <nav className="primary-nav" aria-label="Workspace">
          {member && (member.role==='SYSTEM_OWNER' || member.role==='SYSTEM_ADMIN') && <Link className={`nav-link ${pathname.startsWith('/affiliates') ? 'is-active' : ''}`} href="/affiliates" title="Affiliate Management"><Users className="nav-icon" /><span className="nav-link-text">Affiliates</span></Link>}
          <Link
            className={`nav-link ${pathname === '/' ? 'is-active' : ''}`}
            href="/"
            title="Overview"
            aria-current={pathname === '/' ? 'page' : undefined}
          >
            <LayoutDashboard className="nav-icon" />
            <span className="nav-link-text">Overview</span>
          </Link>

          <Link
            className={`nav-link ${pathname === '/projects' ? 'is-active' : ''}`}
            href="/projects"
            title="Projects"
            aria-current={pathname === '/projects' ? 'page' : undefined}
          >
            <FolderKanban className="nav-icon" />
            <span className="nav-link-text">Projects</span>
          </Link>

          {member && (
            <Link
              className={`nav-link ${pathname === '/tasks' ? 'is-active' : ''}`}
              href="/tasks"
              title="Tasks"
              aria-current={pathname === '/tasks' ? 'page' : undefined}
            >
              <CheckSquare className="nav-icon" />
              <span className="nav-link-text">Tasks</span>
            </Link>
          )}

          {member && (
            <Link
              className={`nav-link ${pathname.startsWith('/workspaces') || pathname.startsWith('/departments') ? 'is-active' : ''}`}
              href="/workspaces"
              title="Workspaces"
              aria-current={pathname.startsWith('/workspaces') || pathname.startsWith('/departments') ? 'page' : undefined}
            >
              <Building2 className="nav-icon" />
              <span className="nav-link-text">Workspaces</span>
            </Link>
          )}

          {member && (member.role === 'SYSTEM_OWNER' || member.role === 'SYSTEM_ADMIN') && (
            <Link
              className={`nav-link ${pathname.startsWith('/team') ? 'is-active' : ''}`}
              href="/team"
              title="Team members"
              aria-current={pathname.startsWith('/team') ? 'page' : undefined}
            >
              <Users className="nav-icon" />
              <span className="nav-link-text">Team members</span>
            </Link>
          )}

          {member && (member.role === 'SYSTEM_OWNER' || member.role === 'SYSTEM_ADMIN') && (
            <Link
              className={`nav-link ${pathname === '/activity' ? 'is-active' : ''}`}
              href="/activity"
              title="Team activity"
              aria-current={pathname === '/activity' ? 'page' : undefined}
            >
              <Activity className="nav-icon" />
              <span className="nav-link-text">Activity</span>
            </Link>
          )}

          {member && (member.role === 'SYSTEM_OWNER' || member.role === 'SYSTEM_ADMIN') && (
            <>
              <div className="nav-group-collapsible">
                <Link
                  className={`nav-link ${pathname === '/control-center' ? 'is-active' : ''}`}
                  href="/control-center"
                  title="Control Center"
                  aria-current={pathname === '/control-center' ? 'page' : undefined}
                  onClick={(e) => {
                    if (pathname === '/control-center') {
                      e.preventDefault();
                      setIsControlCenterOpen((prev) => !prev);
                    } else {
                      setIsControlCenterOpen(true);
                    }
                  }}
                >
                  <SlidersHorizontal className="nav-icon" />
                  <span className="nav-link-text">Control Center</span>
                  <ChevronDown
                    className={`sidebar-expand-icon ${isControlCenterOpen ? 'is-open' : ''}`}
                    aria-hidden="true"
                  />
                </Link>

                <Suspense fallback={null}>
                  <ControlCenterSubNav
                    isOpen={isControlCenterOpen && !isCollapsed}
                    pathname={pathname}
                  />
                </Suspense>
              </div>
              <Link
                className={`nav-link ${pathname === '/monitoring' ? 'is-active' : ''}`}
                href="/monitoring"
                title="Monitoring"
                aria-current={pathname === '/monitoring' ? 'page' : undefined}
              >
                <Radio className="nav-icon" />
                <span className="nav-link-text">Monitoring</span>
              </Link>
            </>
          )}

          <Link
            className={`nav-link ${pathname === '/settings' ? 'is-active' : ''}`}
            href="/settings"
            title="Settings"
            aria-current={pathname === '/settings' ? 'page' : undefined}
          >
            <Settings className="nav-icon" />
            <span className="nav-link-text">Settings</span>
          </Link>
        </nav>

        <div className="sidebar-section-heading">
          <span className="nav-link-text">Projects</span>
          <span className="count-pill">{projects.length}</span>
        </div>

        <nav className="project-nav" aria-label="Projects">
          {projects.map((project) => (
            <Link
              className={`project-nav-link ${pathname.startsWith(`/projects/${project.id}`) ? 'is-active' : ''}`}
              href={`/projects/${project.id}`}
              key={project.id}
              title={project.name}
            >
              <span className="project-mark" aria-hidden="true">
                {project.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="truncate">{project.name}</span>
            </Link>
          ))}
          {projects.length === 0 && !loadError && <p className="sidebar-empty">No active projects yet</p>}
          <Link
            className={`nav-link archived-project-nav ${pathname === '/projects/archived' ? 'is-active' : ''}`}
            href="/projects/archived"
            title="Archived projects"
            aria-current={pathname === '/projects/archived' ? 'page' : undefined}
          >
            <Archive className="nav-icon" />
            <span className="nav-link-text">Archived</span>
          </Link>
        </nav>
        </div>

        <div className="sidebar-footer" title={member ? `${member.name} (${member.role?.replaceAll('_', ' ')})` : undefined}>
          <Avatar size="sm" className="size-8" seed={member?.name || member?.email || 'admin'} styleType="open-peeps">
            <AvatarBadge className="bg-emerald-500" />
          </Avatar>
          <div className="profile-copy">
            <strong className="truncate">{member?.name ?? 'Loading account…'}</strong>
            <span className="truncate">{member?.email ?? 'Team member'}</span>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT AREA (SHADCN INSET CONTAINER) */}
      <main className={`main-area ${isCollapsed ? 'is-collapsed' : ''}`} id="main-content" tabIndex={-1}>
        <header className="topbar">
          <div className="topbar-left">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link href="/" />}>Workspace</BreadcrumbLink>
                </BreadcrumbItem>

                {isProjectActivityRoute && activeProject ? (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbLink render={<Link href="/projects" />}>Projects</BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbLink render={<Link href={`/projects/${activeProject.id}`} />}>
                        {activeProject.name}
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage>Activity</BreadcrumbPage>
                    </BreadcrumbItem>
                  </>
                ) : activeProject ? (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbLink render={<Link href="/projects" />}>Projects</BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage>{activeProject.name}</BreadcrumbPage>
                    </BreadcrumbItem>
                  </>
                ) : pathname === '/projects/archived' ? (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbLink render={<Link href="/projects" />}>Projects</BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage>Archived</BreadcrumbPage>
                    </BreadcrumbItem>
                  </>
                ) : pathname.startsWith('/workspaces/') ? (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbLink render={<Link href="/workspaces" />}>Workspaces</BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage>{workspaceLabel}</BreadcrumbPage>
                    </BreadcrumbItem>
                  </>
                ) : (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage>{pageLabel}</BreadcrumbPage>
                    </BreadcrumbItem>
                  </>
                )}
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <div className="topbar-right">
            {/* Notification Bell Dropdown */}
            <div className="notification-control" ref={notificationControlRef}>
              <button
                ref={notificationBtnRef}
                type="button"
                className="topbar-icon-btn notification-btn"
                onClick={() => setNotificationOpen((prev) => !prev)}
                title="Notifications"
                aria-label="Notifications"
                aria-expanded={notificationOpen}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="notification-badge-dot" aria-label={`${unreadCount} unread notifications`}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notificationOpen && (
                <div className="notification-popover" role="dialog" aria-label="Notifications">
                  <div className="notification-header">
                    <div className="notification-title-wrap">
                      <strong>Notifications</strong>
                      {unreadCount > 0 && (
                        <span className="notification-pill-count">{unreadCount} new</span>
                      )}
                    </div>
                  </div>
                  <div className="notification-list">
                    {notifications.length === 0 ? (
                      <div className="notification-empty">
                        <CheckCheck className="w-5 h-5 text-[var(--muted-fg)]" />
                        <span>All caught up! No new notifications.</span>
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="notification-row">
                          <Link
                            href={n.link}
                            className="notification-item is-unread"
                            onClick={() => {
                              dismissNotification(n.key);
                              setNotificationOpen(false);
                            }}
                          >
                            <div className="notification-item-icon">
                              <Activity className="w-3.5 h-3.5" />
                            </div>
                            <div className="notification-item-content">
                              <p className="notification-item-text">{n.message}</p>
                              <span className="notification-item-time">Perlu tindakan</span>
                            </div>
                            <span className="notification-unread-indicator" />
                          </Link>
                          <button
                            type="button"
                            className="notification-dismiss"
                            aria-label={`Hapus notifikasi: ${n.title}`}
                            title="Hapus"
                            onClick={() => dismissNotification(n.key)}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="notification-footer">
                    <Link
                      href="/activity"
                      className="notification-view-all"
                      onClick={() => setNotificationOpen(false)}
                    >
                      View all activity →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className="topbar-icon-btn"
              onClick={toggleQuickTheme}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <div className="topbar-divider" aria-hidden="true" />
            <div className="account-control" ref={accountControlRef}>
              <button
                ref={accountTriggerRef}
                className="account-trigger"
                type="button"
                aria-label="Open account menu"
                aria-expanded={accountOpen}
                aria-controls="account-menu"
                onClick={() => { setSignOutError(''); setAccountOpen((open) => !open); }}
              >
                <Avatar size="sm" className="size-8" seed={member?.name || member?.email || 'admin'} styleType="open-peeps">
                  <AvatarBadge className="bg-emerald-500" />
                </Avatar>
                <span className="account-trigger-copy">
                  <strong className="truncate">{member?.name ?? 'Loading…'}</strong>
                  <small className="truncate">{member?.role?.replaceAll('_', ' ') ?? 'Member'}</small>
                </span>
                <ChevronDown className={`account-chevron ${accountOpen ? 'is-open' : ''} w-3.5 h-3.5`} aria-hidden="true" />
              </button>

              {accountOpen && (
                <div className="account-menu" id="account-menu" aria-label="Account menu">
                  <div className="account-menu-identity">
                    <strong className="truncate">{member?.name ?? 'Account'}</strong>
                    <span className="truncate">{member?.email ?? 'JituPTN Team'}</span>
                  </div>
                  <ThemeToggle />
                  {signOutError && <p className="account-menu-error" role="alert">{signOutError}</p>}
                  <button
                    className="account-logout danger-action"
                    type="button"
                    disabled={signingOut}
                    onClick={() => void signOut()}
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
                    {signingOut && <span className="account-logout-spinner" aria-hidden="true" />}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {children}
      </main>
    </div>
  );
}
