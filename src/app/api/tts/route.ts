import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const GATEWAY_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const text = searchParams.get('text');
    const voice = searchParams.get('voice');

    if (!text) {
      return NextResponse.json({ detail: 'Text parameter is required' }, { status: 400 });
    }

    // Route through the unified Django monolith TTS endpoint (replaces standalone :8002 service)
    let targetUrl = `${GATEWAY_URL}/api/core/media/tts/stream/?text=${encodeURIComponent(text.trim())}&lang=zh`;
    if (voice) {
      targetUrl += `&voice=${encodeURIComponent(voice)}`;
    }

    loggerInfo(`[Next.js TTS Proxy] Proxying request to: ${targetUrl}`);

    const headers = new Headers();
    if (process.env.API_BYPASS_SECRET) {
      headers.set('x-vercel-signature', process.env.API_BYPASS_SECRET);
    }

    const res = await fetch(targetUrl, {
      method: 'GET',
      headers,
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[Next.js TTS Proxy] TTS service error status=${res.status}: ${errText}`);
      return new NextResponse(errText, {
        status: res.status,
        headers: { 'content-type': res.headers.get('content-type') || 'application/json' },
      });
    }

    const audioBuffer = await res.arrayBuffer();
    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=31536000, immutable', // Cache for 1 year since words/phrases are static
      },
    });
  } catch (err) {
    console.error('[Next.js TTS Proxy Error]:', err);
    return NextResponse.json({ detail: 'TTS Service Unavailable' }, { status: 503 });
  }
}

function loggerInfo(msg: string) {
  if (process.env.NODE_ENV !== 'production') {
    console.log(msg);
  }
}
