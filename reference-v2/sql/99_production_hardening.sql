-- =============================================================================
-- ROBOTICS CLUB AVV V3 — PRODUCTION SECURITY, RLS & STOCK HARDENING MIGRATION
-- Execute this script once in: Supabase Dashboard -> SQL Editor -> Run
-- Safe & idempotent: can be re-run without data loss.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. CENTRALIZED ROLE HELPER FUNCTIONS (SECURITY DEFINER)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin_only(p_uid uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE uid = p_uid AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff_user(p_uid uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE uid = p_uid AND role IN ('admin', 'technical', 'ops', 'data', 'secretary', 'media', 'it')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_technical_or_admin(user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE uid = user_id AND role IN ('admin', 'technical')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_ops_or_admin(user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE uid = user_id AND role IN ('admin', 'ops')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_data_or_tech_or_admin(user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE uid = user_id AND role IN ('admin', 'technical', 'data')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_it_or_tech_or_admin(user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE uid = user_id AND role IN ('admin', 'technical', 'it')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_media_or_admin(user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE uid = user_id AND role IN ('admin', 'media')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_secretary_or_admin(user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE uid = user_id AND role IN ('admin', 'secretary')
  );
$$;

-- -----------------------------------------------------------------------------
-- 2. SAFE DUPLICATE-EMAIL CHECK RPC (NO PII LEAK TO ANON USERS)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.check_email_registered(p_email text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE lower(trim(email)) = lower(trim(p_email))
  );
$$;

GRANT EXECUTE ON FUNCTION public.check_email_registered(text) TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- 3. ATOMIC SEQUENTIAL MEMBER ID GENERATOR (RC-XXXX)
-- -----------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.rc_member_id_seq START 1;

DO $$
DECLARE
  v_max integer;
BEGIN
  SELECT COALESCE(MAX(
    CAST((regexp_match("memberId", '^RC-(?:2[0-9]-)?([0-9]{4})$'))[1] AS integer)
  ), 0)
  INTO v_max
  FROM public.users
  WHERE "memberId" ~ '^RC-(?:2[0-9]-)?[0-9]{4}$';

  PERFORM setval('public.rc_member_id_seq', GREATEST(v_max, 1), v_max > 0);
END $$;

CREATE OR REPLACE FUNCTION public.generate_next_rc_member_id()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_next bigint;
BEGIN
  IF NOT public.is_secretary_or_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized: only admin or secretary can allocate Member IDs.';
  END IF;

  v_next := nextval('public.rc_member_id_seq');
  RETURN 'RC-' || LPAD(v_next::text, 4, '0');
END;
$$;

GRANT EXECUTE ON FUNCTION public.generate_next_rc_member_id() TO authenticated;

-- -----------------------------------------------------------------------------
-- 4. LOCK DOWN public.users RLS + PRIVILEGE ESCALATION GUARD TRIGGER
-- -----------------------------------------------------------------------------
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Drop all wide-open legacy policies
DROP POLICY IF EXISTS "Allow public user registration" ON public.users;
DROP POLICY IF EXISTS "Allow user update profile" ON public.users;
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
DROP POLICY IF EXISTS "Select users policy" ON public.users;
DROP POLICY IF EXISTS "Insert users policy" ON public.users;
DROP POLICY IF EXISTS "Insert own profile policy" ON public.users;
DROP POLICY IF EXISTS "Update users policy" ON public.users;
DROP POLICY IF EXISTS "Delete users policy" ON public.users;

-- Only self or staff can read user rows (protects PII & qr_token from anon scraping)
CREATE POLICY "Users select self or staff" ON public.users
FOR SELECT TO authenticated
USING (
  auth.uid() = uid OR public.is_staff_user(auth.uid())
);

-- Authenticated user can only insert their own UID row
CREATE POLICY "Users insert own profile" ON public.users
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = uid
);

-- Self can update personal fields (guarded by trigger below); admin/secretary can review applicants
CREATE POLICY "Users update self or admin_secretary" ON public.users
FOR UPDATE TO authenticated
USING (
  auth.uid() = uid OR public.is_secretary_or_admin(auth.uid())
)
WITH CHECK (
  auth.uid() = uid OR public.is_secretary_or_admin(auth.uid())
);

-- Only full admin can delete user rows (cannot delete self)
CREATE POLICY "Users delete admin only" ON public.users
FOR DELETE TO authenticated
USING (
  public.is_admin_only(auth.uid()) AND auth.uid() <> uid
);

-- Column-level privilege guard trigger on public.users
CREATE OR REPLACE FUNCTION public.enforce_users_privilege_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_is_admin boolean := false;
  v_is_sec_or_admin boolean := false;
BEGIN
  -- Bypass when run directly in SQL Editor / service_role (auth.uid() IS NULL and current_user is postgres/service_role)
  IF v_caller IS NULL AND current_setting('request.jwt.claim.role', true) IS DISTINCT FROM 'anon' THEN
    RETURN NEW;
  END IF;

  v_is_admin := public.is_admin_only(v_caller);
  v_is_sec_or_admin := public.is_secretary_or_admin(v_caller);

  IF TG_OP = 'INSERT' THEN
    IF NOT v_is_admin THEN
      NEW.role := 'member';
      -- Allow verified college student account creation for General Members ("GENERAL" / "STUDENT"), otherwise force pending
      IF NEW."memberId" IN ('GENERAL', 'STUDENT') AND NEW.email ~* '@([a-z0-9-]+\.)*amrita\.edu$' THEN
        NEW.status := 'accepted';
        NEW."memberId" := NEW."memberId";
      ELSE
        NEW.status := 'pending';
        NEW."memberId" := 'PENDING';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    -- Only full admin can change 'role'
    IF NEW.role IS DISTINCT FROM OLD.role AND NOT v_is_admin THEN
      RAISE EXCEPTION 'Unauthorized: only an administrator can modify user roles.';
    END IF;

    -- Only admin or secretary can change 'status', 'memberId', or 'adminNotes'
    IF (
      NEW.status IS DISTINCT FROM OLD.status OR
      NEW."memberId" IS DISTINCT FROM OLD."memberId" OR
      NEW."adminNotes" IS DISTINCT FROM OLD."adminNotes"
    ) AND NOT v_is_sec_or_admin THEN
      RAISE EXCEPTION 'Unauthorized: insufficient privileges to modify membership status or ID.';
    END IF;

    -- Protect qr_token and uid from tampering by non-admins
    IF (NEW.qr_token IS DISTINCT FROM OLD.qr_token OR NEW.uid IS DISTINCT FROM OLD.uid) AND NOT v_is_admin THEN
      RAISE EXCEPTION 'Unauthorized: immutable identity column.';
    END IF;

    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_users_privilege_guard ON public.users;
CREATE TRIGGER trg_enforce_users_privilege_guard
BEFORE INSERT OR UPDATE ON public.users
FOR EACH ROW
EXECUTE FUNCTION public.enforce_users_privilege_guard();

-- -----------------------------------------------------------------------------
-- 5. LOCK DOWN HARDWARE REQUISITIONS, EXTENSIONS & CATEGORIES RLS
-- -----------------------------------------------------------------------------
ALTER TABLE public.hardware_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hardware_request_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extension_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.core_team ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hardware ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery ENABLE ROW LEVEL SECURITY;

-- Drop permissive hardware_requests policies
DROP POLICY IF EXISTS "Allow select for authenticated users" ON public.hardware_requests;
DROP POLICY IF EXISTS "Allow insert for authenticated users" ON public.hardware_requests;
DROP POLICY IF EXISTS "Allow update for authenticated users" ON public.hardware_requests;
DROP POLICY IF EXISTS "Requests select own or staff" ON public.hardware_requests;
DROP POLICY IF EXISTS "Requests insert own pending" ON public.hardware_requests;
DROP POLICY IF EXISTS "Requests update staff only" ON public.hardware_requests;
DROP POLICY IF EXISTS "Requests delete admin only" ON public.hardware_requests;

CREATE POLICY "Requests select own or staff" ON public.hardware_requests
FOR SELECT TO authenticated
USING (
  auth.uid() = user_id OR public.is_data_or_tech_or_admin(auth.uid())
);

CREATE POLICY "Requests insert own pending" ON public.hardware_requests
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND status = 'pending'
  AND final_requisition_id IS NULL
);

CREATE POLICY "Requests update staff only" ON public.hardware_requests
FOR UPDATE TO authenticated
USING (public.is_data_or_tech_or_admin(auth.uid()))
WITH CHECK (public.is_data_or_tech_or_admin(auth.uid()));

CREATE POLICY "Requests delete admin only" ON public.hardware_requests
FOR DELETE TO authenticated
USING (public.is_admin_only(auth.uid()));

-- hardware_request_items policies
DROP POLICY IF EXISTS "Allow select items for authenticated users" ON public.hardware_request_items;
DROP POLICY IF EXISTS "Allow insert items for authenticated users" ON public.hardware_request_items;
DROP POLICY IF EXISTS "Request items select own or staff" ON public.hardware_request_items;
DROP POLICY IF EXISTS "Request items insert own pending" ON public.hardware_request_items;

CREATE POLICY "Request items select own or staff" ON public.hardware_request_items
FOR SELECT TO authenticated
USING (
  public.is_data_or_tech_or_admin(auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.hardware_requests r
    WHERE r.id = request_id AND r.user_id = auth.uid()
  )
);

CREATE POLICY "Request items insert own pending" ON public.hardware_request_items
FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.hardware_requests r
    WHERE r.id = request_id AND r.user_id = auth.uid() AND r.status = 'pending'
  )
);

-- extension_requests policies (fixes admin review block & prevents self-approval)
DROP POLICY IF EXISTS "Allow all extension requests for authenticated users" ON public.extension_requests;
DROP POLICY IF EXISTS "Extensions select own or staff" ON public.extension_requests;
DROP POLICY IF EXISTS "Extensions insert own pending" ON public.extension_requests;
DROP POLICY IF EXISTS "Extensions update staff only" ON public.extension_requests;

CREATE POLICY "Extensions select own or staff" ON public.extension_requests
FOR SELECT TO authenticated
USING (
  auth.uid() = user_id OR public.is_data_or_tech_or_admin(auth.uid())
);

CREATE POLICY "Extensions insert own pending" ON public.extension_requests
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id AND status = 'pending'
);

CREATE POLICY "Extensions update staff only" ON public.extension_requests
FOR UPDATE TO authenticated
USING (public.is_data_or_tech_or_admin(auth.uid()))
WITH CHECK (public.is_data_or_tech_or_admin(auth.uid()));

-- inventory_categories & inventory_transactions policies (previously empty `[]`)
DROP POLICY IF EXISTS "Inventory categories public read" ON public.inventory_categories;
DROP POLICY IF EXISTS "Inventory categories staff manage" ON public.inventory_categories;
CREATE POLICY "Inventory categories public read" ON public.inventory_categories
FOR SELECT USING (true);
CREATE POLICY "Inventory categories staff manage" ON public.inventory_categories
FOR ALL TO authenticated
USING (public.is_data_or_tech_or_admin(auth.uid()))
WITH CHECK (public.is_data_or_tech_or_admin(auth.uid()));

DROP POLICY IF EXISTS "Inventory transactions staff read" ON public.inventory_transactions;
CREATE POLICY "Inventory transactions staff read" ON public.inventory_transactions
FOR SELECT TO authenticated
USING (public.is_data_or_tech_or_admin(auth.uid()));

-- Gallery: allow media team as well as admin
DROP POLICY IF EXISTS "Allow admin manage on gallery" ON public.gallery;
CREATE POLICY "Allow admin manage on gallery" ON public.gallery
FOR ALL TO authenticated
USING (public.is_media_or_admin(auth.uid()))
WITH CHECK (public.is_media_or_admin(auth.uid()));

-- -----------------------------------------------------------------------------
-- 6. SEQUENCE-BACKED HR-YY-XXXX ID + ATOMIC V3 REQUISITION STOCK MANAGEMENT
-- -----------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.hr_requisition_seq START 1;

DO $$
DECLARE
  v_max integer;
BEGIN
  SELECT COALESCE(MAX(
    CAST(SUBSTRING(final_requisition_id FROM 'HR-[0-9]+-([0-9]+)') AS integer)
  ), 0)
  INTO v_max
  FROM public.hardware_requests
  WHERE final_requisition_id ~ '^HR-[0-9]+-[0-9]+$';

  PERFORM setval('public.hr_requisition_seq', GREATEST(v_max, 1), v_max > 0);
END $$;

CREATE OR REPLACE FUNCTION public.generate_final_requisition_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  year_prefix text;
  next_seq bigint;
BEGIN
  IF NEW.status = 'approved' AND (OLD.status IS DISTINCT FROM 'approved') AND NEW.final_requisition_id IS NULL THEN
    year_prefix := to_char(CURRENT_DATE, 'YY');
    next_seq := nextval('public.hr_requisition_seq');
    NEW.final_requisition_id := 'HR-' || year_prefix || '-' || LPAD(next_seq::text, 4, '0');
    NEW.approved_at := COALESCE(NEW.approved_at, timezone('utc'::text, now()));
  END IF;
  RETURN NEW;
END;
$$;

-- Atomic Stock Deduction & Return Trigger for V3 hardware_requests
CREATE OR REPLACE FUNCTION public.handle_v3_hardware_request_stock()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item RECORD;
  v_avail integer;
BEGIN
  -- Transition into 'issued' -> verify stock & decrement availableQuantity
  IF NEW.status = 'issued' AND OLD.status NOT IN ('issued', 'overdue') THEN
    FOR v_item IN
      SELECT hardware_id, hardware_name, qty
      FROM public.hardware_request_items
      WHERE request_id = NEW.id
    LOOP
      SELECT "availableQuantity" INTO v_avail
      FROM public.hardware
      WHERE id = v_item.hardware_id
      FOR UPDATE;

      IF v_avail IS NULL THEN
        RAISE EXCEPTION 'Hardware item "%" no longer exists in inventory.', v_item.hardware_name;
      END IF;

      IF v_avail < v_item.qty THEN
        RAISE EXCEPTION 'Insufficient stock for "%": requested %, available %.', v_item.hardware_name, v_item.qty, v_avail;
      END IF;

      UPDATE public.hardware
      SET "availableQuantity" = "availableQuantity" - v_item.qty
      WHERE id = v_item.hardware_id;

      INSERT INTO public.inventory_transactions (hardware_id, request_id, qty_change, transaction_type)
      VALUES (v_item.hardware_id, NEW.id, -v_item.qty, 'issue');
    END LOOP;

    NEW.issued_at := COALESCE(NEW.issued_at, timezone('utc'::text, now()));
  END IF;

  -- Transition from 'issued' / 'overdue' -> 'returned' -> restore availableQuantity
  IF NEW.status = 'returned' AND OLD.status IN ('issued', 'overdue') THEN
    FOR v_item IN
      SELECT hardware_id, qty
      FROM public.hardware_request_items
      WHERE request_id = NEW.id
    LOOP
      UPDATE public.hardware
      SET "availableQuantity" = LEAST("totalQuantity", COALESCE("availableQuantity", 0) + v_item.qty)
      WHERE id = v_item.hardware_id;

      INSERT INTO public.inventory_transactions (hardware_id, request_id, qty_change, transaction_type)
      VALUES (v_item.hardware_id, NEW.id, v_item.qty, 'return');
    END LOOP;

    NEW.returned_at := COALESCE(NEW.returned_at, timezone('utc'::text, now()));
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_v3_hardware_request_stock ON public.hardware_requests;
CREATE TRIGGER trg_v3_hardware_request_stock
BEFORE UPDATE ON public.hardware_requests
FOR EACH ROW
EXECUTE FUNCTION public.handle_v3_hardware_request_stock();

-- -----------------------------------------------------------------------------
-- 7. ALLOW DELETING EVENTS THAT HAVE ATTENDANCE HISTORY (CASCADE)
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_attendance_checkpoint_event'
  ) THEN
    ALTER TABLE public.event_attendance DROP CONSTRAINT fk_attendance_checkpoint_event;
  END IF;

  ALTER TABLE public.event_attendance
    ADD CONSTRAINT fk_attendance_checkpoint_event
    FOREIGN KEY (checkpoint_id, event_id)
    REFERENCES public.event_checkpoints(id, event_id)
    ON DELETE CASCADE;
END $$;

-- -----------------------------------------------------------------------------
-- 8. ENSURE STORAGE BUCKETS EXIST WITH ROLE-SCOPED POLICIES
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('applicants', 'applicants', true),
  ('events', 'events', true),
  ('gallery', 'gallery', true),
  ('team-images', 'team-images', true),
  ('projects', 'projects', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Events bucket policies
DROP POLICY IF EXISTS "events_public_read" ON storage.objects;
DROP POLICY IF EXISTS "events_ops_write" ON storage.objects;
DROP POLICY IF EXISTS "events_ops_delete" ON storage.objects;

CREATE POLICY "events_public_read" ON storage.objects
FOR SELECT USING (bucket_id = 'events');

CREATE POLICY "events_ops_write" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'events' AND public.is_ops_or_admin(auth.uid()));

CREATE POLICY "events_ops_delete" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'events' AND public.is_ops_or_admin(auth.uid()));

COMMIT;

NOTIFY pgrst, 'reload schema';
