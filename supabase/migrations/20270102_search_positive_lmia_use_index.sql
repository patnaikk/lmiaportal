-- search_positive_lmia compared similarity(...) >= threshold, which cannot use
-- idx_employer_trgm, so every call scanned all of positive_lmia (~70k rows).
-- The % operator can use the index. Same rows, same order.
--
-- Supabase refuses "SET pg_trgm.similarity_threshold" on a function, so the
-- threshold % reads is set with pg_trgm's own set_limit(). It is set a hair low
-- to avoid rounding; the similarity() filter applies the exact cut. set_limit
-- makes the function VOLATILE, which rpc() calls (POST) allow.
--
-- SECURITY DEFINER keeps row-level security from blocking the index; the table
-- is already publicly readable.
CREATE OR REPLACE FUNCTION search_positive_lmia(
  query_normalized TEXT,
  sim_threshold    FLOAT DEFAULT 0.55
)
RETURNS SETOF positive_lmia
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  PERFORM set_limit((sim_threshold - 0.001)::real);
  RETURN QUERY
    SELECT *
    FROM positive_lmia p
    WHERE p.employer_normalized % query_normalized
      AND similarity(p.employer_normalized, query_normalized) >= sim_threshold
    ORDER BY
      similarity(p.employer_normalized, query_normalized) DESC,
      p.quarter DESC
    LIMIT 50;
END;
$$;
