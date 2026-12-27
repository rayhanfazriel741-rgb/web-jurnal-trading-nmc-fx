# Security Specification — NMC FX Jurnal Trading

## Roles
- **Unauthenticated visitor**: No Firestore access. Only views public scroll-motion landing page.
- **Member (verified Google Auth user)**:
  - Can read/create/update their own `/users/{uid}`. Non-admin users **cannot** set `approvalStatus` to `'approved'` on create or update (must stay `'pending'`, or reset `'rejected'` -> `'pending'` when resubmitting verification data).
  - Can list/read/create/update/delete their own `/tradingAccounts/{accountId}` (`ownerId == request.auth.uid`). Every newly created account must have `approvalStatus == 'pending'`.
  - Can list/read/create/update/delete their own `/users/{uid}/trades/{tradeId}` (`ownerId == request.auth.uid`).
- **Admin (`rayhanfazriel741@gmail.com`, `email_verified == true`)**:
  - Can read/list all `/users` and `/tradingAccounts` to review MT4/MT5 IDs & brokers.
  - Can update `approvalStatus` (`'pending' | 'approved' | 'rejected'`) and `approvalNote` on any `/users/{userId}` and `/tradingAccounts/{accountId}`.
  - Exclusively owns `/adminConfig/security` (PBKDF2-SHA256 salted password hash for unlocking the Mode Admin UI).

## Threat Model Mitigations
1. **Self-approval bypass**: Blocked in `firestore.rules` on both `/users/{userId}` and `/tradingAccounts/{accountId}`. Non-admin creates force `incoming().approvalStatus == 'pending'`; non-admin updates cannot transition into `'approved'`.
2. **Admin impersonation**: `isAdmin()` requires `request.auth != null && request.auth.token.email_verified == true && request.auth.token.email == 'rayhanfazriel741@gmail.com'`.
3. **Plaintext admin password exposure**: No password stored in frontend source or Firestore plaintext. Uses Web Crypto PBKDF2-SHA256 (120,000 iterations + random 16-byte salt) inside `/adminConfig/security`, unreadable by non-admins.
4. **Cross-tenant data access**: Every `list` and `get` enforces `ownerId == request.auth.uid || isAdmin()`.
5. **Path traversal / oversized payloads**: All IDs match `^[a-zA-Z0-9_-]+$`, strict `hasAll`/`hasOnly` field checks, and exact numeric/string bounds match `firebase-blueprint.json`.
