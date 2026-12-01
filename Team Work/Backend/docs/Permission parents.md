# Permission parents

Source: `src/permissions.ts` in the UI-UX prototype (the `requires` field).
The `Permission` table has no column for this link, so the API keeps this list in code.

## Rule

- `GET /api/university/permissions` returns `requires` for every permission: the parent `permissionKey`, or `null` when there is none.
- When a parent permission is switched off, its child is switched off too, and a `PermissionChangeLog` row is written for each change.
- A child cannot be switched on while its parent is off.

## The list (4 links)

| Permission (child) | Requires (parent) |
|---|---|
| `instructor.editCompletedAttendance` | `instructor.recordAttendance` |
| `instructor.submitGrades` | `instructor.enterGrades` |
| `college.overrideRegistration` | `college.registrationPeriod` |
| `college.publishResults` | `college.approveResults` |

Every other permission has `requires: null`.

`student.dropCourses` (child of `student.registerCourses`) was deleted on 25 November 2026, so it is not in the list.
