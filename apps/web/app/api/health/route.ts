export async function GET() {
  const upstream = process.env.ANALYTICS_API_URL?.replace(/\/$/, '');

  if (upstream) {
    try {
      const response = await fetch(`${upstream}/health`);
      if (!response.ok) {
        const message = await response.text();
        throw new Error(`Upstream error ${response.status}: ${message}`);
      }
      return Response.json(await response.json(), { status: 200 });
    } catch (error) {
      console.error('[api/health] upstream failure', error);
      return Response.json({ status: 'degraded' }, { status: 502 });
    }
  }

  return Response.json({ status: 'ok' }, { status: 200 });
}
