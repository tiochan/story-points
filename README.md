[![Build Status](https://ka-jenkins.ets.mpi-internal.com/buildStatus/icon?job=eBay-Kleinanzeigen%2Fstory-points%2Fmain)](https://ka-jenkins.ets.mpi-internal.com/job/eBay-Kleinanzeigen/job/story-points/job/main/)

# Story Points Estimation Tool

A real-time collaborative web application for agile teams to conduct story point estimation sessions using Planning Poker methodology. Built with Next.js 15, TypeScript, and WebSocket for instant synchronization across participants.

## Screenshot

![Story Points Estimation Tool](doc/screenshot_01.png)

## Features

- **Real-time Collaboration**: WebSocket-based instant updates across all participants
- **Multiple Scoring Methods**:
  - Fibonacci sequence (1, 2, 3, 5, 8, 13, 21)
  - Modified Fibonacci (0.5, 1, 2, 3, 5, 8, 13, 20, 40, 100)
  - T-Shirt sizes (XS, S, M, L, XL, XXL)
  - Powers of 2 (1, 2, 4, 8, 16, 32, 64)
- **Timer Support**: Optional countdown timer for voting rounds
- **Anonymous Voting**: Votes remain hidden until revealed by the moderator
- **Cross-browser Sync**: Sessions sync across multiple tabs in the same browser
- **Session Management**: Simple session IDs for easy sharing
- **Participant Tracking**: Real-time participant list with connection status

## Tech Stack

- **Framework**: Next.js 15.5 with App Router
- **Language**: TypeScript 5
- **UI**: React 19, Tailwind CSS 4
- **State Management**: Zustand with persistence
- **Real-time**: WebSocket (ws library)
- **Testing**: Jest, React Testing Library
- **Observability**: OpenTelemetry instrumentation

## Getting Started

### Prerequisites

- Node.js 20 or higher
- npm or yarn

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd story-points

# Install dependencies
npm install
```

### Development

```bash
# Start development server
npm run dev
```

The application will be available at `http://localhost:3000`

### Production Build

```bash
# Build for production
npm run build

# Start production server
npm start
```

### Running Tests

```bash
# Run test suite
npm test
```

## How to Use

### Creating a Session

1. Navigate to the home page
2. Enter your nickname as moderator
3. Select a scoring method
4. Click "Create Session"
5. Share the session ID with participants

### Joining a Session

1. Click "Join Session" on the home page
2. Enter the session ID
3. Enter your nickname
4. Click "Join"

### Conducting a Voting Round

**As Moderator:**
1. Click "Start Voting Round"
2. Optionally set a timer duration
3. Wait for participants to vote
4. Click "Reveal Votes" to show results
5. View statistics and consensus

**As Participant:**
1. Wait for moderator to start voting round
2. Select your estimate from the deck
3. Wait for moderator to reveal votes
4. See results and discussion

## Project Structure

```
story-points/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── api/               # API routes (session management)
│   │   ├── session/[id]/      # Session page
│   │   └── page.tsx           # Home page
│   ├── components/            # React components
│   │   ├── VotingDeck.tsx
│   │   ├── VotingCard.tsx
│   │   ├── TimerDisplay.tsx
│   │   ├── ParticipantList.tsx
│   │   └── ...
│   ├── lib/                   # Utilities and state
│   │   ├── sessionStore.ts    # Zustand store
│   │   ├── sessionStorage.ts  # Server-side session storage
│   │   └── statistics.ts      # Vote statistics
│   └── types/                 # TypeScript definitions
├── server.js                  # Custom Node.js server with WebSocket
├── charts/                    # Helm charts for Kubernetes
└── public/                    # Static assets
```

## Architecture

### Real-time Communication

- **WebSocket Server**: Custom Node.js server handles WebSocket connections on `/ws`
- **Session Broadcasting**: Updates broadcast to all participants except sender
- **Heartbeat**: 30-second ping/pong to maintain connections
- **Reconnection**: Automatic reconnection with exponential backoff (up to 10 attempts)

### State Management

- **Client State**: Zustand store with localStorage persistence
- **Server State**: In-memory Map for session data
- **Synchronization**: HTTP API + WebSocket for reliability

### Session Lifecycle

1. Moderator creates session → stored on server
2. Participants join → HTTP POST to add participant
3. WebSocket connection established → join session room
4. Updates flow: HTTP POST → Server merge → WebSocket broadcast → Client update

## Configuration

### Environment Variables

- `NODE_ENV`: Development or production mode
- `PORT`: Server port (default: 3000)
- `HOSTNAME`: Server hostname (default: localhost)

### Health Checks

- Liveness probe: `GET /health/liveness`
- Readiness probe: `GET /health/readiness`

## Deployment

The application includes Helm charts for Kubernetes deployment:

```bash
# Deploy to Kubernetes
helm install story-points ./charts/story-points
```

Deployment configurations available:
- `values.yaml` - Default values
- `values-kaos-pre.yaml` - Pre-production environment
- `values-kaos-pro.yaml` - Production environment

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is private and proprietary.

## Support

For issues or questions, please contact the development team or open an issue in the repository.
