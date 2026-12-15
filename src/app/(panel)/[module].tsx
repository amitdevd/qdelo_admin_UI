import { Redirect } from 'expo-router';

/**
 * Catch-all for module URLs that are not built yet (e.g. /customers before M3).
 * Unreleased modules are hidden, so any such link goes back to the dashboard.
 * When a module is built, add its own route file (e.g. src/app/(panel)/customers.tsx); it takes priority over this one.
 */
export default function UnreleasedModule() {
  return <Redirect href="/dashboard" />;
}
