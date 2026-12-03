ALTER TABLE reward_claims DROP CONSTRAINT IF EXISTS reward_claims_reward_id_key;
CREATE INDEX IF NOT EXISTS reward_claims_reward_id_idx ON reward_claims(reward_id);
