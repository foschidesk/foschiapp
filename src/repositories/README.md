# repositories/

Data-access abstractions over Supabase tables. MVP accesses data through
session/admin clients inside module actions (RLS-first). Introduce repository
classes here if query logic is reused across multiple actions.
