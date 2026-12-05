DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.businesses
    GROUP BY user_id
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION
      'Cannot enforce one business per user: duplicate businesses already exist. Review and reconcile them before applying this migration.';
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_businesses_user_id_unique
  ON public.businesses(user_id);
