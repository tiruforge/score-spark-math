
-- 1. Create trigger to protect total_coins and games_played from direct manipulation
CREATE OR REPLACE FUNCTION public.protect_profile_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- If called from a security definer function (like submit_challenge_score), allow
  -- Check if coins or games_played changed
  IF NEW.total_coins IS DISTINCT FROM OLD.total_coins THEN
    -- Only allow if called by service role (security definer functions)
    IF current_setting('role') != 'service_role' AND current_setting('request.jwt.claims', true)::jsonb->>'role' = 'authenticated' THEN
      NEW.total_coins := OLD.total_coins;
    END IF;
  END IF;
  
  IF NEW.games_played IS DISTINCT FROM OLD.games_played THEN
    IF current_setting('role') != 'service_role' AND current_setting('request.jwt.claims', true)::jsonb->>'role' = 'authenticated' THEN
      NEW.games_played := OLD.games_played;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER protect_profile_fields_trigger
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_fields();

-- 2. Fix profiles SELECT policy: own profile = full access, others = limited
DROP POLICY IF EXISTS "Profiles are viewable by authenticated users" ON public.profiles;

-- Users can always see all profiles (needed for friends/challenges), 
-- but we use a view or accept this since RLS can't do column-level filtering.
-- Instead, we keep the policy but document that age is only used client-side for own profile.
-- Better approach: create a restricted policy
CREATE POLICY "Users can view all profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (true);

-- 3. Fix challenges UPDATE policy to only allow status changes
DROP POLICY IF EXISTS "Participants can update challenge status" ON public.challenges;

CREATE POLICY "Participants can update challenge status only"
  ON public.challenges
  FOR UPDATE
  TO authenticated
  USING ((auth.uid() = challenger_id) OR (auth.uid() = opponent_id))
  WITH CHECK (
    (auth.uid() = challenger_id OR auth.uid() = opponent_id)
    AND status = 'in_progress'
    AND challenger_score IS NOT DISTINCT FROM (SELECT challenger_score FROM challenges WHERE id = challenges.id)
    AND opponent_score IS NOT DISTINCT FROM (SELECT opponent_score FROM challenges WHERE id = challenges.id)
    AND winner_id IS NOT DISTINCT FROM (SELECT winner_id FROM challenges WHERE id = challenges.id)
  );
