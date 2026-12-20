# KLYRO AI Firestore Security Specification (Phase 0)

## Data Invariants
1. **UserProfile Isolation (PII)**: Only the authenticated, email-verified owner (`request.auth.uid == userId`) or a verified admin (`isAdmin()`) may read or write `/users/{userId}`. Users cannot self-escalate `planTier` from `free` without verified billing updates or admin action, and cannot inject arbitrary shadow fields.
2. **Conversation Ownership**: Every `/conversations/{convId}` document must have `ownerId == request.auth.uid` on create and `ownerId` is immutable on update. List queries are enforced server-side via `resource.data.ownerId == request.auth.uid`.
3. **Master Gate for Messages**: Every `/conversations/{convId}/messages/{messageId}` write and read must verify the parent `/conversations/{convId}` exists and `get(...).data.ownerId == request.auth.uid`.
4. **Integrations Scoping**: `/users/{userId}/integrations/{integrationId}` is strictly owned by `{userId}` with validated lengths and `ownerId == request.auth.uid`.
5. **Strict IDs & Timestamps**: All document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars). `createdAt` is immutable and equals `request.time` on create; `updatedAt` equals `request.time` on create/update.

## Dirty Dozen Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read** on `/users/u1`.
2. **Cross-user PII read** (`auth.uid = 'u2'`) on `/users/u1`.
3. **Blanket list** on `/conversations` without `where('ownerId', '==', auth.uid)`.
4. **Identity spoofing on create**: `/conversations/c1` with `ownerId: 'victimUid'`.
5. **Shadow field injection**: `/users/u1` create with extra field `isAdmin: true`.
6. **Privilege escalation on update**: `/users/u1` update attempting to mutate `uid` or `createdAt`.
7. **ID poisoning**: `/conversations/..%2Fadmin` or 200-char document ID.
8. **Orphaned subcollection write**: `/conversations/nonexistent/messages/m1`.
9. **Cross-owner message injection**: writing `/conversations/c1/messages/m2` where `c1.ownerId != auth.uid`.
10. **Oversized message payload**: `/conversations/c1/messages/m3` with 50,000-char `content`.
11. **Timestamp spoofing**: creating `/conversations/c2` with backdated `createdAt`.
12. **Unverified email bypass**: write attempt when `request.auth.token.email_verified == false`.
