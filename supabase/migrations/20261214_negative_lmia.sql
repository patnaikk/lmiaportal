-- Refused (negative) LMIA history, from ESDC's quarterly "Negative LMIA Employers List".
-- A refusal is NOT a finding of wrongdoing: ESDC refuses for many reasons (wage,
-- labour-market test, incomplete file). This table is informational only.
CREATE TABLE IF NOT EXISTS negative_lmia (
  id                   SERIAL PRIMARY KEY,
  province             VARCHAR(100),
  program_stream       VARCHAR(100),
  employer_name        VARCHAR(255),
  employer_normalized  VARCHAR(255),
  address              VARCHAR(500),
  city                 VARCHAR(100),
  noc_code             VARCHAR(10),
  occupation_title     VARCHAR(255),
  incorporate_status   VARCHAR(50),
  refused_lmias        INTEGER,
  refused_positions    INTEGER,
  postal_code          VARCHAR(10),
  quarter              VARCHAR(20),
  ingested_at          TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_negative_employer_trgm
  ON negative_lmia USING GIN (employer_normalized gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_negative_quarter ON negative_lmia (quarter);

ALTER TABLE negative_lmia ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read on negative_lmia"
  ON negative_lmia FOR SELECT TO anon USING (true);

CREATE OR REPLACE FUNCTION search_negative_lmia(
  query_normalized TEXT,
  sim_threshold    FLOAT DEFAULT 0.55
)
RETURNS SETOF negative_lmia
LANGUAGE sql
STABLE
AS $$
  SELECT *
  FROM negative_lmia
  WHERE similarity(employer_normalized, query_normalized) >= sim_threshold
  ORDER BY similarity(employer_normalized, query_normalized) DESC, quarter DESC
  LIMIT 50;
$$;
