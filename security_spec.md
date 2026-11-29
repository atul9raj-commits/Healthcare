# Security Specification & Payload TDD — KGP CareFinder

## Data Invariants
1. A `/users/{userId}` document belongs exclusively to the authenticated owner (`request.auth.uid == userId`), verified via either verified Google email (`request.auth.token.email_verified == true`) or verified Firebase Phone Auth (`request.auth.token.phone_number != null`).
2. Users cannot read, list, create, update, or delete another user's `/users/{otherId}` profile (strict PII isolation for `phoneNumber` and `emergencyContact`).
3. Required fields (`uid`, `displayName`, `phoneNumber`, `authMethod`, `createdAt`, `updatedAt`) and allowlisted optional fields (`locality`, `bloodGroup`, `emergencyContact`) are enforced on every write; ghost/RBAC fields (`isAdmin`, `role`) are rejected.
4. `uid` and `createdAt` are immutable after creation; `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.

## Dirty Dozen Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/user123`.
2. Authenticated user `userA` reading `/users/userB`.
3. Authenticated user `userA` listing `/users` collection (`allow list: if false`).
4. Authenticated user `userA` creating `/users/userA` with spoofed `uid: "userB"`.
5. Unverified email user (`email_verified: false`, no `phone_number`) creating `/users/userA`.
6. Ghost-field injection: `{ uid: "userA", displayName: "Test", phoneNumber: "+919876543210", authMethod: "google", isAdmin: true, ... }`.
7. Oversized `displayName` (>100 chars) or oversized `phoneNumber` (>20 chars).
8. Invalid `authMethod` (`"anonymous"` instead of `"phone"` or `"google"`).
9. Client-spoofed `createdAt` or `updatedAt` timestamp not equal to `request.time`.
10. Update mutating immutable `uid` or `createdAt`.
11. Document ID path poisoning (`userId` > 128 chars or containing invalid symbols).
12. Deleting `/users/userB` as `userA` (and non-owner/default catch-all path `/random/doc`).
