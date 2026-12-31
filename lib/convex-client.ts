"use client"

import { ConvexError } from "convex/values"
import { ConvexReactClient } from "convex/react"
import type { FunctionReference } from "convex/server"

import { api } from "@/convex/_generated/api"

let client: ConvexReactClient | null = null

/** Satu ConvexReactClient untuk seluruh app (dipakai provider & mutation helper). */
export function getConvexClient(): ConvexReactClient {
  if (!client) {
    const url = process.env.NEXT_PUBLIC_CONVEX_URL
    if (!url) {
      throw new Error("NEXT_PUBLIC_CONVEX_URL belum diatur di .env.local")
    }
    client = new ConvexReactClient(url)
  }
  return client
}

type AnyMutation = FunctionReference<"mutation", "public", any, any>

/** Jalankan mutation Convex lewat client yang sama dengan ConvexProvider. */
export async function mutate<R = unknown>(
  fn: AnyMutation,
  args: Record<string, unknown>
): Promise<R> {
  return (await getConvexClient().mutation(fn as never, args as never)) as R
}

/**
 * Hitung ulang seluruh data turunan di server (parity prepareDb localStorage).
 * Wajib dipanggil setelah mutation yang mengubah input derive — daftar di
 * docs/SCHEMA_CONVEX.md §6c.
 */
export async function syncDerived() {
  return mutate(api.derive.sync, {})
}

/** Pesan error yang bisa dibaca user dari ConvexError / Error biasa. */
export function errorMessage(error: unknown): string {
  if (error instanceof ConvexError) {
    const data = error.data as unknown
    if (typeof data === "string" && data.trim()) return data
    if (
      data &&
      typeof data === "object" &&
      "message" in data &&
      typeof (data as { message?: unknown }).message === "string"
    ) {
      return (data as { message: string }).message
    }
  }
  const raw = error instanceof Error ? error.message : String(error)
  // BETA-055: validator Convex mentah (v.union(...)) tidak boleh tampil ke user.
  if (/ArgumentValidationError|Value does not match validator/i.test(raw)) {
    if (/\.group\b/.test(raw)) {
      return "Grup kategori tidak dikenal. Pilih salah satu dari daftar yang tersedia."
    }
    return "Data yang dikirim tidak sesuai format yang diizinkan. Periksa kembali pilihan dan isian Anda."
  }
  const convexLine = raw.match(/ConvexError:\s*([\s\S]*?)(?:\nCalled by client|$)/)
  if (convexLine?.[1]?.trim()) return convexLine[1].trim()
  const serverLine = raw.match(/Server Error\s*\n?([\s\S]*?)(?:\nCalled by client|$)/)
  if (serverLine?.[1]?.trim()) return serverLine[1].trim()
  return raw
}
