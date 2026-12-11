/**
 * 仙政通登录权限校验。
 *
 * 后端已完成 OAuth2 全流程（见 /sso/xiantong/login → callback），登录态写在
 * 服务端 HttpOnly Cookie `XIANTAO_SSO_SESSION`。前端唯一职责：每次进入系统时
 * 请求同源 `GET /sso/user`，据此判断是否放行：
 *   - 200 + code=0  → 有权限，放行
 *   - 401 / 其它异常 → 无权限，整页跳仙政通登录页
 *
 * 前端不读取、不存储、不转发 Cookie 或 token，避免凭据泄露。
 */
import { env } from '@/config/env';

const TIMEOUT = 8_000;

export interface SsoUser {
  id: string
  userId: string
  loginName: string
  name: string
  mobile: string
}

interface SsoUserResponse {
  code: number
  message?: string
  data?: SsoUser
}

export type AuthResult =
  | { authorized: true; user: SsoUser }
  | { authorized: false; reason: 'disabled' | 'not-logged-in' | 'error' }

/**
 * 校验当前会话是否具备仙政通权限。
 * 鉴权未启用（dev 构建）时直接放行，返回 disabled 以区分真实无权限。
 */
export async function checkSsoPermission(): Promise<AuthResult> {
  if (!env.auth.enabled) return { authorized: false, reason: 'disabled' };

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT);

  try {
    const response = await fetch(env.auth.userApi, {
      method: 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: controller.signal,
    });

    if (!response.ok) return { authorized: false, reason: 'not-logged-in' };

    const body = (await response.json()) as SsoUserResponse;
    if (body.code === 0 && body.data && typeof body.data === 'object') {
      return { authorized: true, user: body.data };
    }
    return { authorized: false, reason: 'not-logged-in' };
  } catch {
    return { authorized: false, reason: 'error' };
  } finally {
    window.clearTimeout(timer);
  }
}

/** 整页跳转到仙政通登录入口。replace 避免用户回退到无权限页面。 */
export function redirectToSsoLogin(): void {
  window.location.replace(env.auth.loginUrl);
}

/**
 * 退出登录：同源 POST logoutUrl（须带 X-SSO-Logout:1）。
 * 后端销毁本服务会话并删除 HttpOnly Cookie；不跳认证中心 / CAS。
 * 返回是否成功，由调用方清理前端状态并决定后续跳转。
 */
export async function logoutSso(): Promise<boolean> {
  try {
    const response = await fetch(env.auth.logoutUrl, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'X-SSO-Logout': '1' },
    });
    return response.ok;
  } catch {
    return false;
  }
}
