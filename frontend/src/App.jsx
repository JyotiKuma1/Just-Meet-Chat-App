import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchMe } from './api';
import AuthScreen from './components/AuthScreen';
import ChannelLobby from './components/ChannelLobby';
import ChannelSidebar from './components/ChannelSidebar';
import ChatWindow from './components/ChatWindow';
import ProfileSetupScreen from './components/ProfileSetupScreen';

const TOKEN_STORAGE_KEY = 'chat_app_token';

const getWebSocketBaseUrl = () => {
  if (import.meta.env.VITE_WS_URL) {
    return import.meta.env.VITE_WS_URL;
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
};

const App = () => {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || '');
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [editingProfile, setEditingProfile] = useState(false);

  const [channels, setChannels] = useState([]);
  const [activeChannel, setActiveChannel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [onlineCounts, setOnlineCounts] = useState({});
  const [wsStatus, setWsStatus] = useState('disconnected');
  const [wsError, setWsError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const socketRef = useRef(null);
  const activeChannelRef = useRef(null);

  useEffect(() => {
    activeChannelRef.current = activeChannel;
  }, [activeChannel]);

  // Restore persisted JWT session on initial mount
  useEffect(() => {
    if (!token) {
      setUser(null);
      setCheckingSession(false);
      return;
    }

    let active = true;
    fetchMe(token)
      .then((data) => {
        if (active) {
          setUser(data.user);
        }
      })
      .catch(() => {
        if (active) {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken('');
          setUser(null);
        }
      })
      .finally(() => {
        if (active) {
          setCheckingSession(false);
        }
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleAuthenticated = useCallback(({ token: newToken, user: authedUser }) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    setToken(newToken);
    setUser(authedUser);
    setEditingProfile(false);
    setActiveChannel(null);
    setMessages([]);
  }, []);

  const handleProfileSaved = useCallback(({ token: refreshedToken, user: updatedUser }) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, refreshedToken);
    setToken(refreshedToken);
    setUser(updatedUser);
    setEditingProfile(false);
  }, []);

  const handleSignOut = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    socketRef.current?.close();
    socketRef.current = null;
    setToken('');
    setUser(null);
    setEditingProfile(false);
    setActiveChannel(null);
    setChannels([]);
    setMessages([]);
    setWsStatus('disconnected');
    setWsError('');
  }, []);

  // Maintain authenticated WebSocket connection once user completes profile details
  useEffect(() => {
    if (!token || !user || !user.profileCompleted) return;

    let unmounted = false;
    let reconnectTimer = null;

    const connect = () => {
      if (unmounted) return;
      setWsStatus('connecting');
      const wsUrl = `${getWebSocketBaseUrl()}?token=${encodeURIComponent(token)}`;
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        if (unmounted || socketRef.current !== socket) return;
        setWsStatus('connected');
        setWsError('');
        if (activeChannelRef.current) {
          socket.send(
            JSON.stringify({
              type: 'joinChannel',
              channelId: activeChannelRef.current.id,
            })
          );
        }
      };

      socket.onmessage = (event) => {
        if (unmounted || socketRef.current !== socket) return;
        let data;
        try {
          data = JSON.parse(event.data);
        } catch {
          return;
        }

        const currentChannelId = activeChannelRef.current?.id;

        if (data.type === 'chatHistory') {
          if (data.channelId === currentChannelId) {
            setMessages(data.messages || []);
          }
        } else if (data.type === 'message') {
          if (data.channelId === currentChannelId) {
            setMessages((prev) => [...prev, data.message]);
          }
        } else if (data.type === 'presence') {
          setOnlineCounts((prev) => ({
            ...prev,
            [data.channelId]: data.onlineCount,
          }));
        } else if (data.type === 'error') {
          setWsError(data.error || 'WebSocket error');
        }
      };

      socket.onclose = (event) => {
        if (unmounted || socketRef.current !== socket) return;
        setWsStatus('disconnected');
        if (event.code === 4001) {
          handleSignOut();
          return;
        }
        reconnectTimer = setTimeout(connect, 2000);
      };

      socket.onerror = () => {
        if (unmounted || socketRef.current !== socket) return;
        setWsStatus('disconnected');
      };
    };

    connect();

    return () => {
      unmounted = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, [token, user, handleSignOut]);

  // Join selected channel room whenever activeChannel changes
  const handleSelectChannel = useCallback((channel) => {
    setActiveChannel(channel);
    setMessages([]);
    setWsError('');
    setChannels((prev) => {
      if (prev.some((c) => c.id === channel.id)) return prev;
      return [channel, ...prev];
    });

    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: 'joinChannel',
          channelId: channel.id,
        })
      );
    }
  }, []);

  const handleSendMessage = useCallback(
    (msgText) => {
      if (!activeChannel || socketRef.current?.readyState !== WebSocket.OPEN) return;
      socketRef.current.send(
        JSON.stringify({
          type: 'message',
          channelId: activeChannel.id,
          message: msgText,
        })
      );
    },
    [activeChannel]
  );

  if (checkingSession) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-100 text-sm text-slate-500">
        Restoring session...
      </div>
    );
  }

  // Step 1: Login / Create Account Page
  if (!user) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  // Step 2: User Details Page (Name & Display Name)
  if (!user.profileCompleted || editingProfile) {
    return (
      <ProfileSetupScreen
        user={user}
        token={token}
        isEditing={editingProfile && user.profileCompleted}
        onProfileSaved={handleProfileSaved}
        onCancel={() => setEditingProfile(false)}
        onSignOut={handleSignOut}
      />
    );
  }

  // Step 3: Create Personal Channel or Join Existing Channel with Unique Key
  if (!activeChannel) {
    return (
      <ChannelLobby
        user={user}
        token={token}
        onSelectChannel={handleSelectChannel}
        onEditProfile={() => setEditingProfile(true)}
        onSignOut={handleSignOut}
      />
    );
  }

  // Step 4: Active Channel Chat
  const activeOnlineCount =
    onlineCounts[activeChannel.id] ?? activeChannel.onlineCount ?? 0;

  return (
    <div className="h-screen w-screen flex bg-slate-100 overflow-hidden">
      <ChannelSidebar
        user={user}
        token={token}
        activeChannel={activeChannel}
        channels={channels}
        onChannelsLoaded={setChannels}
        onSelectChannel={handleSelectChannel}
        onBackToLobby={() => setActiveChannel(null)}
        onEditProfile={() => setEditingProfile(true)}
        onSignOut={handleSignOut}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <ChatWindow
        user={user}
        channel={activeChannel}
        messages={messages}
        onlineCount={activeOnlineCount}
        wsStatus={wsStatus}
        wsError={wsError}
        onSend={handleSendMessage}
        onOpenSidebar={() => setSidebarOpen(true)}
        onBackToLobby={() => setActiveChannel(null)}
      />
    </div>
  );
};

export default App;
