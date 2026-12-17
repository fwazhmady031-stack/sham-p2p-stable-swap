import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getState, login, logout, setControls, setup } from "./admin.server";

const creds = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(200) });

export const adminState = createServerFn({ method: "GET" }).handler(() => getState());

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((d) => creds.parse(d))
  .handler(({ data }) => login(data.email, data.password));

export const adminSetup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => creds.extend({ password: z.string().min(8).max(200).regex(/\p{L}/u).regex(/\d/) }).parse(d))
  .handler(({ data, context }) => setup(context.userId, data.email, data.password));

export const adminLogout = createServerFn({ method: "POST" }).handler(async () => { await logout(); return { ok: true }; });

export const adminSetControls = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ frozen: z.boolean().optional(), paused: z.boolean().optional() }).parse(d))
  .handler(({ data }) => setControls({ ...(data.frozen !== undefined && { frozen: data.frozen }), ...(data.paused !== undefined && { paused: data.paused }) }));
