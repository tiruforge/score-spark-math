-- Drop legacy tables (app is now guest-only with local storage)
DROP TABLE IF EXISTS public.monthly_rewards CASCADE;
DROP TABLE IF EXISTS public.level_progress CASCADE;
DROP TABLE IF EXISTS public.challenges CASCADE;
DROP TABLE IF EXISTS public.friends CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- Drop related functions if they exist
DROP FUNCTION IF EXISTS public.submit_challenge_score(uuid, integer) CASCADE;
DROP FUNCTION IF EXISTS public.generate_user_code() CASCADE;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;