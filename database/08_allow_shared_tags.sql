-- =====================================================================
-- 08_allow_shared_tags.sql : let ONE RFID tag be assigned to MANY products
-- For databases created BEFORE this change (fresh installs already get it from 01 + 03).
-- Safe to run more than once. Run as the role that owns the tables, e.g.
--   psql -h localhost -U textracer -d textracer -f database/08_allow_shared_tags.sql
-- =====================================================================
BEGIN;

-- 1) drop the one-tag-one-product rule (the UNIQUE constraint on products.rfid_uid)
DO $$
DECLARE c text;
BEGIN
  FOR c IN SELECT con.conname FROM pg_constraint con
            WHERE con.conrelid = 'public.products'::regclass AND con.contype = 'u'
              AND (SELECT array_agg(a.attname::text) FROM pg_attribute a
                    WHERE a.attrelid = con.conrelid AND a.attnum = ANY (con.conkey)) = ARRAY['rfid_uid']
  LOOP
    EXECUTE format('ALTER TABLE public.products DROP CONSTRAINT %I', c);
  END LOOP;
END $$;

-- 2) keep tag lookups fast (the unique index that was dropped used to do this)
CREATE INDEX IF NOT EXISTS ix_products_rfid_uid ON products(rfid_uid);

-- 3) a tap now applies to every product carrying the tag
CREATE OR REPLACE FUNCTION record_scan(
  p_uid         text,
  p_reader_code text,
  p_actor       uuid        DEFAULT NULL,
  p_device_ts   timestamptz DEFAULT NULL)
RETURNS TABLE (out_result scan_result, out_product_id uuid,
               out_from_stage stage_code, out_to_stage stage_code, out_detail text)
LANGUAGE plpgsql AS $$
DECLARE
  v_uid    text := upper(trim(p_uid));
  v_reader readers%ROWTYPE;
  v_prod   products%ROWTYPE;
  v_trans  allowed_transitions%ROWTYPE;
  v_res    scan_result;
  v_detail text;
  v_found  boolean := false;
BEGIN
  SELECT * INTO v_reader FROM readers WHERE reader_code = p_reader_code AND is_active;
  IF NOT FOUND THEN
    v_res := 'rejected_unknown_reader'; v_detail := 'Reader not registered or inactive';
    INSERT INTO scan_logs(rfid_uid, reader_code, product_id, reader_id, result, detail, device_ts)
    VALUES (v_uid, p_reader_code, NULL, NULL, v_res, v_detail, p_device_ts);
    RETURN QUERY SELECT v_res, NULL::uuid, NULL::stage_code, NULL::stage_code, v_detail;
    RETURN;
  END IF;

  FOR v_prod IN SELECT * FROM products WHERE rfid_uid = v_uid ORDER BY created_at, id FOR UPDATE LOOP
    v_found := true;
    IF v_prod.status IN ('rejected','shipped') THEN
      v_res := 'rejected_product_blocked'; v_detail := format('Product is %s', v_prod.status);
    ELSIF v_prod.current_stage = v_reader.stage THEN
      v_res := 'duplicate'; v_detail := 'Product already at this stage';
    ELSE
      SELECT * INTO v_trans FROM allowed_transitions
       WHERE from_stage = v_prod.current_stage AND to_stage = v_reader.stage AND kind = 'forward';
      IF NOT FOUND THEN
        v_res := 'rejected_out_of_sequence';
        v_detail := format('Cannot move from %s to %s', v_prod.current_stage, v_reader.stage);
      ELSIF v_trans.requires_gate IS NOT NULL AND NOT EXISTS (
              SELECT 1 FROM v_current_inspections ci
               WHERE ci.product_id = v_prod.id AND ci.gate = v_trans.requires_gate
                 AND ci.decision IN ('approved','ready_for_shipment')) THEN
        v_res := 'rejected_gate_not_approved';
        v_detail := format('%s approval required before %s', v_trans.requires_gate, v_reader.stage);
      ELSE
        INSERT INTO stage_transitions(product_id, from_stage, to_stage, kind, reader_id, actor_user_id)
        VALUES (v_prod.id, v_prod.current_stage, v_reader.stage, 'forward', v_reader.id, p_actor);
        UPDATE products
           SET current_stage = v_reader.stage,
               last_scan_at  = now(),
               status = CASE WHEN v_reader.stage = 'shipping' THEN 'shipped'::product_status ELSE status END
         WHERE id = v_prod.id;
        v_res := 'accepted'; v_detail := 'OK';
      END IF;
    END IF;

    INSERT INTO scan_logs(rfid_uid, reader_code, product_id, reader_id, result, detail, device_ts)
    VALUES (v_uid, p_reader_code, v_prod.id, v_reader.id, v_res, v_detail, p_device_ts);

    RETURN QUERY SELECT v_res, v_prod.id, v_prod.current_stage, v_reader.stage, v_detail;
  END LOOP;

  IF NOT v_found THEN
    v_res := 'rejected_unknown_tag'; v_detail := 'No product registered for this UID';
    INSERT INTO scan_logs(rfid_uid, reader_code, product_id, reader_id, result, detail, device_ts)
    VALUES (v_uid, p_reader_code, NULL, v_reader.id, v_res, v_detail, p_device_ts);
    RETURN QUERY SELECT v_res, NULL::uuid, NULL::stage_code, v_reader.stage, v_detail;
  END IF;
END $$;

COMMIT;
