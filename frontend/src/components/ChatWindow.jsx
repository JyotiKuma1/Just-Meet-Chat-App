import { useEffect, useRef, useState } from 'react';
import CopyKeyBadge from './CopyKeyBadge';
import { UserAvatar } from './UserAvatar';

const formatTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const ChatWindow = ({
  user,
  channel,
  messages,
  onlineCount,
  wsStatus,
  wsError,
  onSend,
  onOpenSidebar,
  onBackToLobby,
}) => {
  const [newMessage, setNewMessage] = useState('');
  const chatEndRef = useRef(null);

  const handleSend = () => {
    if (newMessage.trim() && wsStatus === 'connected') {
      onSend(newMessage.trim());
      setNewMessage('');
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const statusBadge =
    wsStatus === 'connected'
      ? 'bg-emerald-100 text-emerald-700'
      : wsStatus === 'connecting'
      ? 'bg-amber-100 text-amber-700'
      : 'bg-red-100 text-red-700';

  return (
    <div className="flex-1 flex flex-col bg-white h-full overflow-hidden">
      {/* Header */}
      <header className="border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-3 bg-white flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenSidebar}
            className="md:hidden text-xs font-medium border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-50"
          >
            Channels
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-semibold text-slate-900 truncate"># {channel.name}</h2>
              <CopyKeyBadge joinKey={channel.joinKey} />
              {onlineCount > 0 && (
                <span className="text-xs text-slate-500 shrink-0">• {onlineCount} active</span>
              )}
            </div>
            {channel.description && (
              <p className="text-xs text-slate-500 truncate mt-0.5">{channel.description}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-[11px] font-medium px-2.5 py-1 rounded-full ${statusBadge}`}>
            {wsStatus === 'connected'
              ? 'Connected'
              : wsStatus === 'connecting'
              ? 'Connecting...'
              : 'Reconnecting...'}
          </span>
          <button
            type="button"
            onClick={onBackToLobby}
            className="hidden sm:inline-block text-xs text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg px-2.5 py-1 hover:bg-slate-50"
          >
            Switch Channel
          </button>
        </div>
      </header>

      {wsError && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-2 text-xs text-red-700">
          {wsError}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 bg-slate-50">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 px-4">
            <div className="w-10 h-10 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center font-bold mb-2">
              #
            </div>
            <p className="text-sm font-semibold text-slate-700">Welcome to #{channel.name}</p>
            <p className="text-xs text-slate-400 mt-1 mb-3">
              Share the channel key below to invite others, or start chatting right away.
            </p>
            <CopyKeyBadge joinKey={channel.joinKey} />
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isOwn =
              (msg.sender && msg.sender === user.id) ||
              (msg.senderEmail && msg.senderEmail === user.email);

            return (
              <div
                key={msg._id || idx}
                className={`flex items-end gap-2 ${isOwn ? 'justify-end' : 'justify-start'}`}
              >
                {!isOwn && (
                  <UserAvatar name={msg.username} avatar={msg.senderAvatar} size="sm" />
                )}
                <div
                  className={`max-w-[75%] rounded-xl px-3.5 py-2 shadow-sm ${
                    isOwn
                      ? 'bg-blue-600 text-white rounded-br-sm'
                      : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-0.5">
                    <span
                      className={`text-xs font-semibold ${
                        isOwn ? 'text-blue-100' : 'text-slate-700'
                      }`}
                    >
                      {msg.username}
                    </span>
                    <span
                      className={`text-[10px] ${
                        isOwn ? 'text-blue-200' : 'text-slate-400'
                      }`}
                    >
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>
                  <p className="text-sm whitespace-pre-wrap break-words">{msg.message}</p>
                </div>
              </div>
            );
          })
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Composer */}
      <div className="p-3 sm:p-4 border-t border-slate-200 bg-white flex gap-2">
        <input
          className="border border-slate-300 rounded-lg w-full px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
          value={newMessage}
          placeholder={`Message #${channel.name}...`}
          onChange={(e) => setNewMessage(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          disabled={wsStatus !== 'connected'}
        />
        <button
          type="button"
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition shrink-0"
          onClick={handleSend}
          disabled={wsStatus !== 'connected' || !newMessage.trim()}
        >
          Send
        </button>
      </div>
    </div>
  );
};

export default ChatWindow;
