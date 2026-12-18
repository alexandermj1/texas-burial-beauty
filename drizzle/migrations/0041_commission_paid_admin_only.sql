CREATE OR REPLACE FUNCTION public.guard_commission_paid()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  -- The system and the service role keep full control; so do admins.
  IF coalesce(auth.role(), '') IN ('', 'service_role') THEN RETURN NEW; END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin') THEN RETURN NEW; END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.commission_status = 'paid' THEN
      RAISE EXCEPTION 'Only an admin can mark a commission as paid.' USING ERRCODE = 'insufficient_privilege';
    END IF;
  ELSIF NEW.commission_status IS DISTINCT FROM OLD.commission_status
     AND (NEW.commission_status = 'paid' OR OLD.commission_status = 'paid') THEN
    RAISE EXCEPTION 'Only an admin can mark a commission as paid.' USING ERRCODE = 'insufficient_privilege';
  ELSIF OLD.commission_status = 'paid' AND NEW.commission_amount IS DISTINCT FROM OLD.commission_amount THEN
    RAISE EXCEPTION 'A paid commission can only be changed by an admin.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER guard_commission_paid
BEFORE INSERT OR UPDATE ON public.plot_reservations
FOR EACH ROW EXECUTE FUNCTION public.guard_commission_paid();

CREATE TRIGGER guard_commission_paid
BEFORE INSERT OR UPDATE ON public.sales
FOR EACH ROW EXECUTE FUNCTION public.guard_commission_paid();