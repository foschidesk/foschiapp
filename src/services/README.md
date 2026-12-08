# services/

Shared application services (use-case orchestration that spans modules).
Module-specific server actions live in `src/modules/<domain>/actions.ts`;
pure helpers live in `src/lib/*`. Add cross-cutting services here when needed.
