---

paths:
- "**/apps/**/*.tsx"
- "**/packages/**/*.tsx"

---

> **Enforcement: Recommended** - Exceptions are acceptable with good reason.

Name component files in pascal-case (`appAccessDenied.tsx`), which matches the function exported also in PascalCase. New files must follow this

```
// Correct
PlatformApiService.tsx, AppAccessDenied.tsx

// Avoid for new files
platform-api-service.tsx, app-access-denied.tsx
```
