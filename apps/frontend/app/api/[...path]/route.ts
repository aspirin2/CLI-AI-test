import { NextRequest } from "next/server"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

function resolveBackendBase() {
  const rawBase =
    process.env.BACKEND_API_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_BASE_URL?.trim()

  return rawBase ? rawBase.replace(/\/$/, "") : null
}

async function proxy(request: NextRequest, context: { params: { path?: string[] } }) {
  const backendBase = resolveBackendBase()

  if (!backendBase) {
    return Response.json(
      {
        error:
          "backend proxy unavailable: set BACKEND_API_BASE_URL (preferred) or NEXT_PUBLIC_API_BASE_URL in the frontend environment",
      },
      { status: 503 },
    )
  }

  const upstreamPath = (context.params.path ?? []).join("/")
  const upstreamUrl = new URL(`${backendBase}/${upstreamPath}`)
  upstreamUrl.search = request.nextUrl.search

  const headers = new Headers(request.headers)
  headers.delete("host")
  headers.set("x-forwarded-host", request.headers.get("host") ?? "")
  headers.set("x-forwarded-proto", request.nextUrl.protocol.replace(":", ""))

  const fetchInit: RequestInit & { duplex?: "half" } = {
    method: request.method,
    headers,
    body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
    duplex: "half",
    redirect: "manual",
    cache: "no-store",
  }

  const upstreamResponse = await fetch(upstreamUrl, fetchInit)

  const responseHeaders = new Headers(upstreamResponse.headers)
  responseHeaders.delete("content-encoding")
  responseHeaders.delete("content-length")

  return new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers: responseHeaders,
  })
}

export async function GET(request: NextRequest, context: { params: { path?: string[] } }) {
  return proxy(request, context)
}

export async function POST(request: NextRequest, context: { params: { path?: string[] } }) {
  return proxy(request, context)
}

export async function PUT(request: NextRequest, context: { params: { path?: string[] } }) {
  return proxy(request, context)
}

export async function PATCH(request: NextRequest, context: { params: { path?: string[] } }) {
  return proxy(request, context)
}

export async function DELETE(request: NextRequest, context: { params: { path?: string[] } }) {
  return proxy(request, context)
}

export async function OPTIONS(request: NextRequest, context: { params: { path?: string[] } }) {
  return proxy(request, context)
}
