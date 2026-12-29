import { useEffect, useRef, useState } from 'react';
import { joinChannelByKey, searchChannels } from '../api';
import CopyKeyBadge from './CopyKeyBadge';
import CreateChannelForm from './CreateChannelForm';
import { UserAvatar } from './UserAvatar';

const ChannelLobby = ({ user, token, onSelectChannel, onEditProfile, onSignOut }) => {
  const [joinKey, setJoinKey] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [channels, setChannels] = useState([]);
  const [loadingChannels, setLoadingChannels] = useState(true);
  const [listError, setListError] = useState('');
  const [selectedPromptChannel, setSelectedPromptChannel] = useState(null);

  const keyInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoadingChannels(true);
      setListError('');
      try {
        const data = await searchChannels(token, searchQuery, 'all');
        if (active) {
          setChannels(data.channels || []);
        }
      } catch (err) {
        if (active) {
          setListError(err.message || 'Failed to load channels');
        }
      } finally {
        if (active) {
          setLoadingChannels(false);
        }
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [token, searchQuery]);

  const handleJoinByKey = async (e) => {
    e.preventDefault();
    const cleaned = joinKey.trim().toUpperCase();
    if (!cleaned) {
      setJoinError('Please enter a unique channel key');
      return;
    }

    setJoinError('');
    setJoining(true);
    try {
      const { channel } = await joinChannelByKey(token, cleaned);
      setJoinKey('');
      setSelectedPromptChannel(null);
      onSelectChannel(channel);
    } catch (err) {
      setJoinError(err.message || 'Could not join channel with that key');
    } finally {
      setJoining(false);
    }
  };

  const myChannels = channels.filter((c) => c.isMember);
  const otherChannels = channels.filter((c) => !c.isMember);

  return (
    <div className="min-h-screen w-screen bg-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-bold flex items-center justify-center">
            #
          </div>
          <span className="font-semibold text-slate-900 text-lg">Chat App</span>
          <span className="hidden md:inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
            JWT Session Active
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2">
            <UserAvatar name={user.displayName || user.name} avatar={user.avatar} size="md" />
            <div className="hidden sm:block leading-tight">
              <div className="text-sm font-semibold text-slate-800">
                {user.displayName || user.name}
              </div>
              <div className="text-xs text-slate-500">
                {user.name} · {user.email}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onEditProfile}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-300 rounded-lg px-2.5 py-1.5 hover:bg-slate-50 transition"
          >
            Edit Details
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-300 rounded-lg px-2.5 py-1.5 hover:bg-slate-50 transition"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400 mb-2">
            <span className="text-emerald-600 font-semibold">1. Sign In</span>
            <span>→</span>
            <span className="text-emerald-600 font-semibold">2. Your Details</span>
            <span>→</span>
            <span className="text-blue-600 font-semibold">3. Create or Join Channel</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome, {user.displayName || user.name}!
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Create your own personal channel (with an allotted unique key) or join an existing
            channel using its unique key.
          </p>
        </div>

        {/* Primary Starting Choice: Create Personal Channel vs Join with Unique Key */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {/* Option 1: Create Personal Channel */}
          <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-1">
              Create a Personal Channel
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Every channel is allotted a unique key so you can invite others to join and chat.
            </p>
            <CreateChannelForm token={token} onCreated={onSelectChannel} />
          </section>

          {/* Option 2: Join Existing Channel via Unique Key */}
          <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-1">
              Join an Existing Channel
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              {selectedPromptChannel
                ? `Enter the unique key for #${selectedPromptChannel.name} to join.`
                : 'Enter the unique channel key shared with you to join and start chatting.'}
            </p>

            <form onSubmit={handleJoinByKey} className="space-y-4">
              {joinError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {joinError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Unique Channel Key
                </label>
                <input
                  ref={keyInputRef}
                  type="text"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-mono uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g. CH-ABCD-1234"
                  value={joinKey}
                  onChange={(e) => setJoinKey(e.target.value.toUpperCase())}
                  disabled={joining}
                />
              </div>

              <button
                type="submit"
                disabled={joining}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium py-2.5 px-4 rounded-lg text-sm transition"
              >
                {joining ? 'Verifying Key & Joining...' : 'Join Channel with Key'}
              </button>
            </form>
          </section>
        </div>

        {/* Joined / Personal Channels & Search Existing Channels */}
        <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Your Channels &amp; Channel Directory
              </h2>
              <p className="text-xs text-slate-500">
                Re-open channels you created/joined, copy keys to share, or search pre-existing
                channels.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <input
                type="text"
                className="w-full border border-slate-300 rounded-lg pl-3 pr-14 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Search channels..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-700"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {listError && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
              {listError}
            </div>
          )}

          {loadingChannels ? (
            <div className="py-8 text-center text-sm text-slate-400">Loading channels...</div>
          ) : channels.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
              {searchQuery.trim()
                ? `No channels match "${searchQuery.trim()}".`
                : 'No channels yet. Create a personal channel above to get started!'}
            </div>
          ) : (
            <div className="space-y-5">
              {myChannels.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                    Your Personal &amp; Joined Channels ({myChannels.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {myChannels.map((ch) => (
                      <div
                        key={ch.id}
                        className="border border-slate-200 hover:border-blue-300 rounded-lg p-3.5 flex flex-col justify-between gap-3 bg-slate-50/50"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900 truncate">
                              # {ch.name}
                            </span>
                            {ch.onlineCount > 0 && (
                              <span className="text-[11px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-medium shrink-0">
                                {ch.onlineCount} online
                              </span>
                            )}
                          </div>
                          {ch.description && (
                            <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                              {ch.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <CopyKeyBadge joinKey={ch.joinKey} />
                          <button
                            type="button"
                            onClick={() => onSelectChannel(ch)}
                            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition ml-auto"
                          >
                            Open Chat →
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {otherChannels.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                    Other Pre-Existing Channels ({otherChannels.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {otherChannels.map((ch) => (
                      <div
                        key={ch.id}
                        className="border border-slate-200 rounded-lg p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900 truncate">
                              # {ch.name}
                            </span>
                            <span className="text-[10px] bg-amber-50 border border-amber-200 text-amber-700 px-1.5 py-0.5 rounded">
                              Key required
                            </span>
                          </div>
                          {ch.description && (
                            <p className="text-xs text-slate-500 mt-0.5 truncate">
                              {ch.description}
                            </p>
                          )}
                          <p className="text-[11px] text-slate-400 mt-1">
                            By {ch.createdByName || 'System'} · {ch.memberCount} member
                            {ch.memberCount === 1 ? '' : 's'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPromptChannel(ch);
                            setJoinError('');
                            keyInputRef.current?.focus();
                          }}
                          className="shrink-0 border border-emerald-600 text-emerald-700 hover:bg-emerald-50 text-xs font-medium px-3 py-1.5 rounded-lg transition"
                        >
                          Enter Key
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default ChannelLobby;
