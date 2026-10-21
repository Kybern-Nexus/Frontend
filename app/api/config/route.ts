// Provider credentials are server-only. Preserve the old route without exposing keys.
export async function GET() {
  return Response.json(
    { locationSuggestions: '/api/locations' },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
