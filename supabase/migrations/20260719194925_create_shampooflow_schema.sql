/*
# ShampooFlow AI - Core Schema (re-applied)

Creates the operational data model for an AI-powered Digital Twin and
Supply Chain Control Tower for shampoo manufacturing.

## Tables
1. products - shampoo product lines
2. skus - specific SKU variants of products
3. suppliers - raw material and packaging suppliers
4. factories - manufacturing facilities
5. warehouses - warehouse facilities (before inventory)
6. machines - production machines inside factories
7. iot_sensors - IoT sensors attached to machines
8. inventory - raw material and finished goods inventory
9. shipments - outbound shipments
10. routes - logistics routes between facilities
11. forecasts - AI demand forecasts per SKU
12. maintenance - predictive maintenance work orders
13. carbon_metrics - sustainability / carbon metrics per factory
14. alerts - system alerts and anomalies
15. demand_regions - regional demand breakdown for forecasting

## Security
- RLS enabled on every table.
- All tables shared operational data, authenticated CRUD with USING(true)/WITH CHECK(true).
*/

-- PRODUCTS
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  brand text NOT NULL,
  category text NOT NULL,
  description text,
  unit_price numeric(10,2) NOT NULL DEFAULT 0,
  margin_pct numeric(5,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Active',
  created_at timestamptz DEFAULT now()
);

-- SKUS
CREATE TABLE IF NOT EXISTS skus (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  sku_code text UNIQUE NOT NULL,
  size_ml int NOT NULL,
  variant text NOT NULL,
  packaging text NOT NULL,
  unit_cost numeric(10,2) NOT NULL DEFAULT 0,
  weight_g numeric(8,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Active',
  created_at timestamptz DEFAULT now()
);

-- SUPPLIERS
CREATE TABLE IF NOT EXISTS suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  country text NOT NULL,
  category text NOT NULL,
  material text NOT NULL,
  on_time_rate numeric(5,2) NOT NULL DEFAULT 0,
  quality_score numeric(5,2) NOT NULL DEFAULT 0,
  risk_score numeric(5,2) NOT NULL DEFAULT 0,
  lead_time_days int NOT NULL DEFAULT 0,
  annual_spend numeric(14,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Active',
  created_at timestamptz DEFAULT now()
);

-- FACTORIES
CREATE TABLE IF NOT EXISTS factories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  location text NOT NULL,
  country text NOT NULL,
  region text NOT NULL DEFAULT 'EMEA',
  capacity_units_per_day int NOT NULL DEFAULT 0,
  utilization_pct numeric(5,2) NOT NULL DEFAULT 0,
  oee_pct numeric(5,2) NOT NULL DEFAULT 0,
  headcount int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Operational',
  created_at timestamptz DEFAULT now()
);

-- WAREHOUSES (before inventory)
CREATE TABLE IF NOT EXISTS warehouses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  location text NOT NULL,
  country text NOT NULL,
  region text NOT NULL DEFAULT 'EMEA',
  capacity_pallets int NOT NULL DEFAULT 0,
  occupied_pallets int NOT NULL DEFAULT 0,
  temperature_c numeric(5,2) NOT NULL DEFAULT 22,
  automation_level text NOT NULL DEFAULT 'Semi-Automated',
  status text NOT NULL DEFAULT 'Operational',
  created_at timestamptz DEFAULT now()
);

-- MACHINES
CREATE TABLE IF NOT EXISTS machines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  factory_id uuid REFERENCES factories(id) ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL,
  manufacturer text NOT NULL,
  installed_year int NOT NULL,
  uptime_pct numeric(5,2) NOT NULL DEFAULT 0,
  throughput_per_hr numeric(10,2) NOT NULL DEFAULT 0,
  health_score numeric(5,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Running',
  created_at timestamptz DEFAULT now()
);

-- IOT SENSORS
CREATE TABLE IF NOT EXISTS iot_sensors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_id uuid REFERENCES machines(id) ON DELETE CASCADE,
  sensor_code text UNIQUE NOT NULL,
  metric text NOT NULL,
  unit text NOT NULL,
  current_value numeric(12,3) NOT NULL DEFAULT 0,
  min_threshold numeric(12,3) NOT NULL DEFAULT 0,
  max_threshold numeric(12,3) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Normal',
  last_reading_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- INVENTORY
CREATE TABLE IF NOT EXISTS inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_code text UNIQUE NOT NULL,
  description text NOT NULL,
  type text NOT NULL,
  warehouse_id uuid REFERENCES warehouses(id) ON DELETE SET NULL,
  quantity numeric(14,2) NOT NULL DEFAULT 0,
  unit text NOT NULL,
  reorder_point numeric(14,2) NOT NULL DEFAULT 0,
  safety_stock numeric(14,2) NOT NULL DEFAULT 0,
  unit_cost numeric(10,2) NOT NULL DEFAULT 0,
  shelf_life_days int NOT NULL DEFAULT 365,
  status text NOT NULL DEFAULT 'In Stock',
  updated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- SHIPMENTS
CREATE TABLE IF NOT EXISTS shipments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_code text UNIQUE NOT NULL,
  origin_warehouse_id uuid REFERENCES warehouses(id) ON DELETE SET NULL,
  destination text NOT NULL,
  carrier text NOT NULL,
  mode text NOT NULL,
  units int NOT NULL DEFAULT 0,
  weight_kg numeric(12,2) NOT NULL DEFAULT 0,
  cost numeric(12,2) NOT NULL DEFAULT 0,
  co2_kg numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Pending',
  eta timestamptz,
  created_at timestamptz DEFAULT now()
);

-- ROUTES
CREATE TABLE IF NOT EXISTS routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_code text UNIQUE NOT NULL,
  origin text NOT NULL,
  destination text NOT NULL,
  distance_km numeric(10,2) NOT NULL DEFAULT 0,
  duration_hrs numeric(8,2) NOT NULL DEFAULT 0,
  mode text NOT NULL,
  cost_per_unit numeric(10,2) NOT NULL DEFAULT 0,
  co2_per_unit_kg numeric(10,3) NOT NULL DEFAULT 0,
  reliability_pct numeric(5,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Active',
  created_at timestamptz DEFAULT now()
);

-- FORECASTS (daily granularity for 30-day forecast + 30-day history)
CREATE TABLE IF NOT EXISTS forecasts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku_id uuid REFERENCES skus(id) ON DELETE CASCADE,
  period text NOT NULL,
  forecast_date date NOT NULL,
  predicted_units int NOT NULL DEFAULT 0,
  actual_units int,
  confidence_pct numeric(5,2) NOT NULL DEFAULT 0,
  model_version text NOT NULL DEFAULT 'SFAI-v2.3',
  trend text NOT NULL DEFAULT 'Stable',
  created_at timestamptz DEFAULT now()
);

-- DEMAND REGIONS
CREATE TABLE IF NOT EXISTS demand_regions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  region text NOT NULL,
  country text NOT NULL,
  demand_units int NOT NULL DEFAULT 0,
  growth_pct numeric(5,2) NOT NULL DEFAULT 0,
  share_pct numeric(5,2) NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- MAINTENANCE
CREATE TABLE IF NOT EXISTS maintenance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_id uuid REFERENCES machines(id) ON DELETE CASCADE,
  work_order text UNIQUE NOT NULL,
  type text NOT NULL,
  priority text NOT NULL,
  description text,
  scheduled_date date,
  estimated_hours numeric(6,2) NOT NULL DEFAULT 0,
  cost numeric(12,2) NOT NULL DEFAULT 0,
  failure_probability numeric(5,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Open',
  created_at timestamptz DEFAULT now()
);

-- CARBON METRICS
CREATE TABLE IF NOT EXISTS carbon_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  factory_id uuid REFERENCES factories(id) ON DELETE CASCADE,
  period text NOT NULL,
  scope1_tons numeric(12,2) NOT NULL DEFAULT 0,
  scope2_tons numeric(12,2) NOT NULL DEFAULT 0,
  scope3_tons numeric(12,2) NOT NULL DEFAULT 0,
  energy_mwh numeric(12,2) NOT NULL DEFAULT 0,
  renewable_pct numeric(5,2) NOT NULL DEFAULT 0,
  water_m3 numeric(12,2) NOT NULL DEFAULT 0,
  waste_kg numeric(14,2) NOT NULL DEFAULT 0,
  intensity_kg_per_unit numeric(8,3) NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- ALERTS
CREATE TABLE IF NOT EXISTS alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  severity text NOT NULL,
  category text NOT NULL,
  source text NOT NULL,
  message text NOT NULL,
  recommended_action text,
  status text NOT NULL DEFAULT 'Open',
  created_at timestamptz DEFAULT now()
);

-- RLS enable
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE skus ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE factories ENABLE ROW LEVEL SECURITY;
ALTER TABLE warehouses ENABLE ROW LEVEL SECURITY;
ALTER TABLE machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE iot_sensors ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE forecasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE demand_regions ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance ENABLE ROW LEVEL SECURITY;
ALTER TABLE carbon_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;

-- CRUD policies for shared operational tables
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'products','skus','suppliers','factories','warehouses','machines','iot_sensors',
    'inventory','shipments','routes','forecasts','demand_regions','maintenance',
    'carbon_metrics','alerts'
  ]) LOOP
    EXECUTE format('DROP POLICY IF EXISTS "auth_select_%s" ON %I;', t, t);
    EXECUTE format('CREATE POLICY "auth_select_%s" ON %I FOR SELECT TO authenticated USING (true);', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "auth_insert_%s" ON %I;', t, t);
    EXECUTE format('CREATE POLICY "auth_insert_%s" ON %I FOR INSERT TO authenticated WITH CHECK (true);', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "auth_update_%s" ON %I;', t, t);
    EXECUTE format('CREATE POLICY "auth_update_%s" ON %I FOR UPDATE TO authenticated USING (true) WITH CHECK (true);', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "auth_delete_%s" ON %I;', t, t);
    EXECUTE format('CREATE POLICY "auth_delete_%s" ON %I FOR DELETE TO authenticated USING (true);', t, t);
  END LOOP;
END $$;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_skus_product_id ON skus(product_id);
CREATE INDEX IF NOT EXISTS idx_machines_factory_id ON machines(factory_id);
CREATE INDEX IF NOT EXISTS idx_iot_sensors_machine_id ON iot_sensors(machine_id);
CREATE INDEX IF NOT EXISTS idx_inventory_warehouse_id ON inventory(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_shipments_origin ON shipments(origin_warehouse_id);
CREATE INDEX IF NOT EXISTS idx_forecasts_sku_id ON forecasts(sku_id);
CREATE INDEX IF NOT EXISTS idx_forecasts_date ON forecasts(forecast_date);
CREATE INDEX IF NOT EXISTS idx_maintenance_machine_id ON maintenance(machine_id);
CREATE INDEX IF NOT EXISTS idx_carbon_factory_id ON carbon_metrics(factory_id);
CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts(status);
