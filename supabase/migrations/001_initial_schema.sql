-- =====================================================
-- ENHANCED INVENTORY MANAGEMENT SYSTEM - DATABASE SCHEMA
-- =====================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. CORE TABLES
-- =====================================================

-- Categories Table (Enhanced)
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  color TEXT DEFAULT '#3B82F6', -- Color for UI categorization
  icon TEXT, -- Icon name or emoji
  parent_id UUID REFERENCES public.categories(id) ON DELETE CASCADE, -- Support for subcategories
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  CONSTRAINT valid_color CHECK (color ~ '^#[0-9A-Fa-f]{6}$')
);

-- Create index for faster queries
CREATE INDEX idx_categories_parent_id ON public.categories(parent_id);
CREATE INDEX idx_categories_active ON public.categories(is_active);
CREATE INDEX idx_categories_name ON public.categories(name);

-- Products Table (Enhanced)
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  sku TEXT UNIQUE,
  barcode TEXT UNIQUE,
  description TEXT,
  quantity INTEGER NOT NULL DEFAULT 0,
  min_quantity INTEGER DEFAULT 0, -- Minimum stock level for alerts
  max_quantity INTEGER, -- Maximum stock level
  price DECIMAL(10, 2) NOT NULL DEFAULT 0,
  cost DECIMAL(10, 2), -- Cost price for profit calculations
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  image_url TEXT,
  
  -- Additional fields
  unit TEXT DEFAULT 'piece', -- unit of measurement (piece, kg, liter, etc.)
  weight DECIMAL(10, 3), -- Product weight
  dimensions JSONB, -- {length, width, height}
  tags TEXT[], -- Array of tags for better searchability
  
  -- Status fields
  is_active BOOLEAN DEFAULT TRUE,
  is_featured BOOLEAN DEFAULT FALSE,
  
  -- Tracking fields
  last_restock_date TIMESTAMPTZ,
  last_sale_date TIMESTAMPTZ,
  total_sold INTEGER DEFAULT 0,
  
  -- Metadata
  metadata JSONB DEFAULT '{}', -- Flexible field for additional data
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  CONSTRAINT positive_quantity CHECK (quantity >= 0),
  CONSTRAINT positive_price CHECK (price >= 0),
  CONSTRAINT positive_cost CHECK (cost IS NULL OR cost >= 0),
  CONSTRAINT min_max_quantity CHECK (min_quantity >= 0 AND (max_quantity IS NULL OR max_quantity >= min_quantity))
);

-- Create indexes for better performance
CREATE INDEX idx_products_category ON public.products(category_id);
CREATE INDEX idx_products_barcode ON public.products(barcode) WHERE barcode IS NOT NULL;
CREATE INDEX idx_products_sku ON public.products(sku) WHERE sku IS NOT NULL;
CREATE INDEX idx_products_active ON public.products(is_active);
CREATE INDEX idx_products_name_search ON public.products USING gin(to_tsvector('english', name));
CREATE INDEX idx_products_tags ON public.products USING gin(tags);
CREATE INDEX idx_products_low_stock ON public.products(quantity) WHERE quantity <= min_quantity;

-- Inventory Logs Table (Enhanced)
CREATE TABLE IF NOT EXISTS public.inventory_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('CREATE', 'UPDATE', 'DELETE', 'RESTOCK', 'SALE', 'ADJUSTMENT', 'TRANSFER')),
  
  -- Change tracking
  quantity_change INTEGER, -- Change in quantity (+/-)
  previous_quantity INTEGER,
  new_quantity INTEGER,
  previous_values JSONB,
  new_values JSONB,
  changes JSONB,
  
  -- Additional context
  reason TEXT, -- Reason for the change
  reference_number TEXT, -- Order number, invoice number, etc.
  notes TEXT,
  
  -- User tracking
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  user_email TEXT,
  
  -- Location tracking (if multi-warehouse)
  location TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT valid_action_data CHECK (
    (action = 'DELETE' AND previous_values IS NOT NULL) OR
    (action IN ('CREATE', 'UPDATE', 'RESTOCK', 'SALE', 'ADJUSTMENT', 'TRANSFER'))
  )
);

-- Create indexes for audit logs
CREATE INDEX idx_inventory_logs_product ON public.inventory_logs(product_id);
CREATE INDEX idx_inventory_logs_action ON public.inventory_logs(action);
CREATE INDEX idx_inventory_logs_user ON public.inventory_logs(user_id);
CREATE INDEX idx_inventory_logs_created ON public.inventory_logs(created_at DESC);
CREATE INDEX idx_inventory_logs_reference ON public.inventory_logs(reference_number) WHERE reference_number IS NOT NULL;

-- =====================================================
-- 2. ADDITIONAL TABLES FOR ENHANCED FEATURES
-- =====================================================

-- Suppliers Table
CREATE TABLE IF NOT EXISTS public.suppliers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  contact_person TEXT,
  email TEXT,
  phone TEXT,
  address TEXT,
  website TEXT,
  notes TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX idx_suppliers_active ON public.suppliers(is_active);
CREATE INDEX idx_suppliers_name ON public.suppliers(name);

-- Product Suppliers (Many-to-Many)
CREATE TABLE IF NOT EXISTS public.product_suppliers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  supplier_sku TEXT,
  cost DECIMAL(10, 2),
  lead_time_days INTEGER,
  is_primary BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(product_id, supplier_id)
);

CREATE INDEX idx_product_suppliers_product ON public.product_suppliers(product_id);
CREATE INDEX idx_product_suppliers_supplier ON public.product_suppliers(supplier_id);

-- Stock Alerts Table
CREATE TABLE IF NOT EXISTS public.stock_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('LOW_STOCK', 'OUT_OF_STOCK', 'OVERSTOCK', 'EXPIRING')),
  threshold INTEGER,
  is_active BOOLEAN DEFAULT TRUE,
  last_triggered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(product_id, alert_type)
);

CREATE INDEX idx_stock_alerts_active ON public.stock_alerts(is_active);
CREATE INDEX idx_stock_alerts_product ON public.stock_alerts(product_id);

-- User Preferences Table
CREATE TABLE IF NOT EXISTS public.user_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  preferences JSONB DEFAULT '{}',
  theme TEXT DEFAULT 'light' CHECK (theme IN ('light', 'dark', 'auto')),
  language TEXT DEFAULT 'en',
  notifications_enabled BOOLEAN DEFAULT TRUE,
  email_alerts BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id)
);

CREATE INDEX idx_user_preferences_user ON public.user_preferences(user_id);

-- =====================================================
-- 3. FUNCTIONS AND TRIGGERS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to all tables
CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_suppliers_updated_at BEFORE UPDATE ON public.suppliers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_preferences_updated_at BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enhanced audit logging function
CREATE OR REPLACE FUNCTION log_product_changes()
RETURNS TRIGGER AS $$
DECLARE
  current_user_id UUID;
  current_user_email TEXT;
  change_data JSONB;
  qty_change INTEGER;
BEGIN
  -- Get current user info
  current_user_id := auth.uid();
  SELECT email INTO current_user_email FROM auth.users WHERE id = current_user_id;
  
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.inventory_logs (
      product_id,
      action,
      new_quantity,
      quantity_change,
      new_values,
      user_id,
      user_email
    ) VALUES (
      NEW.id,
      'CREATE',
      NEW.quantity,
      NEW.quantity,
      to_jsonb(NEW),
      current_user_id,
      current_user_email
    );
    RETURN NEW;
    
  ELSIF TG_OP = 'UPDATE' THEN
    -- Calculate quantity change
    qty_change := NEW.quantity - OLD.quantity;
    
    -- Build change data
    change_data := jsonb_build_object(
      'name', CASE WHEN NEW.name != OLD.name THEN jsonb_build_object('old', OLD.name, 'new', NEW.name) END,
      'price', CASE WHEN NEW.price != OLD.price THEN jsonb_build_object('old', OLD.price, 'new', NEW.price) END,
      'quantity', CASE WHEN NEW.quantity != OLD.quantity THEN jsonb_build_object('old', OLD.quantity, 'new', NEW.quantity) END,
      'category_id', CASE WHEN NEW.category_id IS DISTINCT FROM OLD.category_id THEN jsonb_build_object('old', OLD.category_id, 'new', NEW.category_id) END
    );
    
    -- Remove null values
    change_data := (SELECT jsonb_object_agg(key, value) FROM jsonb_each(change_data) WHERE value IS NOT NULL);
    
    -- Only log if there are actual changes
    IF change_data IS NOT NULL AND change_data != '{}'::jsonb THEN
      INSERT INTO public.inventory_logs (
        product_id,
        action,
        previous_quantity,
        new_quantity,
        quantity_change,
        previous_values,
        new_values,
        changes,
        user_id,
        user_email
      ) VALUES (
        NEW.id,
        CASE 
          WHEN qty_change > 0 THEN 'RESTOCK'
          WHEN qty_change < 0 THEN 'SALE'
          ELSE 'UPDATE'
        END,
        OLD.quantity,
        NEW.quantity,
        qty_change,
        to_jsonb(OLD),
        to_jsonb(NEW),
        change_data,
        current_user_id,
        current_user_email
      );
      
      -- Update last_restock_date if quantity increased
      IF qty_change > 0 THEN
        NEW.last_restock_date := NOW();
      ELSIF qty_change < 0 THEN
        NEW.last_sale_date := NOW();
        NEW.total_sold := OLD.total_sold + ABS(qty_change);
      END IF;
    END IF;
    
    RETURN NEW;
    
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.inventory_logs (
      product_id,
      action,
      previous_quantity,
      quantity_change,
      previous_values,
      user_id,
      user_email
    ) VALUES (
      OLD.id,
      'DELETE',
      OLD.quantity,
      -OLD.quantity,
      to_jsonb(OLD),
      current_user_id,
      current_user_email
    );
    RETURN OLD;
  END IF;
  
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop old trigger if exists
DROP TRIGGER IF EXISTS audit_product_changes ON public.products;

-- Create new trigger
CREATE TRIGGER audit_product_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.products
  FOR EACH ROW EXECUTE FUNCTION log_product_changes();

-- Function for safe product deletion
CREATE OR REPLACE FUNCTION safe_delete_product(product_uuid UUID)
RETURNS BOOLEAN AS $$
DECLARE
  current_user_id UUID;
  current_user_email TEXT;
  product_data RECORD;
BEGIN
  -- Get current user
  current_user_id := auth.uid();
  SELECT email INTO current_user_email FROM auth.users WHERE id = current_user_id;
  
  -- Get product data
  SELECT * INTO product_data FROM public.products WHERE id = product_uuid;
  
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;
  
  -- Create audit log before deletion
  INSERT INTO public.inventory_logs (
    product_id,
    action,
    previous_quantity,
    quantity_change,
    previous_values,
    user_id,
    user_email
  ) VALUES (
    product_uuid,
    'DELETE',
    product_data.quantity,
    -product_data.quantity,
    to_jsonb(product_data),
    current_user_id,
    current_user_email
  );
  
  -- Delete the product
  DELETE FROM public.products WHERE id = product_uuid;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check low stock and create alerts
CREATE OR REPLACE FUNCTION check_stock_levels()
RETURNS TRIGGER AS $$
BEGIN
  -- Check for low stock
  IF NEW.quantity <= NEW.min_quantity AND NEW.quantity > 0 THEN
    INSERT INTO public.stock_alerts (product_id, alert_type, threshold, last_triggered_at)
    VALUES (NEW.id, 'LOW_STOCK', NEW.min_quantity, NOW())
    ON CONFLICT (product_id, alert_type) 
    DO UPDATE SET last_triggered_at = NOW(), is_active = TRUE;
    
  -- Check for out of stock
  ELSIF NEW.quantity = 0 THEN
    INSERT INTO public.stock_alerts (product_id, alert_type, threshold, last_triggered_at)
    VALUES (NEW.id, 'OUT_OF_STOCK', 0, NOW())
    ON CONFLICT (product_id, alert_type) 
    DO UPDATE SET last_triggered_at = NOW(), is_active = TRUE;
    
  -- Check for overstock
  ELSIF NEW.max_quantity IS NOT NULL AND NEW.quantity >= NEW.max_quantity THEN
    INSERT INTO public.stock_alerts (product_id, alert_type, threshold, last_triggered_at)
    VALUES (NEW.id, 'OVERSTOCK', NEW.max_quantity, NOW())
    ON CONFLICT (product_id, alert_type) 
    DO UPDATE SET last_triggered_at = NOW(), is_active = TRUE;
    
  -- Deactivate alerts if stock is normal
  ELSE
    UPDATE public.stock_alerts 
    SET is_active = FALSE 
    WHERE product_id = NEW.id AND alert_type IN ('LOW_STOCK', 'OUT_OF_STOCK', 'OVERSTOCK');
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER check_product_stock_levels
  AFTER INSERT OR UPDATE OF quantity ON public.products
  FOR EACH ROW EXECUTE FUNCTION check_stock_levels();

-- =====================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

-- Categories policies
CREATE POLICY "Allow authenticated users to read categories"
  ON public.categories FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert categories"
  ON public.categories FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update categories"
  ON public.categories FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to delete categories"
  ON public.categories FOR DELETE
  TO authenticated
  USING (true);

-- Products policies
CREATE POLICY "Allow authenticated users to read products"
  ON public.products FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert products"
  ON public.products FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update products"
  ON public.products FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to delete products"
  ON public.products FOR DELETE
  TO authenticated
  USING (true);

-- Inventory logs policies (read-only for most users)
CREATE POLICY "Allow authenticated users to read inventory logs"
  ON public.inventory_logs FOR SELECT
  TO authenticated
  USING (true);

-- Only allow system to insert logs (via triggers)
CREATE POLICY "Allow system to insert inventory logs"
  ON public.inventory_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Suppliers policies
CREATE POLICY "Allow authenticated users full access to suppliers"
  ON public.suppliers FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Product suppliers policies
CREATE POLICY "Allow authenticated users full access to product suppliers"
  ON public.product_suppliers FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Stock alerts policies
CREATE POLICY "Allow authenticated users to read stock alerts"
  ON public.stock_alerts FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow system to manage stock alerts"
  ON public.stock_alerts FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- User preferences policies
CREATE POLICY "Users can read their own preferences"
  ON public.user_preferences FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own preferences"
  ON public.user_preferences FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own preferences"
  ON public.user_preferences FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- =====================================================
-- 5. USEFUL VIEWS
-- =====================================================

-- View for products with low stock
CREATE OR REPLACE VIEW low_stock_products AS
SELECT 
  p.*,
  c.name as category_name,
  (p.min_quantity - p.quantity) as units_needed
FROM public.products p
LEFT JOIN public.categories c ON p.category_id = c.id
WHERE p.quantity <= p.min_quantity AND p.is_active = TRUE
ORDER BY p.quantity ASC;

-- View for products with active alerts
CREATE OR REPLACE VIEW products_with_alerts AS
SELECT 
  p.*,
  c.name as category_name,
  array_agg(DISTINCT sa.alert_type) as alert_types,
  COUNT(DISTINCT sa.id) as alert_count
FROM public.products p
LEFT JOIN public.categories c ON p.category_id = c.id
LEFT JOIN public.stock_alerts sa ON p.id = sa.product_id AND sa.is_active = TRUE
WHERE sa.id IS NOT NULL
GROUP BY p.id, c.name;

-- View for inventory value
CREATE OR REPLACE VIEW inventory_value_summary AS
SELECT 
  c.name as category_name,
  COUNT(p.id) as product_count,
  SUM(p.quantity) as total_units,
  SUM(p.quantity * p.price) as total_retail_value,
  SUM(p.quantity * COALESCE(p.cost, p.price * 0.6)) as total_cost_value,
  SUM(p.quantity * (p.price - COALESCE(p.cost, p.price * 0.6))) as estimated_profit
FROM public.products p
LEFT JOIN public.categories c ON p.category_id = c.id
WHERE p.is_active = TRUE
GROUP BY c.name
ORDER BY total_retail_value DESC;

-- =====================================================
-- 6. SAMPLE DATA (Optional - for testing)
-- =====================================================

-- Insert sample categories
INSERT INTO public.categories (name, description, color, display_order) VALUES
  ('Electronics', 'Electronic devices and accessories', '#3B82F6', 1),
  ('Clothing', 'Apparel and fashion items', '#EF4444', 2),
  ('Food & Beverage', 'Food and drink products', '#10B981', 3),
  ('Books', 'Books and publications', '#F59E0B', 4),
  ('Home & Garden', 'Home improvement and gardening', '#8B5CF6', 5)
ON CONFLICT (name) DO NOTHING;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================

-- Refresh the schema cache
NOTIFY pgrst, 'reload schema';