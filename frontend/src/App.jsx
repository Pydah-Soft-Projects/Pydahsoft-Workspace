import React, { useState, useEffect, Suspense } from 'react';
import { Routes, Route, Navigate, useNavigate, useParams, useLocation } from 'react-router-dom';
import Landing from './pages/Landing/Landing';
import Login from './pages/Login/Login';
import { AppSidebar } from '@/components/app-sidebar';
import { SiteHeader } from '@/components/site-header';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { fetchApi } from './config/api';
import { getSocket } from './config/socket';
import './App.css';

import DashboardOverview from './pages/Dashboard/DashboardOverview';
import TeamChatPage from './pages/Chat/TeamChatPage';
import UserManagement from './pages/UserManagement/UserManagement';
import EmployeeManagement from './pages/Employees/EmployeeManagement';
import ProjectsAndModules from './pages/Projects/ProjectsAndModules';
import TeamsAndTasks from './pages/Teams/TeamsAndTasks';
import TimeTracker from './pages/TimeTracking/TimeTracker';
import TaskReviewQueue from './pages/Reviews/TaskReviewQueue';
import DailyWorkPlans from './pages/DailyPlans/DailyWorkPlans';
import WorkUpdatesPage from './pages/WorkUpdates/WorkUpdatesPage';
import PerformanceAndReports from './pages/Analytics/PerformanceAndReports';
import AuditLogsView from './pages/AuditLogs/AuditLogsView';
import SettingsPage from './pages/Settings/SettingsPage';
import MeetingsPage from './pages/Meetings/MeetingsPage';
import DirectCallModal from './components/Chat/DirectCallModal';

const PageLoader = () => (
  <div className="flex items-center justify-center p-12 w-full min-h-[280px]">
    <div className="size-7 border-2 border-[#00c5b5] border-t-transparent rounded-full animate-spin" />
  </div>
);

function DashboardLayout({ user, onLogout, initialMeetingId, preJoinedMeeting }) {
  const navigate = useNavigate();
  const location = useLocation();

  const validTabs = [
    'overview', 'meetings', 'chat', 'users', 'employees', 'projects',
    'teams', 'time-tracker', 'reviews', 'daily-plans', 'work-updates',
    'analytics', 'audit-logs', 'settings'
  ];

  const getTabFromLocation = (pathname) => {
    if (initialMeetingId) return 'meetings';
    const match = pathname.match(/\/dashboard\/([^/#?]+)/) || pathname.match(/\/([^/#?]+)/);
    if (match && match[1] && validTabs.includes(match[1])) {
      return match[1];
    }
    const stored = localStorage.getItem('pydahsoft_active_tab');
    if (stored && validTabs.includes(stored)) return stored;
    return 'overview';
  };

  const activeTab = getTabFromLocation(location.pathname);

  const [subTab, setSubTab] = useState('default');
  const [viewAsEmployeeId, setViewAsEmployeeId] = useState(null);
  const [employeeList, setEmployeeList] = useState([]);
  const [visitedTabs, setVisitedTabs] = useState(() => new Set([activeTab]));

  useEffect(() => {
    if (location.pathname === '/dashboard' || location.pathname === '/dashboard/') {
      const stored = localStorage.getItem('pydahsoft_active_tab');
      const target = (stored && validTabs.includes(stored)) ? stored : 'overview';
      navigate(`/dashboard/${target}`, { replace: true });
    }
  }, [location.pathname]);

  useEffect(() => {
    setVisitedTabs((prev) => {
      if (!prev.has(activeTab)) {
        const next = new Set(prev);
        next.add(activeTab);
        return next;
      }
      return prev;
    });
  }, [activeTab]);

  useEffect(() => {
    if (user?.role === 'superadmin' || user?.role === 'superior') {
      fetchApi('/employees')
        .then((res) => setEmployeeList(res.data || []))
        .catch(() => {});
    }
  }, [user]);

  const setActiveTab = (tab) => {
    localStorage.setItem('pydahsoft_active_tab', tab);
    if (location.pathname !== `/dashboard/${tab}`) {
      navigate(`/dashboard/${tab}`);
    }
  };

  useEffect(() => {
    const handleSwitchTab = (e) => {
      if (e.detail) {
        setActiveTab(e.detail);
      }
    };
    window.addEventListener('pydahsoft:switch-tab', handleSwitchTab);
    return () => window.removeEventListener('pydahsoft:switch-tab', handleSwitchTab);
  }, []);

  useEffect(() => {
    localStorage.setItem('pydahsoft_active_tab', activeTab);

    if (activeTab === 'projects') setSubTab('projects');
    else if (activeTab === 'teams') setSubTab('teams');
    else if (activeTab === 'analytics') setSubTab('analytics');
    else setSubTab('default');

    const tabDocumentTitles = {
      overview: 'PydahSoft | Overview',
      meetings: 'PydahSoft | Meetings',
      chat: 'PydahSoft | Team Chat',
      users: 'PydahSoft | User Accounts',
      employees: 'PydahSoft | Employees',
      projects: 'PydahSoft | Projects & Modules',
      teams: 'PydahSoft | Teams & Tasks',
      'time-tracker': 'PydahSoft | Time Tracker',
      reviews: 'PydahSoft | Approvals',
      'daily-plans': 'PydahSoft | Daily Plans',
      'work-updates': 'PydahSoft | Work Updates',
      analytics: 'PydahSoft | Analytics & Reports',
      'audit-logs': 'PydahSoft | Audit Logs',
      settings: 'PydahSoft | Settings',
    };
    document.title = tabDocumentTitles[activeTab] || 'PydahSoft | Workspace';
  }, [activeTab]);

  return (
    <SidebarProvider
      style={{
        '--sidebar-width': 'calc(var(--spacing) * 64)',
        '--header-height': 'calc(var(--spacing) * 13)',
      }}
    >
      <AppSidebar
        variant="inset"
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        onLogout={() => {
          onLogout();
          navigate('/');
        }}
      />
      <SidebarInset className="min-w-0 overflow-hidden">
        <SiteHeader
          activeTab={activeTab}
          subTab={subTab}
          setSubTab={setSubTab}
          user={user}
          employeeList={employeeList}
          viewAsEmployeeId={viewAsEmployeeId}
          setViewAsEmployeeId={setViewAsEmployeeId}
        />

        <div className="dashboard-main flex flex-1 flex-col overflow-y-auto">
          <div className="@container/main dashboard-content flex flex-1 flex-col p-3 sm:p-6">
            <Suspense fallback={<PageLoader />}>
              {activeTab === 'overview' && (
                <DashboardOverview
                  user={user}
                  setActiveTab={setActiveTab}
                  viewAsEmployeeId={viewAsEmployeeId}
                  setViewAsEmployeeId={setViewAsEmployeeId}
                  employeeList={employeeList}
                />
              )}
              {visitedTabs.has('meetings') && (
                <div style={{ display: activeTab === 'meetings' ? 'block' : 'none' }}>
                  <MeetingsPage
                    currentUser={user}
                    directMeetingId={initialMeetingId}
                    preJoinedMeeting={preJoinedMeeting}
                  />
                </div>
              )}
              {visitedTabs.has('chat') && (
                <div style={{ display: activeTab === 'chat' ? 'block' : 'none' }}>
                  <TeamChatPage currentUser={user} />
                </div>
              )}
              {visitedTabs.has('users') && (
                <div style={{ display: activeTab === 'users' ? 'block' : 'none' }}>
                  <UserManagement currentUser={user} />
                </div>
              )}
              {visitedTabs.has('employees') && (
                <div style={{ display: activeTab === 'employees' ? 'block' : 'none' }}>
                  <EmployeeManagement currentUser={user} />
                </div>
              )}
              {visitedTabs.has('projects') && (
                <div style={{ display: activeTab === 'projects' ? 'block' : 'none' }}>
                  <ProjectsAndModules currentUser={user} activeSubTab={subTab} />
                </div>
              )}
              {visitedTabs.has('teams') && (
                <div style={{ display: activeTab === 'teams' ? 'block' : 'none' }}>
                  <TeamsAndTasks currentUser={user} activeSubTab={subTab} />
                </div>
              )}
              {visitedTabs.has('time-tracker') && (
                <div style={{ display: activeTab === 'time-tracker' ? 'block' : 'none' }}>
                  <TimeTracker currentUser={user} />
                </div>
              )}
              {visitedTabs.has('reviews') && (
                <div style={{ display: activeTab === 'reviews' ? 'block' : 'none' }}>
                  <TaskReviewQueue currentUser={user} />
                </div>
              )}
              {visitedTabs.has('daily-plans') && (
                <div style={{ display: activeTab === 'daily-plans' ? 'block' : 'none' }}>
                  <DailyWorkPlans currentUser={user} />
                </div>
              )}
              {visitedTabs.has('work-updates') && (
                <div style={{ display: activeTab === 'work-updates' ? 'block' : 'none' }}>
                  <WorkUpdatesPage currentUser={user} />
                </div>
              )}
              {visitedTabs.has('analytics') && (
                <div style={{ display: activeTab === 'analytics' ? 'block' : 'none' }}>
                  <PerformanceAndReports currentUser={user} activeSubTab={subTab} />
                </div>
              )}
              {visitedTabs.has('audit-logs') && (
                <div style={{ display: activeTab === 'audit-logs' ? 'block' : 'none' }}>
                  <AuditLogsView currentUser={user} />
                </div>
              )}
              {visitedTabs.has('settings') && (
                <div style={{ display: activeTab === 'settings' ? 'block' : 'none' }}>
                  <SettingsPage currentUser={user} />
                </div>
              )}
            </Suspense>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

function DirectMeetingHandler({ user, onLogout }) {
  const { meetingId: paramMeetingId } = useParams();

  const pathMatch = window.location.pathname.match(/\/meetings\/([^/#?]+)/);
  const hashMatch = window.location.hash.match(/meetings\/([^/#?]+)/);
  const meetingId = paramMeetingId || (pathMatch && pathMatch[1]) || (hashMatch && hashMatch[1]);

  const [joinState, setJoinState] = React.useState('idle');
  const [joinedMeeting, setJoinedMeeting] = React.useState(null);
  const [joinError, setJoinError] = React.useState('');

  if (!user) {
    if (meetingId) {
      localStorage.setItem('pydahsoft_pending_meeting_id', meetingId);
    }
    return <Navigate to="/login" replace />;
  }

  React.useEffect(() => {
    if (!meetingId || joinState !== 'idle') return;
    setJoinState('joining');

    fetchApi(`/meetings/${meetingId}/join`, { method: 'POST' })
      .then((res) => {
        if (res.data && res.data.status !== 'ended') {
          localStorage.setItem('pydahsoft_active_meeting_id', meetingId);
          localStorage.setItem('pydahsoft_active_meeting_data', JSON.stringify(res.data));
          setJoinedMeeting(res.data);
          setJoinState('joined');
        } else {
          setJoinError('This meeting has ended and can no longer be joined.');
          setJoinState('error');
        }
      })
      .catch((err) => {
        setJoinError(err.message || 'Meeting not found or has expired.');
        setJoinState('error');
      });
  }, [meetingId]);

  if (joinState === 'idle' || joinState === 'joining') {
    return (
      <div className="fixed inset-0 bg-background flex flex-col items-center justify-center gap-4 z-[99999]">
        <div className="size-10 border-2 border-[#00c5b5] border-t-transparent rounded-full animate-spin" />
        <div className="text-center">
          <p className="text-foreground font-semibold text-base">Joining Meeting</p>
          <p className="text-muted-foreground text-xs font-mono mt-1">{meetingId}</p>
        </div>
      </div>
    );
  }

  if (joinState === 'error') {
    return (
      <div className="fixed inset-0 bg-background flex flex-col items-center justify-center gap-4 z-[99999] px-6 text-center">
        <div>
          <p className="text-foreground font-bold text-lg">Cannot Join Meeting</p>
          <p className="text-destructive text-sm mt-1 max-w-sm">{joinError}</p>
        </div>
        <Button onClick={() => { window.location.href = '/#/dashboard'; }}>
          Back to Workspace
        </Button>
      </div>
    );
  }

  return (
    <DashboardLayout
      user={user}
      onLogout={onLogout}
      initialMeetingId={meetingId}
      preJoinedMeeting={joinedMeeting}
    />
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error('Uncaught UI error:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6 text-center">
          <h2 className="text-lg font-bold mb-1.5">Unable to load view</h2>
          <p className="text-sm text-muted-foreground mb-5 max-w-md">
            {this.state.error?.message || 'An unexpected rendering error occurred.'}
          </p>
          <Button
            onClick={() => {
              localStorage.setItem('pydahsoft_active_tab', 'overview');
              window.location.href = '/#/dashboard';
              window.location.reload();
            }}
          >
            Return to Overview
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  const [user, setUser] = useState(() => {
    const storedUser = sessionStorage.getItem('pydahsoft_user') || localStorage.getItem('pydahsoft_user');
    if (storedUser) {
      try {
        return JSON.parse(storedUser);
      } catch {
        return null;
      }
    }
    return null;
  });

  const handleLogout = () => {
    sessionStorage.removeItem('pydahsoft_user');
    sessionStorage.removeItem('pydahsoft_token');
    localStorage.removeItem('pydahsoft_user');
    localStorage.removeItem('pydahsoft_token');
    localStorage.removeItem('pydahsoft_active_tab');
    setUser(null);
  };

  useEffect(() => {
    const pathMatch = window.location.pathname.match(/\/meetings\/([^/#?]+)/);
    if (pathMatch && pathMatch[1] && !window.location.hash.includes('/meetings/')) {
      const code = pathMatch[1];
      window.history.replaceState(null, '', `/#/meetings/${code}`);
    }
  }, []);

  const [incomingCall, setIncomingCall] = useState(null);
  const [acceptedDirectCall, setAcceptedDirectCall] = useState(() => {
    try {
      const stored = sessionStorage.getItem('pydahsoft_active_direct_call');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (acceptedDirectCall) {
      sessionStorage.setItem('pydahsoft_active_direct_call', JSON.stringify(acceptedDirectCall));
    } else {
      sessionStorage.removeItem('pydahsoft_active_direct_call');
    }
  }, [acceptedDirectCall]);

  useEffect(() => {
    if (!incomingCall) return;

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([1000, 500, 1000, 500, 1000, 500]);
      } catch {}
    }

    let audioCtx;
    let intervalId;

    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();

      const playRingtone = () => {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          try {
            navigator.vibrate([800, 400]);
          } catch {}
        }

        if (!audioCtx || audioCtx.state === 'closed') return;
        const now = audioCtx.currentTime;

        const osc1 = audioCtx.createOscillator();
        const gain1 = audioCtx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(440, now);
        gain1.gain.setValueAtTime(0.12, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc1.connect(gain1);
        gain1.connect(audioCtx.destination);
        osc1.start(now);
        osc1.stop(now + 0.35);

        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(554.37, now + 0.15);
        gain2.gain.setValueAtTime(0.12, now + 0.15);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        osc2.connect(gain2);
        gain2.connect(audioCtx.destination);
        osc2.start(now + 0.15);
        osc2.stop(now + 0.5);
      };

      playRingtone();
      intervalId = setInterval(playRingtone, 1200);
    } catch {}

    return () => {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(0);
        } catch {}
      }
      if (intervalId) clearInterval(intervalId);
      if (audioCtx) audioCtx.close().catch(() => {});
    };
  }, [incomingCall]);

  useEffect(() => {
    if (user?._id) {
      const socket = getSocket();
      if (!socket.connected) {
        socket.connect();
      }

      const registerUserChannel = () => {
        socket.emit('register-user', { userId: String(user._id) });
      };

      registerUserChannel();
      socket.on('connect', registerUserChannel);

      const handleIncomingDirectCall = (callData) => {
        if (callData.callerId && String(callData.callerId) === String(user._id)) {
          return;
        }
        if (!callData.isGroupCall && callData.targetUserId) {
          if (String(callData.targetUserId) !== String(user._id)) {
            return;
          }
        }
        const hasActiveCall =
          Boolean(acceptedDirectCall) ||
          Boolean(sessionStorage.getItem('pydahsoft_active_direct_call'));
        if (hasActiveCall) return;
        setIncomingCall(callData);
      };

      const handleDirectCallEnded = () => {
        setIncomingCall(null);
        setAcceptedDirectCall(null);
        try {
          sessionStorage.removeItem('pydahsoft_active_direct_call');
        } catch {}
      };

      socket.on('incoming-direct-call', handleIncomingDirectCall);
      socket.on('direct-call-ended', handleDirectCallEnded);

      return () => {
        socket.off('connect', registerUserChannel);
        socket.off('incoming-direct-call', handleIncomingDirectCall);
        socket.off('direct-call-ended', handleDirectCallEnded);
      };
    }
  }, [user, acceptedDirectCall]);

  const handleAcceptIncomingCall = () => {
    if (incomingCall) {
      const socket = getSocket();
      socket.emit('accept-direct-call', {
        callerSocketId: incomingCall.callerSocketId,
        callId: incomingCall.callId,
        responderName: user?.name,
      });
      setAcceptedDirectCall({
        type: incomingCall.callType,
        recipient: incomingCall.isGroupCall
          ? {
              type: incomingCall.recipient?.type || 'all',
              name: incomingCall.callerName
                ? `${incomingCall.callerName} (Group)`
                : 'Everyone',
            }
          : {
              name: incomingCall.callerName,
              _id: incomingCall.callerId,
              socketId: incomingCall.callerSocketId,
            },
      });
      setIncomingCall(null);
    }
  };

  const handleDeclineIncomingCall = () => {
    if (incomingCall) {
      const socket = getSocket();
      socket.emit('decline-direct-call', {
        callerSocketId: incomingCall.callerSocketId,
        callId: incomingCall.callId,
      });
      setIncomingCall(null);
    }
  };

  useEffect(() => {
    const handleSessionExpired = () => {
      handleLogout();
    };
    window.addEventListener('pydahsoft:session-expired', handleSessionExpired);
    return () =>
      window.removeEventListener('pydahsoft:session-expired', handleSessionExpired);
  }, []);

  return (
    <ErrorBoundary>
      <Routes>
        <Route path="/" element={<Landing user={user} />} />
        <Route path="/landing" element={<Landing user={user} />} />
        <Route path="/home" element={<Landing user={user} />} />
        <Route path="/about" element={<Landing user={user} />} />
        <Route path="/platform" element={<Landing user={user} />} />
        <Route path="/modules" element={<Landing user={user} />} />
        <Route path="/contact" element={<Landing user={user} />} />
        <Route
          path="/login"
          element={
            user ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Login onLoginSuccess={(loggedInUser) => setUser(loggedInUser)} />
            )
          }
        />
        <Route
          path="/meetings/:meetingId"
          element={<DirectMeetingHandler user={user} onLogout={handleLogout} />}
        />
        <Route
          path="/dashboard"
          element={
            user ? (
              <DashboardLayout user={user} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/dashboard/*"
          element={
            user ? (
              <DashboardLayout user={user} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route path="/overview" element={user ? <Navigate to="/dashboard/overview" replace /> : <Navigate to="/login" replace />} />
        <Route path="/work-updates" element={user ? <Navigate to="/dashboard/work-updates" replace /> : <Navigate to="/login" replace />} />
        <Route path="/projects" element={user ? <Navigate to="/dashboard/projects" replace /> : <Navigate to="/login" replace />} />
        <Route path="/teams" element={user ? <Navigate to="/dashboard/teams" replace /> : <Navigate to="/login" replace />} />
        <Route path="/employees" element={user ? <Navigate to="/dashboard/employees" replace /> : <Navigate to="/login" replace />} />
        <Route path="/time-tracker" element={user ? <Navigate to="/dashboard/time-tracker" replace /> : <Navigate to="/login" replace />} />
        <Route path="/daily-plans" element={user ? <Navigate to="/dashboard/daily-plans" replace /> : <Navigate to="/login" replace />} />
        <Route path="/meetings" element={user ? <Navigate to="/dashboard/meetings" replace /> : <Navigate to="/login" replace />} />
        <Route path="/chat" element={user ? <Navigate to="/dashboard/chat" replace /> : <Navigate to="/login" replace />} />
        <Route path="/users" element={user ? <Navigate to="/dashboard/users" replace /> : <Navigate to="/login" replace />} />
        <Route path="/reviews" element={user ? <Navigate to="/dashboard/reviews" replace /> : <Navigate to="/login" replace />} />
        <Route path="/analytics" element={user ? <Navigate to="/dashboard/analytics" replace /> : <Navigate to="/login" replace />} />
        <Route path="/audit-logs" element={user ? <Navigate to="/dashboard/audit-logs" replace /> : <Navigate to="/login" replace />} />
        <Route path="/settings" element={user ? <Navigate to="/dashboard/settings" replace /> : <Navigate to="/login" replace />} />
        <Route path="*" element={user ? <Navigate to="/dashboard" replace /> : <Navigate to="/" replace />} />
      </Routes>

      {incomingCall && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 sm:translate-x-0 sm:left-auto sm:right-6 sm:top-6 z-50 bg-[#0d131e]/95 backdrop-blur-2xl border border-[#00c5b5]/60 text-white p-3 sm:p-4 rounded-2xl shadow-2xl flex items-center gap-3 max-w-md w-[92%] sm:w-auto animate-in fade-in slide-in-from-top duration-300">
          <div className="relative shrink-0">
            <div className="size-10 rounded-full bg-[#071c46] border border-[#00c5b5] flex items-center justify-center font-bold text-sm text-white">
              {incomingCall.callerName ? incomingCall.callerName.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="absolute -inset-1 rounded-full border border-[#00c5b5] animate-ping opacity-60 pointer-events-none" />
          </div>

          <div className="flex-1 min-w-0">
            <span className="text-[10px] font-semibold text-[#19d6c6] uppercase tracking-wider block">
              Incoming Call
            </span>
            <h4 className="font-bold text-sm text-white truncate">
              {incomingCall.callerName || 'Colleague'}
            </h4>
            <p className="text-xs text-slate-300 truncate">
              {incomingCall.isGroupCall
                ? incomingCall.callType === 'video'
                  ? 'Group Video Call'
                  : 'Group Voice Call'
                : incomingCall.callType === 'video'
                  ? 'Video Call'
                  : 'Voice Call'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleAcceptIncomingCall}
              className="size-9 rounded-full bg-[#00c5b5] hover:bg-[#009e91] text-[#061638] flex items-center justify-center shadow-md transition-all"
              title="Accept Call"
            >
              <svg className="size-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2a1 1 0 011.11-.27c1.21.49 2.53.76 3.88.76a1 1 0 011 1V20a1 1 0 01-1 1C10.07 21 3 14.84 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.35.27 2.67.76 3.88a1 1 0 01-.27 1.11l-2.2 2.2z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={handleDeclineIncomingCall}
              className="size-9 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-md transition-all"
              title="Decline Call"
            >
              <svg className="size-4 rotate-[135deg]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2a1 1 0 011.11-.27c1.21.49 2.53.76 3.88.76a1 1 0 011 1V20a1 1 0 01-1 1C10.07 21 3 14.84 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.35.27 2.67.76 3.88a1 1 0 01-.27 1.11l-2.2 2.2z" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {acceptedDirectCall && (
        <DirectCallModal
          callType={acceptedDirectCall.type}
          recipient={acceptedDirectCall.recipient}
          currentUser={user}
          isIncoming={true}
          onClose={() => setAcceptedDirectCall(null)}
        />
      )}
    </ErrorBoundary>
  );
}

export default App;
