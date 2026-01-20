-- Fix the inventory_logs trigger to set product_id to NULL when product is deleted
-- This prevents foreign key constraint violations

-- First, drop any existing triggers that might be causing issues
DROP TRIGGER IF EXISTS log_product_delete ON products;
DROP TRIGGER IF EXISTS log_product_changes ON products;
DROP TRIGGER IF EXISTS products_audit_trigger ON products;
DROP TRIGGER IF EXISTS audit_products ON products;

-- Create a new trigger function that sets product_id to NULL for DELETE actions
CREATE OR REPLACE FUNCTION log_product_changes()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    -- For DELETE, set product_id to NULL since the product no longer exists
    INSERT INTO inventory_logs (
      product_id,
      action,
      user_id,
      previous_values,
      created_at
    ) VALUES (
      NULL, -- Set to NULL to avoid foreign key constraint violation
      'DELETE',
      auth.uid(),
      row_to_json(OLD),
      NOW()
    );
    RETURN OLD;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO inventory_logs (
      product_id,
      action,
      user_id,
      changes,
      previous_values,
      created_at
    ) VALUES (
      NEW.id,
      'UPDATE',
      auth.uid(),
      jsonb_build_object(
        'name', CASE WHEN OLD.name IS DISTINCT FROM NEW.name THEN NEW.name ELSE NULL END,
        'sku', CASE WHEN OLD.sku IS DISTINCT FROM NEW.sku THEN NEW.sku ELSE NULL END,
        'barcode', CASE WHEN OLD.barcode IS DISTINCT FROM NEW.barcode THEN NEW.barcode ELSE NULL END,
        'quantity', CASE WHEN OLD.quantity IS DISTINCT FROM NEW.quantity THEN NEW.quantity ELSE NULL END,
        'price', CASE WHEN OLD.price IS DISTINCT FROM NEW.price THEN NEW.price ELSE NULL END,
        'category_id', CASE WHEN OLD.category_id IS DISTINCT FROM NEW.category_id THEN NEW.category_id ELSE NULL END,
        'description', CASE WHEN OLD.description IS DISTINCT FROM NEW.description THEN NEW.description ELSE NULL END,
        'image_url', CASE WHEN OLD.image_url IS DISTINCT FROM NEW.image_url THEN NEW.image_url ELSE NULL END
      ),
      row_to_json(OLD),
      NOW()
    );
    RETURN NEW;
  ELSIF TG_OP = 'INSERT' THEN
    INSERT INTO inventory_logs (
      product_id,
      action,
      user_id,
      changes,
      created_at
    ) VALUES (
      NEW.id,
      'CREATE',
      auth.uid(),
      row_to_json(NEW),
      NOW()
    );
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the trigger
CREATE TRIGGER log_product_changes
  AFTER INSERT OR UPDATE OR DELETE ON products
  FOR EACH ROW
  EXECUTE FUNCTION log_product_changes();

-- Create a safe delete function that can be called via RPC
-- This function handles deletion properly even if triggers have issues
CREATE OR REPLACE FUNCTION safe_delete_product(product_uuid UUID)
RETURNS BOOLEAN AS $$
DECLARE
  product_data JSONB;
BEGIN
  -- Fetch product data before deletion
  SELECT row_to_json(p.*)::jsonb INTO product_data
  FROM products p
  WHERE p.id = product_uuid;
  
  IF product_data IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Create audit log entry BEFORE deletion (product_id is valid)
  INSERT INTO inventory_logs (
    product_id,
    action,
    user_id,
    previous_values,
    created_at
  ) VALUES (
    product_uuid,
    'DELETE',
    auth.uid(),
    product_data,
    NOW()
  );
  
  -- Now delete the product
  DELETE FROM products WHERE id = product_uuid;
  
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    -- If anything fails, rollback is automatic
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

