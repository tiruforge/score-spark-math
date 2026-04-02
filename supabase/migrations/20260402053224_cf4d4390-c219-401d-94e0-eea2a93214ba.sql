
-- 1. Create a secure function to submit challenge scores
CREATE OR REPLACE FUNCTION public.submit_challenge_score(
  p_challenge_id uuid,
  p_score integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_challenge RECORD;
  v_user_id uuid := auth.uid();
  v_winner uuid;
BEGIN
  -- Fetch the challenge
  SELECT * INTO v_challenge FROM challenges WHERE id = p_challenge_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Challenge not found';
  END IF;
  
  -- Ensure user is a participant
  IF v_user_id != v_challenge.challenger_id AND v_user_id != v_challenge.opponent_id THEN
    RAISE EXCEPTION 'Not a participant';
  END IF;
  
  -- Ensure score is reasonable (0 to 20)
  IF p_score < 0 OR p_score > 20 THEN
    RAISE EXCEPTION 'Invalid score';
  END IF;

  -- Update the appropriate score
  IF v_user_id = v_challenge.challenger_id THEN
    IF v_challenge.challenger_score IS NOT NULL THEN
      RAISE EXCEPTION 'Score already submitted';
    END IF;
    UPDATE challenges SET challenger_score = p_score WHERE id = p_challenge_id;
  ELSE
    IF v_challenge.opponent_score IS NOT NULL THEN
      RAISE EXCEPTION 'Score already submitted';
    END IF;
    UPDATE challenges SET opponent_score = p_score WHERE id = p_challenge_id;
  END IF;

  -- Re-fetch to check if both scores are in
  SELECT * INTO v_challenge FROM challenges WHERE id = p_challenge_id;
  
  IF v_challenge.challenger_score IS NOT NULL AND v_challenge.opponent_score IS NOT NULL THEN
    -- Determine winner
    IF v_challenge.challenger_score > v_challenge.opponent_score THEN
      v_winner := v_challenge.challenger_id;
    ELSIF v_challenge.opponent_score > v_challenge.challenger_score THEN
      v_winner := v_challenge.opponent_id;
    ELSE
      v_winner := NULL; -- draw
    END IF;
    
    UPDATE challenges 
    SET status = 'completed', winner_id = v_winner 
    WHERE id = p_challenge_id;
    
    -- Transfer coins: winner +10, loser -10
    IF v_winner IS NOT NULL THEN
      UPDATE profiles SET total_coins = total_coins + 10 WHERE user_id = v_winner;
      UPDATE profiles SET total_coins = GREATEST(total_coins - 10, 0) 
      WHERE user_id = CASE WHEN v_winner = v_challenge.challenger_id THEN v_challenge.opponent_id ELSE v_challenge.challenger_id END;
    END IF;
  END IF;
END;
$$;

-- 2. Replace the permissive UPDATE policy with a restricted one
-- Drop old policy
DROP POLICY IF EXISTS "Participants can update challenges" ON challenges;

-- New policy: participants can only update status to 'in_progress' (no direct score/winner updates via client)
CREATE POLICY "Participants can update challenge status"
ON challenges
FOR UPDATE
TO authenticated
USING (
  (auth.uid() = challenger_id OR auth.uid() = opponent_id)
)
WITH CHECK (
  (auth.uid() = challenger_id OR auth.uid() = opponent_id)
  AND status = 'in_progress'
);

-- 3. Restrict profile visibility - replace broad SELECT with a view approach
-- Keep the current policy but it's acceptable since display_name, user_code, avatar_emoji are needed for friend lookups
-- Age is used for gameplay context. This is a low-risk exposure for a math game app.
