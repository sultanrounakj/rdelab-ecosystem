CREATE TABLE IF NOT EXISTS public.scan_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_url text NOT NULL CHECK (length(target_url) BETWEEN 1 AND 2048),
  created_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'started'
    CHECK (status IN ('started', 'success', 'error'))
);

CREATE INDEX IF NOT EXISTS scan_history_user_created_idx
  ON public.scan_history (user_id, created_at DESC);

ALTER TABLE public.scan_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read their own scan history" ON public.scan_history;
CREATE POLICY "Users can read their own scan history"
  ON public.scan_history
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

GRANT SELECT ON public.scan_history TO authenticated;

CREATE OR REPLACE FUNCTION public.reserve_seo_scan(p_target_url text)
RETURNS TABLE (scan_id uuid, scans_remaining integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_day_start timestamptz;
  v_used bigint;
  v_scan_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '28000';
  END IF;

  IF p_target_url IS NULL
    OR pg_catalog.length(pg_catalog.btrim(p_target_url)) = 0
    OR pg_catalog.length(p_target_url) > 2048
    OR p_target_url !~* '^https?://'
  THEN
    RAISE EXCEPTION 'invalid_target_url' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text, 0)
  );

  v_day_start := pg_catalog.date_trunc('day', pg_catalog.now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';

  SELECT pg_catalog.count(*)
    INTO v_used
    FROM public.scan_history
    WHERE user_id = v_user_id
      AND created_at >= v_day_start;

  IF v_used >= 10 THEN
    RAISE EXCEPTION 'daily_scan_limit_reached' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.scan_history (user_id, target_url, status)
    VALUES (v_user_id, p_target_url, 'started')
    RETURNING id INTO v_scan_id;

  RETURN QUERY SELECT v_scan_id, (10 - v_used - 1)::integer;
END;
$function$;

CREATE OR REPLACE FUNCTION public.complete_seo_scan(
  p_scan_id uuid,
  p_status text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '28000';
  END IF;

  IF p_status IS NULL OR p_status NOT IN ('success', 'error') THEN
    RAISE EXCEPTION 'invalid_scan_status' USING ERRCODE = '22023';
  END IF;

  UPDATE public.scan_history
    SET status = p_status
    WHERE id = p_scan_id
      AND user_id = v_user_id
      AND status = 'started';

  RETURN FOUND;
END;
$function$;

REVOKE ALL ON FUNCTION public.reserve_seo_scan(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.complete_seo_scan(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reserve_seo_scan(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_seo_scan(uuid, text) TO authenticated;
