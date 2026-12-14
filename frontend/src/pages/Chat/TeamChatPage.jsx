import React, { useState, useEffect, useRef } from 'react';
import { fetchApi } from '../../config/api';
import DirectCallModal from '../../components/Chat/DirectCallModal';

/* ─────────────────────────────────────────────
   Helpers
───────────────────────────────────────────── */
function formatTime(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function initial(name) {
  return (name || '?').charAt(0).toUpperCase();
}

const ROLE_COLORS = {
  superadmin: 'bg-purple-100 text-purple-700',
  superior:   'bg-indigo-100 text-indigo-700',
  manager:    'bg-blue-100 text-blue-700',
  teamlead:   'bg-[#e8fbf8] text-[#009e91]',
  employee:   'bg-gray-100 text-gray-500',
};
function rolePill(role) {
  return ROLE_COLORS[(role || 'employee').toLowerCase()] || ROLE_COLORS.employee;
}

/* ─────────────────────────────────────────────
   Icons
───────────────────────────────────────────── */
const BroadcastIcon = () => (
  <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
      d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
  </svg>
);
const TeamIcon = () => (
  <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
  </svg>
);
const VideoIcon = () => (
  <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
      d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
  </svg>
);
const PhoneIcon = () => (
  <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
      d="M3 5a2 2 0 012-2h2.28a1 1 0 01.95.684l1.1 3.3a1 1 0 01-.27 1.04L7.6 9.49a16 16 0 006.91 6.91l1.46-1.46a1 1 0 011.04-.27l3.3 1.1A1 1 0 0121 16.72V19a2 2 0 01-2 2h-1C9.16 21 3 14.84 3 7V5z" />
  </svg>
);
const BackIcon = () => (
  <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" />
  </svg>
);
const SendIcon = () => (
  <svg className="size-4 translate-x-px" fill="currentColor" viewBox="0 0 24 24">
    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
  </svg>
);
const SearchIcon = () => (
  <svg className="size-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

/* ─────────────────────────────────────────────
   Component
───────────────────────────────────────────── */
export default function TeamChatPage({ currentUser }) {
  const [staffList, setStaffList] = useState([]);
  const [teamsList, setTeamsList] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selected, setSelected] = useState({ type: 'all', data: null });
  const [search, setSearch] = useState('');
  const [text, setText] = useState('');
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [roleFilter, setRoleFilter] = useState('all');
  const [mobileView, setMobileView] = useState('list');
  const [activeCall, setActiveCall] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('pydahsoft_active_direct_call') || 'null'); }
    catch { return null; }
  });

  const [showInfo, setShowInfo] = useState(false);

  // Reset info panel when conversation changes
  useEffect(() => { setShowInfo(false); }, [selected.type, selected.data?._id]);
  const prevCountRef = useRef(0);
  const prevKeyRef = useRef('');
  const streamRef = useRef(null);

  useEffect(() => {
    activeCall
      ? sessionStorage.setItem('pydahsoft_active_direct_call', JSON.stringify(activeCall))
      : sessionStorage.removeItem('pydahsoft_active_direct_call');
  }, [activeCall]);

  /* Load data */
  useEffect(() => {
    fetchApi('/employees?purpose=chat').then(r => setStaffList(r.data || [])).catch(() => {});
    fetchApi('/teams').then(r => setTeamsList(r.data || [])).catch(() => {});
  }, []);

  const loadMessages = async (silent = false) => {
    if (!silent) setLoadingMsgs(true);
    try {
      const r = await fetchApi('/chat/messages');
      if (r.data) setMessages(r.data);
    } catch {}
    finally { if (!silent) setLoadingMsgs(false); }
  };

  useEffect(() => {
    loadMessages();
    const id = setInterval(() => loadMessages(true), 3000);
    return () => clearInterval(id);
  }, []);

  /* Auto-scroll */
  useEffect(() => {
    const el = streamRef.current;
    if (!el) return;
    const key = `${selected.type}:${selected.data?._id || 'all'}`;
    const changed = prevKeyRef.current !== key;
    const isNear = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    if (changed || (messages.length > prevCountRef.current && isNear)) {
      el.scrollTop = el.scrollHeight;
    }
    prevCountRef.current = messages.length;
    prevKeyRef.current = key;
  }, [messages, selected]);

  /* Filter messages */
  const visibleMsgs = messages.filter(msg => {
    if (selected.type === 'all') return msg.recipientType === 'all';
    if (selected.type === 'team' && selected.data)
      return msg.recipientType === 'team' && String(msg.teamId) === String(selected.data._id);
    if (selected.type === 'individual' && selected.data) {
      const me = String(currentUser?._id);
      const them = String(selected.data._id);
      return msg.recipientType === 'individual' &&
        ((String(msg.sender) === me && String(msg.recipientId) === them) ||
         (String(msg.sender) === them && String(msg.recipientId) === me));
    }
    return false;
  });

  /* Filter contacts */
  const visibleStaff = staffList.filter(emp => {
    const q = search.trim().toLowerCase();
    const matches = !q || [emp.name, emp.username, emp.role, emp.designation, emp.department]
      .some(v => (v || '').toLowerCase().includes(q));
    if (!matches) return false;
    const r = (emp.role || '').toLowerCase();
    if (roleFilter === 'admin')    return r.includes('admin') || r.includes('super');
    if (roleFilter === 'lead')     return r.includes('lead') || r.includes('superior') || r.includes('manager');
    if (roleFilter === 'employee') return !r.includes('admin') && !r.includes('super') && !r.includes('lead') && !r.includes('superior') && !r.includes('manager');
    return true;
  });

  /* Send */
  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      const r = await fetchApi('/chat/send', {
        method: 'POST',
        body: JSON.stringify({
          recipientType: selected.type,
          recipientId:   selected.type === 'individual' ? selected.data?._id : undefined,
          recipientName: selected.type === 'individual' ? selected.data?.name : undefined,
          teamId:        selected.type === 'team' ? selected.data?._id : undefined,
          teamName:      selected.type === 'team' ? selected.data?.name : undefined,
          message: text.trim(),
        }),
      });
      if (r.data) { setMessages(p => [...p, r.data]); setText(''); }
    } catch (err) { alert(err.message || 'Failed to send'); }
    finally { setSending(false); }
  };

  /* Header title */
  const headerTitle =
    selected.type === 'all'  ? 'Everyone' :
    selected.type === 'team' ? selected.data?.name :
                               selected.data?.name;
  const headerSub =
    selected.type === 'all'  ? 'Company broadcast' :
    selected.type === 'team' ? `${selected.data?.name} · team broadcast` :
                               selected.data?.role || 'Staff';

  /* ── SELECT helper ── */
  const pick = (type, data) => { setSelected({ type, data }); setMobileView('chat'); };

  /* ═══════════════════════════════════════════
     RENDER
  ═══════════════════════════════════════════ */
  return (
    <div className="chat-page h-[calc(100dvh-95px)] md:h-[calc(100vh-140px)] md:min-h-[550px] rounded-2xl border border-border flex flex-col md:flex-row overflow-hidden bg-background">

      {/* ══════════════════════════
          LEFT SIDEBAR
      ══════════════════════════ */}
      <div className={`${mobileView === 'chat' ? 'hidden md:flex' : 'flex'} flex-col w-full md:w-80 shrink-0 border-r border-border h-full overflow-hidden bg-background`}>

        {/* Sidebar header */}
        <div className="px-4 py-3 border-b border-border">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-foreground">Messages</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#009e91] bg-[#00c5b5]/10 border border-[#00c5b5]/25 rounded-full px-2 py-0.5">
              <span className="size-1.5 rounded-full bg-[#00c5b5] animate-pulse" />
              Live
            </span>
          </div>
        </div>

        {/* Everyone */}
        <div className="px-3 pt-2.5 pb-1.5 border-b border-border/60">
          <button
            type="button"
            onClick={() => pick('all', null)}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
              selected.type === 'all'
                ? 'bg-[#00c5b5]/10 text-foreground'
                : 'hover:bg-muted/60 text-foreground'
            }`}
          >
            <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${
              selected.type === 'all' ? 'bg-[#00c5b5] text-white' : 'bg-muted text-muted-foreground'
            }`}>
              <BroadcastIcon />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-foreground truncate">Everyone</p>
              <p className="text-[11px] text-muted-foreground truncate">Company broadcast</p>
            </div>
            {selected.type === 'all' && (
              <span className="size-2 rounded-full bg-[#00c5b5] shrink-0" />
            )}
          </button>
        </div>

        {/* Teams */}
        {teamsList.length > 0 && (
          <div className="px-3 pt-2.5 pb-1.5 border-b border-border/60">
            <p className="px-1 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Teams</p>
            <div className="flex flex-wrap gap-1.5">
              {teamsList.map(team => {
                const active = selected.type === 'team' && selected.data?._id === team._id;
                return (
                  <button
                    key={team._id}
                    type="button"
                    onClick={() => pick('team', team)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors border ${
                      active
                        ? 'bg-[#00c5b5] text-white border-[#00c5b5]'
                        : 'bg-background text-foreground border-border hover:border-[#00c5b5]/60 hover:bg-muted/50'
                    }`}
                  >
                    <TeamIcon />
                    {team.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Role filter */}
        <div className="px-3 pt-2 pb-2 border-b border-border/60">
          <div className="flex gap-1">
            {[
              { key: 'all',      label: 'All' },
              { key: 'admin',    label: 'Admins' },
              { key: 'lead',     label: 'Leads' },
              { key: 'employee', label: 'Staff' },
            ].map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => setRoleFilter(key)}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                  roleFilter === key
                    ? 'bg-foreground text-background'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Search */}
        <div className="px-3 pt-2.5 pb-2">
          <div className="relative">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground">
              <SearchIcon />
            </span>
            <input
              type="text"
              placeholder="Search…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full h-8 pl-7 pr-3 rounded-lg border border-border bg-muted/40 text-xs placeholder:text-muted-foreground focus:border-[#00c5b5] focus:bg-background focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Contact list */}
        <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-0.5 min-h-0">
          {visibleStaff.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">No contacts found</p>
          ) : (
            visibleStaff.map(emp => {
              const active = selected.type === 'individual' && selected.data?._id === emp._id;
              const isMe = emp._id === currentUser?._id;
              return (
                <button
                  key={emp._id}
                  type="button"
                  onClick={() => pick('individual', emp)}
                  className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                    active ? 'bg-[#00c5b5]/10' : 'hover:bg-muted/60'
                  }`}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#071c46] text-xs font-bold text-white">
                    {initial(emp.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-foreground truncate">
                      {emp.name}{isMe ? ' (You)' : ''}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">@{emp.username || emp.employeeId}</p>
                  </div>
                  <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase ${rolePill(emp.role)}`}>
                    {emp.role || 'staff'}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* ══════════════════════════
          RIGHT PANEL
      ══════════════════════════ */}
      <div className={`${mobileView === 'list' ? 'hidden md:flex' : 'flex'} flex-col flex-1 h-full overflow-hidden bg-background`}>

        {/* Chat header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile back */}
            <button
              type="button"
              onClick={() => setMobileView('list')}
              className="md:hidden flex size-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground transition-colors shrink-0"
            >
              <BackIcon />
            </button>

            <span className={`hidden md:flex size-9 shrink-0 items-center justify-center rounded-xl ${
              selected.type === 'individual'
                ? 'bg-[#071c46] text-white text-sm font-bold'
                : 'bg-[#00c5b5]/12 text-[#009e91]'
            }`}>
              {selected.type === 'individual'
                ? initial(selected.data?.name)
                : selected.type === 'team' ? <TeamIcon /> : <BroadcastIcon />}
            </span>

            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground truncate">{headerTitle}</p>
              <p className="text-[11px] text-muted-foreground truncate">{headerSub}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={!!activeCall}
              onClick={() => setActiveCall({ type: 'video', recipient: selected })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted/60 disabled:opacity-40 transition-colors"
            >
              <VideoIcon /> <span className="hidden sm:inline">Video</span>
            </button>
            <button
              type="button"
              disabled={!!activeCall}
              onClick={() => setActiveCall({ type: 'voice', recipient: selected })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted/60 disabled:opacity-40 transition-colors"
            >
              <PhoneIcon /> <span className="hidden sm:inline">Voice</span>
            </button>
            {selected.type === 'individual' && selected.data && (
              <button
                type="button"
                onClick={() => setShowInfo(v => !v)}
                title="View profile"
                className={`flex size-8 items-center justify-center rounded-lg border transition-colors ${
                  showInfo
                    ? 'border-[#00c5b5] bg-[#00c5b5]/10 text-[#009e91]'
                    : 'border-border text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                }`}
              >
                <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Body: messages + optional info panel */}
        <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* Messages stream */}
        <div ref={streamRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3 min-h-0 bg-muted/20">
          {loadingMsgs && visibleMsgs.length === 0 ? (
            <div className="flex items-center justify-center h-full text-xs text-muted-foreground">
              Loading…
            </div>
          ) : visibleMsgs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-2 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <svg className="size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </span>
              <p className="text-sm font-semibold text-foreground">No messages yet</p>
              <p className="text-xs text-muted-foreground">Send the first message below</p>
            </div>
          ) : (
            <>
              {/* Date divider */}
              <div className="flex items-center gap-3 my-2">
                <div className="flex-1 h-px bg-border" />
                <span className="text-[10px] font-semibold text-muted-foreground px-1">Today</span>
                <div className="flex-1 h-px bg-border" />
              </div>

              {visibleMsgs.map((msg) => {
                const isMe = String(msg.sender) === String(currentUser?._id);

                /* Call log bubble */
                if (msg.message?.startsWith('CALL_LOG|')) {
                  const [, logType, logStatus] = msg.message.split('|');
                  return (
                    <div key={msg._id || msg.createdAt} className="flex justify-center">
                      <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 text-[11px] text-muted-foreground">
                        {logType === 'video' ? <VideoIcon /> : <PhoneIcon />}
                        <span>{logStatus || 'Call ended'}</span>
                        <span className="text-[10px]">{formatTime(msg.createdAt)}</span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg._id || msg.createdAt} className={`flex items-end gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                    {/* Avatar */}
                    <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold mb-0.5 ${
                      isMe ? 'bg-[#00c5b5] text-white' : 'bg-[#071c46] text-white'
                    }`}>
                      {initial(msg.senderName || (isMe ? currentUser?.name : 'S'))}
                    </span>

                    <div className={`flex flex-col gap-0.5 max-w-[70%] ${isMe ? 'items-end' : 'items-start'}`}>
                      {/* Name + time — only in group/broadcast */}
                      {selected.type !== 'individual' && (
                        <div className={`flex items-center gap-1.5 px-1 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                          <span className="text-[11px] font-semibold text-foreground">
                            {isMe ? 'You' : (msg.senderName || 'Staff')}
                          </span>
                          {msg.senderRole && (
                            <span className={`rounded px-1 py-px text-[9px] font-bold uppercase ${rolePill(msg.senderRole)}`}>
                              {msg.senderRole}
                            </span>
                          )}
                          <span className="text-[10px] text-muted-foreground">{formatTime(msg.createdAt)}</span>
                        </div>
                      )}

                      {/* Bubble */}
                      <div className={`rounded-2xl px-3.5 py-2 text-xs leading-relaxed break-words ${
                        isMe
                          ? 'bg-[#00c5b5] text-white rounded-br-sm'
                          : 'bg-background border border-border text-foreground rounded-bl-sm'
                      }`}>
                        {msg.message}
                      </div>

                      {/* Time for DM */}
                      {selected.type === 'individual' && (
                        <span className="text-[10px] text-muted-foreground px-1">
                          {formatTime(msg.createdAt)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* Info panel */}
        {showInfo && selected.type === 'individual' && selected.data && (() => {
          const p = selected.data;
          const ROLE_LABEL = {
            superadmin: 'Super Admin', superior: 'Superior', manager: 'Manager',
            teamlead: 'Team Lead', employee: 'Employee',
          };
          const rows = [
            { label: 'Role',        value: ROLE_LABEL[p.role?.toLowerCase()] || p.role || 'Employee', highlight: true },
            { label: 'Designation', value: p.designation || '—' },
            { label: 'Department',  value: p.department  || '—' },
            { label: 'Employee ID', value: p.employeeId  || '—', mono: true },
            { label: 'Username',    value: `@${p.username || p.employeeId || '—'}` },
            { label: 'Email',       value: p.email  || '—' },
            { label: 'Phone',       value: p.phone  || '—' },
            { label: 'Status',      value: p.status || 'Active', status: true },
          ];
          return (
            <div className="hidden lg:flex flex-col w-64 shrink-0 border-l border-border bg-background overflow-y-auto">
              {/* Profile hero */}
              <div className="flex flex-col items-center gap-2 px-5 py-5 border-b border-border">
                <span className="flex size-14 items-center justify-center rounded-full bg-[#071c46] text-xl font-bold text-white">
                  {initial(p.name)}
                </span>
                <div className="text-center">
                  <p className="text-sm font-bold text-foreground leading-tight">{p.name}</p>
                  <span className={`mt-1 inline-block rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${rolePill(p.role)}`}>
                    {ROLE_LABEL[p.role?.toLowerCase()] || p.role || 'Employee'}
                  </span>
                </div>
              </div>

              {/* Detail rows */}
              <div className="px-4 py-3 space-y-3">
                {rows.slice(1).map(({ label, value, mono, status }) => (
                  <div key={label}>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-0.5">{label}</p>
                    {status ? (
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        (value || '').toLowerCase() === 'active'
                          ? 'text-[#009e91]' : 'text-rose-500'
                      }`}>
                        <span className={`size-1.5 rounded-full ${
                          (value || '').toLowerCase() === 'active'
                            ? 'bg-[#00c5b5]' : 'bg-rose-500'
                        }`} />
                        {value}
                      </span>
                    ) : (
                      <p className={`text-xs text-foreground ${mono ? 'font-mono' : 'font-medium'} break-all`}>
                        {value}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        </div>{/* end body flex */}

        {/* Input bar */}
        <div className="shrink-0 px-4 py-3 border-t border-border bg-background">
          <form onSubmit={handleSend} className="flex items-center gap-2.5">
            <input
              type="text"
              value={text}
              onChange={e => setText(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(e); }}}
              inputMode="text"
              enterKeyHint="send"
              autoComplete="off"
              placeholder={
                selected.type === 'all'  ? 'Message everyone…' :
                selected.type === 'team' ? `Message ${selected.data?.name}…` :
                                           `Message ${selected.data?.name}…`
              }
              className="flex-1 h-9 rounded-xl border border-border bg-muted/40 px-3.5 text-xs placeholder:text-muted-foreground focus:border-[#00c5b5] focus:bg-background focus:outline-none transition-colors"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#00c5b5] text-white hover:bg-[#009e91] disabled:opacity-40 transition-colors"
            >
              {sending
                ? <div className="size-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : <SendIcon />}
            </button>
          </form>
        </div>
      </div>

      {activeCall && (
        <DirectCallModal
          callType={activeCall.type}
          recipient={activeCall.recipient}
          currentUser={currentUser}
          onClose={() => setActiveCall(null)}
        />
      )}
    </div>
  );
}
