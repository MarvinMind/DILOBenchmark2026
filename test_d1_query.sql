SELECT id, type, file, region, country, path, va, bva, nva, as_val, ps, sk, mk, co 
FROM benchmarks 
ORDER BY created_at DESC 
LIMIT 5;
