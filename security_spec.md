# Harvest Realms — Firestore Security Spec (Phase 0)

## 1. Data Invariants
1. A farm document `/farms/{userId}` can only be read, created, updated, or deleted by its owner (`request.auth.uid == userId`) or a verified admin.
2. `ownerId` and `createdAt` on `/farms/{userId}` and `/leaderboard/{userId}` are immutable after creation.
3. No PII (email, phone, address) is ever stored in `/leaderboard/{userId}` or `/farms/{userId}`.
4. `allow list` on `/redeemCodes` is strictly admin-only so regular players cannot scrape active codes.
5. Redeeming a code is strictly atomic: creating `/redeemCodes/{codeId}/redemptions/{uid}` requires `getAfter` to verify the parent code's `usesCount` incremented by exactly `1`, and updating `/redeemCodes/{codeId}` requires `existsAfter` for that redemption doc.
6. Admin checks require either `request.auth.token.email == 'hah12aha12345@gmail.com' && request.auth.token.email_verified == true` or an existing `/admins/{uid}` marker document.
7. All timestamps (`createdAt`, `updatedAt`, `redeemedAt`) must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoof (Farm)**: User A attempts `setDoc('/farms/userB', { ownerId: 'userB', ... })` -> DENIED.
2. **Owner Hijack (Farm)**: User A attempts `updateDoc('/farms/userA', { ownerId: 'userB', updatedAt: serverTimestamp() })` -> DENIED.
3. **Shadow Field Injection (Farm)**: User A includes `isAdmin: true` in farm payload -> DENIED (`hasOnly`).
4. **Fake Timestamp (Farm)**: User A sends `createdAt: new Date(0)` instead of `serverTimestamp()` -> DENIED.
5. **Negative Economy Poisoning (Farm)**: User A sends `coins: -500` or `stage: 99` -> DENIED.
6. **Code Scraping (RedeemCodes)**: Regular user calls `getDocs(collection(db, 'redeemCodes'))` -> DENIED (`allow list: if isAdmin()`).
7. **Unauthorized Code Creation**: Regular user calls `setDoc('/redeemCodes/FREE999', ...)` -> DENIED.
8. **Code Reward Tampering**: Regular user updates `rewardGems` on an active code during redemption -> DENIED (`affectedKeys().hasOnly(['usesCount', 'updatedAt'])`).
9. **Double Redemption**: User A creates `/redeemCodes/GIFT1/redemptions/userA` a second time -> DENIED (`!exists(...)` / update denied).
10. **Non-Atomic Redemption**: User A increments `usesCount` without creating their `redemptions/{uid}` doc in the same batch -> DENIED (`existsAfter`).
11. **Exhausted Code Reuse**: User B tries redeeming a code where `usesCount >= maxUses` or `active == false` -> DENIED.
12. **Email Spoofing (Admin)**: Unverified account with `email == 'hah12aha12345@gmail.com'` and `email_verified == false` attempts admin `list` on `/redeemCodes` -> DENIED.
