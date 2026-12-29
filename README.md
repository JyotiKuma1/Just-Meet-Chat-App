# Just Meet — Real-Time Channel Chat Application

A full-stack real-time multi-channel chat application featuring email/password authentication, JWT sessions, user profile onboarding, personal channel creation with unique join keys, and persistent MongoDB chat history.

---

## 🧩 Tech Stack

- **Frontend**: React.js (with Vite) + TailwindCSS
- **Backend**: Node.js + Express.js + WebSocket (`ws`) + `jsonwebtoken`
- **Database**: MongoDB (via Mongoose)

---

## 🚀 User Flow & Features

1. **Sign In / Create Account Page**: Register or sign in with email and password (`POST /api/auth/register`, `POST /api/auth/login`) using scrypt password hashing and signed JWT session tokens.
2. **User Details Page**: After signing up, complete or update your **Full Name** and **Display Name** (`PUT /api/auth/profile`), which issues a refreshed JWT.
3. **Create or Join Channel**:
   - **Create a Personal Channel**: Automatically allots a unique channel key (e.g. `CH-XXXX-XXXX`) that you can copy and share.
   - **Join an Existing Channel**: Enter a channel's unique key (`POST /api/channels/join`) to unlock membership and start chatting, or search/browse channels.
4. **Real-Time Channel Chat**: WebSocket rooms (`/ws?token=<JWT>`) verify JWT authentication and channel membership, load the last 50 messages, and broadcast live messages per channel.

---

## 📁 Project Structure

```
project-root/
├── backend/
│   ├── db/connect.js
│   ├── middleware/auth.js
│   ├── models/
│   │   ├── Channel.js
│   │   ├── Message.js
│   │   └── User.js
│   ├── routes/
│   │   ├── auth.js
│   │   └── channels.js
│   ├── utils/
│   │   ├── channelKey.js
│   │   ├── jwt.js
│   │   └── password.js
│   ├── websocket/websocket.js
│   ├── Dockerfile
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── public/
│   │   └── logo.svg
│   ├── src/
│   │   ├── components/
│   │   │   ├── AuthScreen.jsx
│   │   │   ├── BrandLogo.jsx
│   │   │   ├── ChannelLobby.jsx
│   │   │   ├── ChannelSidebar.jsx
│   │   │   ├── ChatWindow.jsx
│   │   │   ├── CopyKeyBadge.jsx
│   │   │   ├── CreateChannelForm.jsx
│   │   │   ├── ProfileSetupScreen.jsx
│   │   │   └── UserAvatar.jsx
│   │   ├── api.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── tailwind.config.js
│   ├── index.html
│   └── package.json
├── .env.example
└── docker-compose.yml
```

---

## 🛠️ How to Run

### 🐳 With Docker Compose (Recommended)

Copy `.env.example` to `.env` (or configure `MONGO_URI` and `JWT_SECRET`), then run:

```bash
docker compose up -d --build
```

- **Frontend**: `http://localhost:5173` (Nginx serves the React build and proxies `/api` and `/ws` to the backend)
- **Backend**: `http://localhost:5000` (HTTP health endpoint at `/health`, REST API at `/api/*`, WebSocket server)

To stop the stack:

```bash
docker compose down
```

### ⚙️ Local Backend

```bash
cd backend
npm install
node server.js
```

### 🎨 Local Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## ⚙️ API & WebSocket Protocol

### REST Endpoints

- `POST /api/auth/register` — Register `{ email, password }` and issue JWT
- `POST /api/auth/login` — Sign in `{ email, password }` and issue JWT
- `PUT /api/auth/profile` — Save `{ name, displayName }` and issue refreshed JWT (Bearer JWT)
- `GET /api/auth/me` — Fetch current authenticated user (Bearer JWT)
- `GET /api/channels?scope=all|mine&q=<search>` — Search or list channels (`joinKey` only visible to members)
- `POST /api/channels` — Create personal channel `{ name, description }` and allot unique `joinKey`
- `POST /api/channels/join` — Join an existing channel using `{ joinKey }`

### WebSocket (`/ws?token=<JWT>`)

Sent from Client:
```json
{ "type": "joinChannel", "channelId": "..." }
{ "type": "message", "channelId": "...", "message": "Hello!" }
```

Received from Server:
```json
{ "type": "chatHistory", "channelId": "...", "messages": [ ... ] }
{ "type": "message", "channelId": "...", "message": { "username": "...", "message": "Hello!", "timestamp": "..." } }
{ "type": "presence", "channelId": "...", "onlineCount": 2 }
```
