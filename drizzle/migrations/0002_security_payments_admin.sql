-- =====================================================================
-- 0002 — Security hardening, real payments, admin-managed keys & AI limits
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Roles are never granted from an email address any more.
--    Every new signup is a plain "user"; admins are promoted from the
--    admin portal (Users & roles) by a super admin.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (NEW.id, NEW.raw_user_meta_data ->> 'full_name', NEW.email, NEW.raw_user_meta_data ->> 'phone')
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user') ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- A super admin can never remove the last super admin (prevents lock-out).
CREATE OR REPLACE FUNCTION public.protect_last_super_admin()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF OLD.role = 'super_admin'
     AND (TG_OP = 'DELETE' OR NEW.role <> 'super_admin')
     AND (SELECT count(*) FROM public.user_roles WHERE role = 'super_admin') <= 1 THEN
    RAISE EXCEPTION 'Cannot remove the last super admin';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.protect_last_super_admin() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_protect_last_super_admin ON public.user_roles;
CREATE TRIGGER trg_protect_last_super_admin BEFORE UPDATE OR DELETE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.protect_last_super_admin();

-- ---------------------------------------------------------------------
-- 2. Orders: created and marked paid only by the server.
--    Customers can read their own orders; admins can read/update all.
-- ---------------------------------------------------------------------
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS subtotal integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_code text,
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS contact_name text,
  ADD COLUMN IF NOT EXISTS shipping_address text,
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS payment_provider text,
  ADD COLUMN IF NOT EXISTS provider_order_id text,
  ADD COLUMN IF NOT EXISTS provider_payment_id text,
  ADD COLUMN IF NOT EXISTS charged_amount numeric(12,2),
  ADD COLUMN IF NOT EXISTS charged_currency text,
  ADD COLUMN IF NOT EXISTS paid_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_allowed_check;
UPDATE public.orders SET status = 'pending'
  WHERE status NOT IN ('pending','paid','confirmed','fulfilled','cancelled','failed','refunded');
ALTER TABLE public.orders ADD CONSTRAINT orders_status_allowed_check
  CHECK (status IN ('pending','paid','confirmed','fulfilled','cancelled','failed','refunded'));
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_provider_order ON public.orders(payment_provider, provider_order_id)
  WHERE provider_order_id IS NOT NULL;

DROP TRIGGER IF EXISTS trg_orders_updated ON public.orders;
CREATE TRIGGER trg_orders_updated BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP POLICY IF EXISTS "Users manage own orders" ON public.orders;
DROP POLICY IF EXISTS "Users read own orders" ON public.orders;
CREATE POLICY "Users read own orders" ON public.orders FOR SELECT TO authenticated USING (auth.uid() = user_id);
REVOKE INSERT, DELETE ON public.orders FROM authenticated;
GRANT SELECT, UPDATE ON public.orders TO authenticated; -- UPDATE only passes the admin policy

DROP POLICY IF EXISTS "Users insert own order items" ON public.order_items;
REVOKE INSERT, UPDATE, DELETE ON public.order_items FROM authenticated;

-- ---------------------------------------------------------------------
-- 3. Trip requests: users create and read their own; only admins change status.
-- ---------------------------------------------------------------------
DROP POLICY IF EXISTS "Users manage own trip requests" ON public.trip_requests;
DROP POLICY IF EXISTS "Users read own trip requests" ON public.trip_requests;
DROP POLICY IF EXISTS "Users create own trip requests" ON public.trip_requests;
DROP POLICY IF EXISTS "Users delete own trip requests" ON public.trip_requests;
CREATE POLICY "Users read own trip requests" ON public.trip_requests FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users create own trip requests" ON public.trip_requests FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND status = 'requested');
CREATE POLICY "Users delete own trip requests" ON public.trip_requests FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- 4. Discount codes are no longer readable by the public.
--    Codes are checked by the server at checkout.
-- ---------------------------------------------------------------------
DROP POLICY IF EXISTS "Anyone reads active codes" ON public.discount_codes;
DROP POLICY IF EXISTS "Admins read codes" ON public.discount_codes;
REVOKE SELECT ON public.discount_codes FROM anon;
CREATE POLICY "Admins read codes" ON public.discount_codes FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));

-- ---------------------------------------------------------------------
-- 5. Sensitive site settings (payments, features, AI) are super-admin only.
-- ---------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins manage config" ON public.site_config;
CREATE POLICY "Admins manage config" ON public.site_config FOR ALL TO authenticated
  USING (
    public.is_admin(auth.uid())
    AND (key NOT IN ('payment_settings','feature_flags','ai_settings') OR public.has_role(auth.uid(),'super_admin'))
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    AND (key NOT IN ('payment_settings','feature_flags','ai_settings') OR public.has_role(auth.uid(),'super_admin'))
  );

INSERT INTO public.site_config (key, value) VALUES
  ('payment_settings', '{"mode":"test","currency":"INR","razorpay_enabled":false,"razorpay_key_id":"","razorpay_methods":{"card":true,"upi":true,"netbanking":true,"wallet":false},"paypal_enabled":false,"paypal_client_id":"","paypal_currency":"USD","paypal_fx_fallback":0.012}'::jsonb),
  ('feature_flags', '{"shop":true,"packages":true,"ai_planner":true,"ai_assistant":true,"reviews":true,"enquiry_form":true,"customer_chat":true,"whatsapp_button":true,"discount_codes":true}'::jsonb),
  ('ai_settings', '{"provider":"gemini","model":"gemini-flash-latest","assistant_name":"Vale","planner_daily_limit":5,"assistant_daily_limit_user":40,"assistant_daily_limit_guest":15}'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
  WHERE public.site_config.key = 'payment_settings'
    AND NOT (public.site_config.value ? 'mode'); -- replace only the old placeholder payment settings

-- ---------------------------------------------------------------------
-- 6. API keys & secrets. No browser access at all: the server reads and
--    writes them with the service role after checking the caller is a
--    super admin. Values are never sent back to the browser unmasked.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.app_secrets (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);
ALTER TABLE public.app_secrets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.app_secrets FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.app_secrets TO service_role;

-- Payment provider events (webhooks + verifications), for audit and idempotency.
CREATE TABLE IF NOT EXISTS public.payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  event_id text,
  event_type text,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_events_unique ON public.payment_events(provider, event_id) WHERE event_id IS NOT NULL;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.payment_events FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.payment_events TO service_role;
GRANT SELECT ON public.payment_events TO authenticated;
CREATE POLICY "Admins read payment events" ON public.payment_events FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));

-- AI usage log for daily limits (written by the server only).
CREATE TABLE IF NOT EXISTS public.ai_usage (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  client_key text,
  kind text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ai_usage_lookup ON public.ai_usage(kind, user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ai_usage_client ON public.ai_usage(kind, client_key, created_at);
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ai_usage FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.ai_usage TO service_role;
GRANT SELECT ON public.ai_usage TO authenticated;
CREATE POLICY "Admins read ai usage" ON public.ai_usage FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));

-- Atomic discount-code usage counter (server only).
CREATE OR REPLACE FUNCTION public.use_discount_code(_code text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.discount_codes SET used_count = used_count + 1 WHERE lower(code) = lower(_code);
$$;
REVOKE EXECUTE ON FUNCTION public.use_discount_code(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.use_discount_code(text) TO service_role;
