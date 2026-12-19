# Security Specification — Raport Akademik

## 1. Data Invariants
1. **Verified Identity**: All writes require `request.auth != null && request.auth.token.email_verified == true`.
2. **RBAC Isolation**: Only verified Admin (`ammaaryes51@gmail.com` or `/admins/{uid}`) can modify school settings, teacher invites, classes, or subjects, and delete students/report cards/grades. Verified Teachers (`/teachers/{uid}`) and Admins can manage student records, grades, and draft report cards.
3. **PII Protection**: Student data (`nisn`, `guardianName`), teacher emails/NIPs, and teacher invites are never readable by unauthenticated or non-staff users.
4. **Relational Integrity**: Every `Student` must reference an existing `/classes/{classId}` on creation. Every `ReportCard` must reference an existing `/students/{studentId}` and `/classes/{classId}`. Every `GradeEntry` must reference an existing `/students/{studentId}`, `/classes/{classId}`, and `/subjects/{subjectId}`.
5. **Terminal State Locking**: Once a `ReportCard` has `status == 'final'`, non-admin teachers cannot alter it unless an Admin unlocks/updates it.
6. **Temporal & Schema Integrity**: `createdAt` and `updatedAt` must equal `request.time`; `createdAt` and `createdBy` are immutable on update; shadow fields are rejected via `hasAll` and `hasOnly`.

## 2. Dirty Dozen Attack Payloads (All Must Yield `PERMISSION_DENIED`)
1. Unauthenticated read on `/students/{studentId}`.
2. Authenticated non-teacher user attempting to list `/students` or `/grades`.
3. Unverified email (`email_verified == false`) attempting to write or act as bootstrapped admin.
4. Teacher attempting self-escalation by creating `/admins/{uid}` or changing `role: 'admin'` in `/teachers/{uid}`.
5. Creating a `GradeEntry` with a shadow field (`isApproved: true`).
6. Creating a `GradeEntry` with out-of-range score (`finalScore: 150` or `-5`).
7. Creating a `Student` referencing a non-existent `classId` (`classId: "nonexistent"`).
8. Updating `createdAt` or `createdBy` on an existing `Student` document.
9. Injecting a 1.5KB string into a document ID (`classId` or `studentId`) to bypass ID length/regex limits.
10. Non-admin teacher attempting to update a `ReportCard` whose `status == 'final'`.
11. Providing a forged client-side timestamp (`createdAt: Timestamp(2020-01-01)`) instead of `request.time`.
12. Reading `/teachers` list or `/teacher_invites` list as a non-admin user.
