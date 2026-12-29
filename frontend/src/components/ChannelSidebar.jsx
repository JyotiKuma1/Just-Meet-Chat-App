import { useEffect, useState } from 'react';
import { joinChannelByKey, searchChannels } from '../api';
import CreateChannelForm from './CreateChannelForm';
import { UserAvatar } from './UserAvatar';

const ChannelSidebar = ({
  user,
  token,
  activeChannel,
  channels,
  onChannelsLoaded,
  onSelectChannel,
  onBackToLobby,
  onEditProfile,
  onSignOut,
  isOpen,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [panelMode, setPanelMode] = useState(null); // null | 'create' | 'join'
  const [joinKeyInput, setJoinKeyInput] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const data = await searchChannels(token, query, 'mine');
        if (active) {
          onChannelsLoaded(data.channels || []);
        }
      } catch {
        // Keep previous list on transient error
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [token, query, onChannelsLoaded]);

  const handleCreated = (channel) => {
    setPanelMode(null);
    onSelectChannel(channel);
    onClose();
  };

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    const cleaned = joinKeyInput.trim().toUpperCase();
    if (!cleaned) {
      setJoinError('Enter a channel key');
      return;
    }
    setJoinError('');
    setJoining(true);
    try {
      const { channel } = await joinChannelByKey(token, cleaned);
      setJoinKeyInput('');
      setPanelMode(null);
      onSelectChannel(channel);
      onClose();
    } catch (err) {
      setJoinError(err.message || 'Invalid channel key');
    } finally {
      setJoining(false);
    }
  };

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-black/40 z-20 md:hidden" onClick={onClose} />
      )}

      <aside
        className={`fixed md:static inset-y-0 left-0 z-30 w-72 bg-slate-900 text-slate-100 flex flex-col transition-transform duration-200 ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Sidebar Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-md bg-blue-600 text-white font-bold flex items-center justify-center text-sm">
              #
            </span>
            <span className="font-semibold text-white">Your Channels</span>
          </div>
          <button
            type="button"
            onClick={onBackToLobby}
            className="text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded-md transition"
          >
            Channel Hub
          </button>
        </div>

        {/* Search & Quick Actions */}
        <div className="p-3 space-y-2 border-b border-slate-800">
          <input
            type="text"
            className="w-full bg-slate-800 text-slate-100 placeholder-slate-400 border border-slate-700 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="Filter joined channels..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setPanelMode((prev) => (prev === 'create' ? null : 'create'))}
              className="flex-1 text-center text-[11px] font-medium text-blue-300 bg-slate-800 hover:bg-slate-700 rounded-md py-1.5 transition"
            >
              {panelMode === 'create' ? '× Cancel' : '+ New Personal'}
            </button>
            <button
              type="button"
              onClick={() => {
                setJoinError('');
                setPanelMode((prev) => (prev === 'join' ? null : 'join'));
              }}
              className="flex-1 text-center text-[11px] font-medium text-emerald-300 bg-slate-800 hover:bg-slate-700 rounded-md py-1.5 transition"
            >
              {panelMode === 'join' ? '× Cancel' : 'Join by Key'}
            </button>
          </div>

          {panelMode === 'create' && (
            <div className="bg-slate-800/90 rounded-lg p-2.5 text-slate-900">
              <CreateChannelForm token={token} compact onCreated={handleCreated} />
            </div>
          )}

          {panelMode === 'join' && (
            <form onSubmit={handleJoinSubmit} className="bg-slate-800/90 rounded-lg p-2.5 space-y-2">
              {joinError && <p className="text-[11px] text-red-400">{joinError}</p>}
              <input
                type="text"
                className="w-full bg-slate-900 text-white placeholder-slate-400 border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono uppercase focus:outline-none focus:ring-1 focus:ring-emerald-500"
                placeholder="CH-XXXX-XXXX"
                value={joinKeyInput}
                onChange={(e) => setJoinKeyInput(e.target.value.toUpperCase())}
                disabled={joining}
              />
              <button
                type="submit"
                disabled={joining}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium py-1.5 rounded transition"
              >
                {joining ? 'Joining...' : 'Join Channel'}
              </button>
            </form>
          )}
        </div>

        {/* Channel List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {channels.length === 0 ? (
            <p className="text-xs text-slate-400 px-2 py-4 text-center">No joined channels</p>
          ) : (
            channels.map((ch) => {
              const isActive = ch.id === activeChannel?.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    onSelectChannel(ch);
                    onClose();
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center justify-between gap-2 transition ${
                    isActive
                      ? 'bg-blue-600 text-white font-medium'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="truncate"># {ch.name}</span>
                  {ch.onlineCount > 0 && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                        isActive ? 'bg-blue-500 text-white' : 'bg-slate-800 text-emerald-400'
                      }`}
                    >
                      {ch.onlineCount}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* User Footer */}
        <div className="p-3 border-t border-slate-800 space-y-2">
          <div className="flex items-center gap-2 min-w-0">
            <UserAvatar name={user.displayName || user.name} avatar={user.avatar} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">
                {user.displayName || user.name}
              </div>
              <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
            </div>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={onEditProfile}
              className="flex-1 text-[11px] text-slate-300 hover:text-white border border-slate-700 rounded py-1 hover:bg-slate-800"
            >
              Edit Details
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="flex-1 text-[11px] text-slate-300 hover:text-white border border-slate-700 rounded py-1 hover:bg-slate-800"
            >
              Sign Out
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default ChannelSidebar;
