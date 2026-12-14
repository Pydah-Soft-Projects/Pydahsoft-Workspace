import Icon from './Icon';

export default function Sidebar({ activeTab, setActiveTab, user, onLogout }) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { id: 'users', label: 'User Creation', icon: 'user' },
    { id: 'create-task', label: 'Task Creation', icon: 'edit' },
    { id: 'assignments', label: 'Task Assignments', icon: 'dashboard' }
  ];

  return (
    <aside className="w-64 bg-[#061638] text-white flex flex-col justify-between min-h-screen p-4 border-r border-[#0b2452]">
      <div>
        <div className="flex items-center gap-2 mb-6 pb-4 border-b border-[#0b2452]">
          <span className="bg-[#00c5b5] text-[#061638] font-bold px-2 py-1 rounded text-sm">&lt;&gt;</span>
          <span className="font-bold text-base">PydahSoft Workspace</span>
        </div>

        <nav className="flex flex-col gap-2">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full text-left px-4 py-2.5 rounded font-medium text-sm transition-colors ${
                activeTab === item.id
                  ? 'bg-[#00c5b5] text-[#061638] font-bold'
                  : 'text-gray-300 hover:bg-[#0b2452] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon name={item.icon} className="w-4 h-4 shrink-0" />
                {item.label}
              </span>
            </button>
          ))}
        </nav>
      </div>

      <div className="pt-4 border-t border-[#0b2452]">
        <div className="mb-3 px-2">
          <p className="text-xs font-bold text-[#19d6c6]">{user?.name}</p>
          <p className="text-[11px] text-gray-400">Role: {user?.role?.toUpperCase()}</p>
        </div>
        <button
          onClick={onLogout}
          className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-3 rounded text-xs text-center"
        >
          Sign Out
        </button>
      </div>
    </aside>
  );
}
