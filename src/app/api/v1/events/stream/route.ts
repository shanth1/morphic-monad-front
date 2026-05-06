import { NextRequest } from 'next/server'

// Принудительно отключаем любое кэширование для этого роута
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const url = new URL(req.url)
  const correlationId = url.searchParams.get('correlation_id')

  if (!correlationId) {
    return new Response('Missing correlation_id', { status: 400 })
  }

  const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'
  const targetUrl = `${backendUrl}/v1/events/stream?correlation_id=${correlationId}`

  try {
    const res = await fetch(targetUrl, {
      headers: {
        Accept: 'text/event-stream',
      },
    })

    // Прокидываем сырой поток данных (ReadableStream) напрямую в браузер
    return new Response(res.body, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform', // no-transform отключает буферизацию!
        Connection: 'keep-alive',
      },
    })
  } catch (error) {
    return new Response('Error connecting to backend SSE', { status: 500 })
  }
}
