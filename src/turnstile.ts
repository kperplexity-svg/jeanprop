import type { Env } from "./types";

export interface TurnstileCheckResult {
  ok: boolean;
  reason?: string;
}

/**
 * Canonical Cloudflare Turnstile server-side verification (fail-closed)
 */
export async function verifyTurnstile(
  env: Env,
  token: string,
  expectedAction: string,
  clientIp: string
): Promise<TurnstileCheckResult> {
  if (!env.TURNSTILE_SECRET) {
    console.error(JSON.stringify({ event: "turnstile_missing_secret" }));
    return { ok: false, reason: "ระบบป้องกันสแปมยังไม่ได้ตั้งค่าคีย์ กรุณาลองใหม่ภายหลัง" };
  }

  const expectedHostnames = new Set(
    (env.TURNSTILE_HOSTNAMES || "")
      .split(",")
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean)
  );

  if (
    typeof token !== "string" ||
    token.length === 0 ||
    token.length > 2048 ||
    expectedHostnames.size === 0
  ) {
    return { ok: false, reason: "กรุณายืนยันตัวตน (Anti-Spam) ก่อนส่งแบบฟอร์มครับ" };
  }

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET,
        response: token,
        remoteip: clientIp || "",
      }),
    });

    if (!res.ok) {
      return { ok: false, reason: "ตรวจสอบระบบป้องกันสแปมไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
    }

    const data = (await res.json()) as {
      success?: boolean;
      action?: string;
      hostname?: string;
      "error-codes"?: string[];
    };

    const host = (data.hostname || "").toLowerCase();
    if (
      data.success !== true ||
      (data.action && data.action !== expectedAction) ||
      !expectedHostnames.has(host)
    ) {
      console.warn(
        JSON.stringify({
          event: "turnstile_rejected",
          success: data.success,
          action: data.action,
          hostname: data.hostname,
          errors: data["error-codes"],
        })
      );
      return { ok: false, reason: "การยืนยันตัวตนไม่ผ่านหรือหมดอายุ กรุณาลองส่งใหม่อีกครั้งครับ" };
    }

    return { ok: true };
  } catch (err) {
    console.error(JSON.stringify({ event: "turnstile_exception", message: String(err) }));
    return { ok: false, reason: "ไม่สามารถเชื่อมต่อระบบป้องกันสแปมได้ กรุณาลองใหม่" };
  }
}

/**
 * Constant-time token comparison using Web Crypto (per Cloudflare Workers best practices)
 */
export async function timingSafeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const aHash = await crypto.subtle.digest("SHA-256", enc.encode(a));
  const bHash = await crypto.subtle.digest("SHA-256", enc.encode(b));
  const aBytes = new Uint8Array(aHash);
  const bBytes = new Uint8Array(bHash);
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0 && a.length === b.length;
}
