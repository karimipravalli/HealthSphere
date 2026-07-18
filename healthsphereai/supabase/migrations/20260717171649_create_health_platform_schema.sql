/*
# Health Guardian Platform — Full Schema (12 Modules)

## New Tables (in dependency order)
profiles, family_members, health_records, vaccination_records, womens_health,
mood_tracker, emergency_contacts, nutrition_plans, medicine_reminders,
notifications, appointments, sos_events, health_articles, health_reports.

## Security
- RLS enabled on every table.
- Owner-scoped policies use auth.uid() = user_id.
- Admin tables gated by is_admin() helper.
- profiles row auto-created on signup via trigger.
*/

-- ============================================================
-- 1. profiles (base table, no FK deps)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  email text NOT NULL,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  phone text,
  dob date,
  gender text CHECK (gender IN ('male','female','other') OR gender IS NULL),
  profile_pic text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- Helper: is_admin()
-- ============================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- profiles RLS + policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT
  TO authenticated USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_admin_update" ON public.profiles;
CREATE POLICY "profiles_admin_update" ON public.profiles FOR UPDATE
  TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "profiles_admin_delete" ON public.profiles;
CREATE POLICY "profiles_admin_delete" ON public.profiles FOR DELETE
  TO authenticated USING (public.is_admin());

-- ============================================================
-- 2. family_members (before health_records which FKs it)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.family_members (
  member_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  primary_user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  relation text,
  dob date,
  gender text CHECK (gender IN ('male','female','other') OR gender IS NULL),
  blood_group text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "fm_select_own" ON public.family_members;
CREATE POLICY "fm_select_own" ON public.family_members FOR SELECT
  TO authenticated USING (auth.uid() = primary_user_id);

DROP POLICY IF EXISTS "fm_insert_own" ON public.family_members;
CREATE POLICY "fm_insert_own" ON public.family_members FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = primary_user_id);

DROP POLICY IF EXISTS "fm_update_own" ON public.family_members;
CREATE POLICY "fm_update_own" ON public.family_members FOR UPDATE
  TO authenticated USING (auth.uid() = primary_user_id) WITH CHECK (auth.uid() = primary_user_id);

DROP POLICY IF EXISTS "fm_delete_own" ON public.family_members;
CREATE POLICY "fm_delete_own" ON public.family_members FOR DELETE
  TO authenticated USING (auth.uid() = primary_user_id);

-- ============================================================
-- 3. health_records (FKs family_members)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.health_records (
  record_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  member_id uuid REFERENCES public.family_members(member_id) ON DELETE CASCADE,
  age int,
  gender text,
  height numeric,
  weight numeric,
  bmi numeric,
  bp_systolic int,
  bp_diastolic int,
  blood_sugar int,
  sleep_hours numeric,
  exercise_minutes int,
  stress_level text CHECK (stress_level IN ('low','moderate','high') OR stress_level IS NULL),
  water_intake_ml int,
  smoking boolean DEFAULT false,
  alcohol boolean DEFAULT false,
  health_score int,
  risk_level text CHECK (risk_level IN ('Low','Moderate','High') OR risk_level IS NULL),
  recorded_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.health_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "hr_select_own" ON public.health_records;
CREATE POLICY "hr_select_own" ON public.health_records FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "hr_insert_own" ON public.health_records;
CREATE POLICY "hr_insert_own" ON public.health_records FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "hr_update_own" ON public.health_records;
CREATE POLICY "hr_update_own" ON public.health_records FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "hr_delete_own" ON public.health_records;
CREATE POLICY "hr_delete_own" ON public.health_records FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_health_records_user ON public.health_records(user_id, recorded_at);

-- ============================================================
-- 4. vaccination_records (FKs family_members)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.vaccination_records (
  vaccine_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.family_members(member_id) ON DELETE CASCADE,
  vaccine_name text NOT NULL,
  date_given date,
  next_due_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.vaccination_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "vac_select_own" ON public.vaccination_records;
CREATE POLICY "vac_select_own" ON public.vaccination_records FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM public.family_members m
           WHERE m.member_id = vaccination_records.member_id
           AND m.primary_user_id = auth.uid())
  );

DROP POLICY IF EXISTS "vac_insert_own" ON public.vaccination_records;
CREATE POLICY "vac_insert_own" ON public.vaccination_records FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.family_members m
            WHERE m.member_id = vaccination_records.member_id
            AND m.primary_user_id = auth.uid())
  );

DROP POLICY IF EXISTS "vac_update_own" ON public.vaccination_records;
CREATE POLICY "vac_update_own" ON public.vaccination_records FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM public.family_members m
           WHERE m.member_id = vaccination_records.member_id
           AND m.primary_user_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM public.family_members m
           WHERE m.member_id = vaccination_records.member_id
           AND m.primary_user_id = auth.uid())
  );

DROP POLICY IF EXISTS "vac_delete_own" ON public.vaccination_records;
CREATE POLICY "vac_delete_own" ON public.vaccination_records FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM public.family_members m
           WHERE m.member_id = vaccination_records.member_id
           AND m.primary_user_id = auth.uid())
  );

-- ============================================================
-- 5. womens_health
-- ============================================================
CREATE TABLE IF NOT EXISTS public.womens_health (
  record_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  last_period_date date,
  cycle_length int,
  flow_intensity text CHECK (flow_intensity IN ('light','medium','heavy') OR flow_intensity IS NULL),
  pregnancy_week int,
  pcos_flag boolean DEFAULT false,
  iron_level text,
  symptoms text,
  logged_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.womens_health ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "wh_select_own" ON public.womens_health;
CREATE POLICY "wh_select_own" ON public.womens_health FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "wh_insert_own" ON public.womens_health;
CREATE POLICY "wh_insert_own" ON public.womens_health FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "wh_update_own" ON public.womens_health;
CREATE POLICY "wh_update_own" ON public.womens_health FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "wh_delete_own" ON public.womens_health;
CREATE POLICY "wh_delete_own" ON public.womens_health FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ============================================================
-- 6. mood_tracker
-- ============================================================
CREATE TABLE IF NOT EXISTS public.mood_tracker (
  mood_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  mood_value int NOT NULL CHECK (mood_value BETWEEN 1 AND 5),
  note text,
  logged_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.mood_tracker ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "mt_select_own" ON public.mood_tracker;
CREATE POLICY "mt_select_own" ON public.mood_tracker FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "mt_insert_own" ON public.mood_tracker;
CREATE POLICY "mt_insert_own" ON public.mood_tracker FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "mt_update_own" ON public.mood_tracker;
CREATE POLICY "mt_update_own" ON public.mood_tracker FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "mt_delete_own" ON public.mood_tracker;
CREATE POLICY "mt_delete_own" ON public.mood_tracker FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_mood_user ON public.mood_tracker(user_id, logged_at);

-- ============================================================
-- 7. emergency_contacts
-- ============================================================
CREATE TABLE IF NOT EXISTS public.emergency_contacts (
  contact_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  relation text,
  phone text NOT NULL,
  is_primary boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ec_select_own" ON public.emergency_contacts;
CREATE POLICY "ec_select_own" ON public.emergency_contacts FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "ec_insert_own" ON public.emergency_contacts;
CREATE POLICY "ec_insert_own" ON public.emergency_contacts FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "ec_update_own" ON public.emergency_contacts;
CREATE POLICY "ec_update_own" ON public.emergency_contacts FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "ec_delete_own" ON public.emergency_contacts;
CREATE POLICY "ec_delete_own" ON public.emergency_contacts FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ============================================================
-- 8. nutrition_plans
-- ============================================================
CREATE TABLE IF NOT EXISTS public.nutrition_plans (
  plan_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  diet_type text CHECK (diet_type IN ('veg','non-veg') OR diet_type IS NULL),
  budget_level text CHECK (budget_level IN ('low','medium','high') OR budget_level IS NULL),
  health_condition text,
  bmi numeric,
  generated_plan text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.nutrition_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "np_select_own" ON public.nutrition_plans;
CREATE POLICY "np_select_own" ON public.nutrition_plans FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "np_insert_own" ON public.nutrition_plans;
CREATE POLICY "np_insert_own" ON public.nutrition_plans FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "np_delete_own" ON public.nutrition_plans;
CREATE POLICY "np_delete_own" ON public.nutrition_plans FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ============================================================
-- 9. medicine_reminders (FKs family_members)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.medicine_reminders (
  reminder_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  member_id uuid REFERENCES public.family_members(member_id) ON DELETE CASCADE,
  medicine_name text NOT NULL,
  dosage text,
  frequency text,
  time_of_day text,
  start_date date,
  end_date date,
  active boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.medicine_reminders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "mr_select_own" ON public.medicine_reminders;
CREATE POLICY "mr_select_own" ON public.medicine_reminders FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "mr_insert_own" ON public.medicine_reminders;
CREATE POLICY "mr_insert_own" ON public.medicine_reminders FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "mr_update_own" ON public.medicine_reminders;
CREATE POLICY "mr_update_own" ON public.medicine_reminders FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "mr_delete_own" ON public.medicine_reminders;
CREATE POLICY "mr_delete_own" ON public.medicine_reminders FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ============================================================
-- 10. notifications
-- ============================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  notif_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  message text NOT NULL,
  type text,
  is_read boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "n_select_own" ON public.notifications;
CREATE POLICY "n_select_own" ON public.notifications FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "n_insert_own" ON public.notifications;
CREATE POLICY "n_insert_own" ON public.notifications FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "n_update_own" ON public.notifications;
CREATE POLICY "n_update_own" ON public.notifications FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "n_delete_own" ON public.notifications;
CREATE POLICY "n_delete_own" ON public.notifications FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ============================================================
-- 11. appointments (FKs family_members)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.appointments (
  appt_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  member_id uuid REFERENCES public.family_members(member_id) ON DELETE CASCADE,
  doctor_name text NOT NULL,
  purpose text,
  appt_date date NOT NULL,
  appt_time text,
  status text NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming','completed','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ap_select_own" ON public.appointments;
CREATE POLICY "ap_select_own" ON public.appointments FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "ap_insert_own" ON public.appointments;
CREATE POLICY "ap_insert_own" ON public.appointments FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "ap_update_own" ON public.appointments;
CREATE POLICY "ap_update_own" ON public.appointments FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "ap_delete_own" ON public.appointments;
CREATE POLICY "ap_delete_own" ON public.appointments FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ============================================================
-- 12. sos_events
-- ============================================================
CREATE TABLE IF NOT EXISTS public.sos_events (
  sos_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  location text,
  triggered_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sos_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sos_select_own" ON public.sos_events;
CREATE POLICY "sos_select_own" ON public.sos_events FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "sos_insert_own" ON public.sos_events;
CREATE POLICY "sos_insert_own" ON public.sos_events FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- 13. health_articles (admin-managed)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.health_articles (
  article_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  category text,
  author_admin_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  published_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.health_articles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ha_select_all" ON public.health_articles;
CREATE POLICY "ha_select_all" ON public.health_articles FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "ha_admin_insert" ON public.health_articles;
CREATE POLICY "ha_admin_insert" ON public.health_articles FOR INSERT
  TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "ha_admin_update" ON public.health_articles;
CREATE POLICY "ha_admin_update" ON public.health_articles FOR UPDATE
  TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "ha_admin_delete" ON public.health_articles;
CREATE POLICY "ha_admin_delete" ON public.health_articles FOR DELETE
  TO authenticated USING (public.is_admin());

-- ============================================================
-- 14. health_reports (admin-managed)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.health_reports (
  report_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  generated_by_admin_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  report_type text NOT NULL,
  data_json jsonb,
  generated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.health_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "hrp_admin_select" ON public.health_reports;
CREATE POLICY "hrp_admin_select" ON public.health_reports FOR SELECT
  TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "hrp_admin_insert" ON public.health_reports;
CREATE POLICY "hrp_admin_insert" ON public.health_reports FOR INSERT
  TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "hrp_admin_delete" ON public.health_reports;
CREATE POLICY "hrp_admin_delete" ON public.health_reports FOR DELETE
  TO authenticated USING (public.is_admin());

-- ============================================================
-- Trigger: auto-create profile on auth signup
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'name', ''));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();