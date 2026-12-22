# CareerNova AI — Firestore Security Specification

## Data Invariants
1. Every document under `/users/{userId}` and its subcollections belongs strictly to `userId == request.auth.uid` with `request.auth.token.email_verified == true`.
2. Users cannot read, list, create, update, or delete any document belonging to another user.
3. Roadmap task completions (`roadmapProgress/{taskKey}`) and course completions (`courseCompletions/{courseId}`) are immutable create-once records whose document ID matches `taskKey` / `courseId`, mathematically preventing duplicate XP awards.
4. `xpAwarded` is strictly bounded (`0 <= xpAwarded <= 500` for roadmap tasks, `0 <= xpAwarded <= 100` for courses).
5. All `createdAt` fields equal `request.time` on creation and are immutable; all `updatedAt` fields equal `request.time` on update.
6. Every document ID and user ID matches `^[a-zA-Z0-9_\-]+$` with length <= 128.
7. Every string and array enforces explicit `.size()` bounds. No shadow/ghost keys are permitted.
8. Completed goals (`status == "completed"`) cannot be modified back to an active state or tampered with.

## Dirty Dozen Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Cross-user read**: Authenticated User A reads `/users/user_b/goals/g1`.
2. **Identity spoofing on create**: User A creates `/users/user_a/goals/g1` with `{ userId: "user_b" }`.
3. **Shadow/ghost field injection**: User A creates `/users/user_a/goals/g1` with `{ ..., isAdmin: true }`.
4. **Duplicate/mutated XP update**: User A calls `update` on `/users/user_a/roadmapProgress/l1-t1` setting `xpAwarded: 9999`.
5. **Unbounded XP on create**: User A creates `/users/user_a/roadmapProgress/l1-t1` with `xpAwarded: 5000`.
6. **Mismatched taskKey ID**: User A creates `/users/user_a/roadmapProgress/key-a` with `taskKey: "key-b"`.
7. **ID poisoning**: User A writes `/users/user_a/goals/` with a 500-char ID containing invalid characters.
8. **Timestamp forgery**: User A creates `/users/user_a/goals/g1` with a past client-supplied `createdAt`.
9. **Terminal state bypass**: User A updates a goal whose existing `status` is `"completed"`.
10. **Oversized string poisoning**: User A creates a goal with a 5,000-char `title`.
11. **Unverified email write**: Unverified token (`email_verified: false`) writes to `/users/user_a/roadmapProgress/l1-t1`.
12. **Unauthenticated list**: Signed-out request lists `/users/user_a/courseCompletions`.
