# Story Points Voting - Ideas & Roadmap

This document outlines potential improvements and future features for the Story Points Voting application.

## High Priority (Functional Improvements)

### Realtime does not work properly from remote pods
I have to reload the page to get realtime values (i.e. new participants)

### 1. Vote Persistence/History
**Problem**: When voting round ends, votes are only visible until next round starts.

**Solution**:
- Add ability to view past rounds and their results
- Store voting history in session for review
- Add "Round History" panel showing all completed rounds
- Include statistics across all rounds (average consensus level, etc.)

**Value**: Teams can reference previous estimates and track their estimation patterns over time.

---

### 2. Session Expiration & Cleanup
**Problem**: Sessions persist indefinitely in memory, causing potential memory leaks.

**Solution**:
- Implement server-side session cleanup for inactive sessions (after 24 hours)
- Add visual indicator when session is about to expire
- Clean up stale participant connections automatically
- Warn moderator before expiration with option to extend

**Value**: Better resource management and clearer session lifecycle.

---

### 3. Copy/Share Improvements
**Problem**: Joining a session requires manually sharing the session ID.

**Solution**:
- Add QR code generation for easy mobile joining
- "Copy invite link" button that includes session ID in URL
- Share button with pre-filled nickname parameter
- Social sharing options (Slack, Teams, email)

**Value**: Faster onboarding, especially for remote teams.

---

### 4. Error Handling & Resilience
**Problem**: Limited feedback when WebSocket connection fails.

**Solution**:
- Better error messages when WebSocket fails
- Fallback to HTTP polling if WebSocket unavailable
- Retry logic for failed API calls with user feedback
- Connection status indicator (online/offline/reconnecting)
- Graceful degradation when server unavailable

**Value**: More reliable experience, especially on unstable networks.

---

## Medium Priority (UX Enhancements)

### 5. Voting UX Improvements
**Current gaps**:
- Hard to know who hasn't voted without revealing votes
- No notification when everyone has voted
- Moderator has to wait for timer to reveal votes

**Solutions**:
- Show anonymous count of "X of Y voted" during voting
- Add sound/notification when all participants have voted
- Keyboard shortcuts for voting (1-9 for Fibonacci values)
- Allow moderator to skip timer and reveal immediately
- Add "Change vote" button before reveal
- Show loading state while casting vote

**Value**: Faster rounds, better accessibility, clearer feedback.

---

### 6. Mobile Optimizations
**Current issues**:
- Suggested score banner can be hard to see on small screens
- Vote cards could be easier to tap
- Lots of scrolling required

**Solutions**:
- Make suggested score card sticky/floating on mobile
- Larger voting cards on mobile for easier tapping
- Consider swipeable card interface instead of grid
- Bottom sheet for participant list on mobile
- Larger tap targets for timer controls

**Value**: Better mobile experience for remote voting.

---

### 7. Session Management
**Missing features**:
- No way to formally end a session
- Can't export results
- Can't change settings mid-session

**Solutions**:
- Add "End Session" button that archives results
- Export results as CSV/JSON for external analysis
- Session settings panel (change timer default, scoring method mid-session)
- Pause/resume session functionality
- Session notes/comments field

**Value**: Better session lifecycle management and data portability.

---

## Low Priority (Nice to Have)

### 8. Visual Polish
**Ideas**:
- Add flip card animation when votes are revealed
- Confetti or celebration effect for unanimous consensus
- Dark mode support
- Custom color themes per session
- Participant avatars (custom images or generated)
- Smoother transitions between voting phases

**Value**: More engaging and delightful user experience.

---

### 9. Advanced Features
**Power user features**:
- Allow moderator to remove/kick participants
- Add "observer" role (can view but not vote)
- Integration with issue trackers (Jira, GitHub Issues)
- Multiple concurrent rounds (story queue)
- Import stories from external sources
- Voting templates/presets
- Custom scoring methods (T-shirt sizes, custom scales)

**Value**: More flexibility for different team workflows.

---

### 10. Analytics & Insights
**Data-driven features**:
- Show velocity trends over multiple sessions
- Team consensus patterns (how often team agrees)
- Individual voting patterns (conservative vs aggressive estimators)
- Outlier analysis (who often votes differently)
- Estimation accuracy tracking (if actual time tracked)
- Export analytics dashboard
- Compare estimate vs actual (if integrated with tracking system)

**Value**: Help teams improve their estimation skills over time.

---

## Technical Debt & Infrastructure

### 11. Testing
**Current state**: No automated tests.

**Needed**:
- Unit tests for vote calculations/statistics
- E2E tests for complete voting flow
- WebSocket connection resilience tests
- Component testing for UI components
- Integration tests for API endpoints
- Load testing for multiple concurrent sessions

**Value**: Confidence in changes, fewer bugs, easier refactoring.

---

### 12. Performance Optimizations
**Opportunities**:
- Optimize WebSocket message size (send diffs, not full state)
- Add message batching for multiple rapid updates
- Consider Redis for session storage (better scalability)
- Implement connection pooling
- Add caching layer for frequently accessed sessions
- Lazy load components on session page
- Optimize bundle size (code splitting)

**Value**: Better performance at scale, lower server costs.

---

### 13. Security Hardening
**Current gaps**:
- No rate limiting
- Minimal input validation
- No authentication

**Improvements**:
- Add rate limiting on API endpoints
- Sanitize all user inputs (nicknames, session IDs)
- Add CSRF protection
- Optional password protection for sessions
- Implement session access controls
- Add audit logging for moderator actions
- Content Security Policy headers

**Value**: Production-ready security posture.

---

### 14. Accessibility (a11y)
**Needed**:
- Screen reader support for all interactions
- Keyboard navigation for entire app
- ARIA labels for dynamic content
- High contrast mode
- Focus management during phase transitions
- Announce vote counts for screen readers
- Skip links for navigation

**Value**: Inclusive experience for all users.

---

## Quick Wins (Low Effort, High Value)

These could be implemented quickly with immediate user benefit:

1. **Show vote count during voting** - "3 of 4 voted" without revealing votes
2. **Copy invite link button** - One-click sharing
3. **Keyboard shortcuts** - Press 1-9 to vote
4. **"Reveal now" button** - Skip waiting for timer
5. **Session history in localStorage** - Show recently joined sessions on home page
6. **Participant sounds** - Optional notification when someone joins/votes
7. **Timer presets** - Quick buttons for common durations (30s, 1m, 2m)
8. **Vote confirmation** - Visual feedback when vote submitted
9. **Anonymous participant count** - Show online count before joining
10. **Session bookmark** - Remember favorite sessions

---

## Community & Documentation

### Documentation Improvements
- Add architecture diagram
- Document WebSocket protocol
- API documentation (OpenAPI/Swagger)
- Contributing guidelines
- Deployment guide for self-hosting
- Troubleshooting guide

### Community Features
- Public roadmap
- Feature voting
- User testimonials
- Demo video/GIF
- Blog post about implementation

---

## Notes

- Prioritize based on user feedback
- Consider creating GitHub issues for tracking
- Group related features into milestones
- Get user validation before building complex features
- Consider MVP versions of larger features first
