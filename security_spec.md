# Security Specification — NMC FX Jurnal Trading

## 1. Data Invariants
1. Default-deny: Seluruh path Firestore tertutup kecuali `/users/{userId}` dan `/users/{userId}/trades/{tradeId}` dengan otentikasi valid.
2. Isolasi PII: Data profil (`email`, `displayName`, `photoURL`) hanya bisa dibaca oleh pemilik akun (`request.auth.uid == userId`). Tidak ada `allow list` pada `/users`.
3. Master Gate: Setiap operasi tulis pada `/users/{userId}/trades/{tradeId}` mensyaratkan dokumen induk `/users/{userId}` sudah ada (`exists(...)`) dan dimiliki oleh `request.auth.uid`.
4. Immutability: `ownerId` dan `createdAt` tidak boleh berubah setelah dokumen dibuat.
5. Temporal Integrity: `createdAt` (saat create) dan `updatedAt` (saat create & update) wajib bernilai `request.time`.
6. Strict Keys & Boundaries: Setiap string memiliki batas `.size()`, enum divalidasi ketat, `lot > 0`, dan shadow fields ditolak melalui `hasAll` + `hasOnly` dan `affectedKeys().hasOnly(...)`.

## 2. The Dirty Dozen Adversarial Payloads
1. Unauthenticated read to `/users/alice`.
2. Cross-user read by `bob` to `/users/alice` (PII leak attempt).
3. Cross-user list query by `bob` on `/users/alice/trades`.
4. Identity spoofing on create: `alice` creates `/users/alice/trades/t1` with `ownerId: "bob"`.
5. Shadow field injection on create: `alice` sends extra `isAdmin: true` in `/users/alice`.
6. Shadow field injection on update: `alice` sends extra `role: "admin"` when updating `/users/alice`.
7. Unverified email write: `alice` with `email_verified: false` attempts to create a trade.
8. Client-spoofed timestamp: `alice` sets `createdAt` to a past timestamp instead of `request.time`.
9. Immutable field mutation: `alice` updates `ownerId` or `createdAt` on an existing trade.
10. ID poisoning: `alice` writes to `/users/alice/trades/bad$id!!` or an ID longer than 128 chars.
11. Value poisoning: `alice` writes `notes` with >1000 characters or `pair: "invalid_lowercase"` or `lot: -5`.
12. Orphaned write: `alice` creates `/users/alice/trades/t1` before `/users/alice` exists.
