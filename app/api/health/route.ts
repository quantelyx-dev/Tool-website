import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    ok: true as const,
    timestamp: Date.now(),
    // Set by Render. The IndexNow workflow reads it to know when a deploy is live.
    commit: process.env.RENDER_GIT_COMMIT ?? null,
  });
}
