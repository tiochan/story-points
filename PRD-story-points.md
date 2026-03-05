# 🃏 Agile Story Points Voting Tool — Product Requirements Document (PRD)

## 1. Overview

The **Agile Story Points Voting Tool** is a cooperative, web-based application that helps agile teams estimate story points collaboratively and efficiently.  
It allows team members to join a shared voting session, cast their estimates in private, and reveal them together to promote transparent discussion — all without needing a backend database.

---

## 2. Goals

- Provide a **lightweight**, **easy-to-use**, and **collaborative** planning poker experience.  
- Enable **real-time voting** and **shared sessions** without authentication or server persistence.  
- Support **multiple scoring methods** commonly used in agile estimation (Fibonacci, T-shirt sizes, etc.).  
- Facilitate **discussion** by showing averages and variance of the team’s votes.

---

## 3. Key Features

### 3.1 Session Management
- Any user can start a new session.
- Generates a **unique shareable session URL**.
- Others can join by simply opening the link.
- The session creator automatically becomes the **Moderator**.

### 3.2 User Identity
- Each participant enters a **nickname** when joining.
- Nicknames are shown next to revealed votes.

### 3.3 Voting Flow

1. **Moderator starts a round** (“Call for vote”).
2. Moderator sets a **timer** duration: 3 s, 5 s, or 10 s.
3. Countdown starts — all participants see it.
4. During the countdown, participants secretly select their vote.
5. When time expires:
   - Votes are **revealed simultaneously**.
   - Everyone sees all votes + nicknames.
6. The system displays:
   - **Average** vote value.
   - **Dispersion** (numeric indicator, e.g., standard deviation or % variance).
   - Option to **sort votes** ascending or descending.

### 3.4 Scoring Methods

| Method | Example Values |
|--------|----------------|
| **Fibonacci** | 0, 1, 2, 3, 5, 8, 13, 20, 40, 100 |
| **T-shirt Sizes** | XS, S, M, L, XL, XXL |
| **Power of Two** | 1, 2, 4, 8, 16, 32 |
| *(Extensible)* | Future methods can be added easily |

### 3.5 Data Storage

- **No backend database**.  
- All data is saved temporarily in **browser localStorage**:
  - User nickname.
  - Last scoring method used.
  - Session participation info.
- Session sync via peer-to-peer or minimal signaling server.

---

## 4. User Roles

| Role | Description | Capabilities |
|------|--------------|---------------|
| **Moderator** | Session creator | Start rounds, set timer, end/restart session |
| **Participant** | Joined via link | Select nickname, vote, view results |

---

## 5. UX & UI Design

### 5.1 Landing Page
- Options:
  - **Create Session** → Generates session link.
  - **Join Session** → Paste session link or use direct URL.
- Simple, friendly input for nickname.

### 5.2 Voting Screen
**Header:**
- Session ID (short hash)
- Scoring method dropdown
- Timer display (visible countdown)
- Moderator control buttons (“Start voting round”, “Reset”, “End session”)

**Main Area:**
- **Card Deck**: options to vote (e.g., 0, 1, 2, 3, 5, 8...).
- Selected card is highlighted for each user.
- While timer runs: “Voting in progress…”

**After Reveal:**
- All user cards appear horizontally, showing:
  - Nickname
  - Chosen value
- Display below:
  - `Average: X`
  - `Dispersion: Y`
- Buttons:
  - “Sort ascending” / “Sort descending”
  - “Start next round”

---

## 6. User Flow Diagram

```mermaid
flowchart TD
    A[Landing Page] --> B[Create Session]
    A --> C[Join via Link]
    B --> D[Generate Session URL]
    D --> E[Share URL with team]
    C --> F[Enter Nickname]
    E --> G[All Participants Join Session]
    F --> G
    G --> H[Moderator Starts Round]
    H --> I[Timer Starts]
    I --> J[Participants Vote Secretly]
    J --> K[Timer Ends]
    K --> L[Votes Revealed]
    L --> M[Show Average + Dispersion]
    M --> N[Moderator Starts Next Round or Ends Session]


