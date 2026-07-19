/*
# ShampooFlow AI - Sample Data (re-applied)

Populates all 15 operational tables with realistic shampoo manufacturing data.
Forecasts use daily granularity: 30 days history (with actuals) + 30 days future (predicted only).
Adds demand_regions for regional demand breakdown.
*/

-- PRODUCTS
INSERT INTO products (name, brand, category, description, unit_price, margin_pct, status) VALUES
('Daily Moisture Shampoo','Dove','Hair Care','Daily moisture for normal hair',4.99,42.5,'Active'),
('Damage Repair Shampoo','Dove','Hair Care','Repair damaged hair fibers',5.49,44.0,'Active'),
('Smooth & Silky Shampoo','Sunsilk','Hair Care','Frizz control and smoothness',3.99,38.0,'Active'),
('Black Shine Shampoo','Sunsilk','Hair Care','Natural black shine',3.79,36.5,'Active'),
('Keratin Smooth Shampoo','Tresemme','Premium','Salon-quality keratin smooth',6.99,48.0,'Active'),
('Volume & Body Shampoo','Tresemme','Premium','Full volume and body',6.79,47.0,'Active'),
('Pure Clean Shampoo','Clear','Hair Care','Anti-dandruff clean',4.49,40.0,'Active'),
('Men Sport Shampoo','AXE','Men','Sport fresh scent',5.29,41.0,'Active'),
('Baby Gentle Shampoo','Johnson''s','Baby','Tear-free gentle wash',4.79,39.0,'Active'),
('Hair Fall Rescue Shampoo','Dove','Hair Care','Reduces hair fall',5.29,43.0,'Active')
ON CONFLICT (id) DO NOTHING;

-- SKUS
INSERT INTO skus (product_id, sku_code, size_ml, variant, packaging, unit_cost, weight_g, status)
SELECT id, 'DVE-DM-200', 200, 'Normal', 'Bottle', 2.87, 230, 'Active' FROM products WHERE name='Daily Moisture Shampoo'
UNION ALL SELECT id, 'DVE-DM-400', 400, 'Normal', 'Bottle', 4.21, 430, 'Active' FROM products WHERE name='Daily Moisture Shampoo'
UNION ALL SELECT id, 'DVE-DR-200', 200, 'Repair', 'Bottle', 3.07, 230, 'Active' FROM products WHERE name='Damage Repair Shampoo'
UNION ALL SELECT id, 'SSK-SS-340', 340, 'Smooth', 'Pump', 2.48, 380, 'Active' FROM products WHERE name='Smooth & Silky Shampoo'
UNION ALL SELECT id, 'SSK-BS-340', 340, 'Shine', 'Pump', 2.41, 380, 'Active' FROM products WHERE name='Black Shine Shampoo'
UNION ALL SELECT id, 'TRS-KS-340', 340, 'Keratin', 'Pump', 3.63, 390, 'Active' FROM products WHERE name='Keratin Smooth Shampoo'
UNION ALL SELECT id, 'TRS-VB-340', 340, 'Volume', 'Pump', 3.60, 390, 'Active' FROM products WHERE name='Volume & Body Shampoo'
UNION ALL SELECT id, 'CLR-PC-340', 340, 'Clean', 'Bottle', 2.69, 380, 'Active' FROM products WHERE name='Pure Clean Shampoo'
UNION ALL SELECT id, 'AXE-MS-300', 300, 'Sport', 'Bottle', 3.12, 340, 'Active' FROM products WHERE name='Men Sport Shampoo'
UNION ALL SELECT id, 'JNS-BG-200', 200, 'Gentle', 'Bottle', 2.92, 230, 'Active' FROM products WHERE name='Baby Gentle Shampoo'
UNION ALL SELECT id, 'DVE-HF-200', 200, 'Fall Rescue', 'Bottle', 3.02, 230, 'Active' FROM products WHERE name='Hair Fall Rescue Shampoo'
ON CONFLICT (id) DO NOTHING;

-- SUPPLIERS
INSERT INTO suppliers (name, country, category, material, on_time_rate, quality_score, risk_score, lead_time_days, annual_spend, status) VALUES
('BASF Chemicals','Germany','Chemicals','Surfactants',96.5,94.2,12.0,18,2400000,'Active'),
('Croda International','UK','Chemicals','Conditioning agents',94.8,92.5,15.0,21,1850000,'Active'),
('Inolex','USA','Chemicals','Emollients',91.2,89.0,22.0,28,980000,'Active'),
('Amcor Packaging','USA','Packaging','PET bottles',97.8,95.8,9.0,14,1620000,'Active'),
('Berry Global','USA','Packaging','Closures & pumps',95.4,93.1,14.0,16,1340000,'Active'),
('Mondi Group','Austria','Packaging','Corrugated cartons',93.5,90.8,18.0,19,720000,'Active'),
('Givaudan','Switzerland','Fragrance','Fragrance oils',92.7,96.5,16.0,24,1180000,'Active'),
('Firmenich','Switzerland','Fragrance','Fragrance oils',90.4,95.2,20.0,26,960000,'Active'),
('Dow Chemical','USA','Chemicals','Preservatives',88.9,87.4,28.0,32,540000,'Active'),
('Cargill','USA','Bio-based','Plant extracts',85.6,86.0,32.0,35,420000,'Active'),
('Solvay','Belgium','Chemicals','Surfactants',93.1,91.0,19.0,22,890000,'Active'),
('Sealed Air','USA','Packaging','Shrink film',96.0,92.4,13.0,15,610000,'Active')
ON CONFLICT (id) DO NOTHING;

-- FACTORIES (with region)
INSERT INTO factories (name, location, country, region, capacity_units_per_day, utilization_pct, oee_pct, headcount, status) VALUES
('Liverpool Personal Care Plant','Liverpool','UK','EMEA',120000,87.5,78.4,420,'Operational'),
('Bangalore Hair Care Hub','Bangalore','India','APAC',240000,91.2,82.1,680,'Operational'),
('Suzhou Shampoo Facility','Suzhou','China','APAC',180000,84.3,75.6,540,'Operational'),
('Sao Paulo Toiletries Plant','Sao Paulo','Brazil','AMER',150000,79.8,71.2,390,'Operational'),
('Chicago Lakeside Plant','Chicago','USA','AMER',160000,88.9,80.4,510,'Operational'),
('Johannesburg Care Works','Johannesburg','South Africa','EMEA',90000,72.5,66.8,280,'Operational')
ON CONFLICT (id) DO NOTHING;

-- WAREHOUSES (with region)
INSERT INTO warehouses (code, name, location, country, region, capacity_pallets, occupied_pallets, temperature_c, automation_level, status) VALUES
('WH-LIV-01','Liverpool DC','Liverpool','UK','EMEA',12000,9400,21.5,'Semi-Automated','Operational'),
('WH-BLR-01','Bangalore DC','Bangalore','India','APAC',24000,19800,24.0,'Semi-Automated','Operational'),
('WH-SUZ-01','Suzhou DC','Suzhou','China','APAC',18000,14100,23.0,'Automated','Operational'),
('WH-SAO-01','Sao Paulo DC','Sao Paulo','Brazil','AMER',14000,11200,22.5,'Semi-Automated','Operational'),
('WH-CHI-01','Chicago DC','Chicago','USA','AMER',20000,17200,20.5,'Automated','Operational'),
('WH-JNB-01','Johannesburg DC','Johannesburg','South Africa','EMEA',9000,6800,23.5,'Manual','Operational'),
('WH-RTM-01','Rotterdam Hub','Rotterdam','Netherlands','EMEA',28000,22500,19.0,'Automated','Operational')
ON CONFLICT (id) DO NOTHING;

-- MACHINES
INSERT INTO machines (factory_id, name, type, manufacturer, installed_year, uptime_pct, throughput_per_hr, health_score, status)
SELECT f.id, 'Mixer-A1','High-Shear Mixer','GEA',2019,94.2,5200,82.5,'Running' FROM factories f WHERE f.name='Liverpool Personal Care Plant'
UNION ALL SELECT f.id, 'Mixer-A2','High-Shear Mixer','GEA',2019,92.8,5200,79.0,'Running' FROM factories f WHERE f.name='Liverpool Personal Care Plant'
UNION ALL SELECT f.id, 'Filler-B1','Rotary Filler','Krones',2020,96.5,8400,88.0,'Running' FROM factories f WHERE f.name='Liverpool Personal Care Plant'
UNION ALL SELECT f.id, 'Capper-B2','Capping Machine','Krones',2020,95.1,8200,85.5,'Running' FROM factories f WHERE f.name='Liverpool Personal Care Plant'
UNION ALL SELECT f.id, 'Mixer-C1','High-Shear Mixer','IKA',2021,97.2,6800,91.0,'Running' FROM factories f WHERE f.name='Bangalore Hair Care Hub'
UNION ALL SELECT f.id, 'Filler-C2','Rotary Filler','KHS',2021,93.4,9200,76.5,'Running' FROM factories f WHERE f.name='Bangalore Hair Care Hub'
UNION ALL SELECT f.id, 'Labeler-C3','Labeling Machine','Sacmi',2022,89.5,7800,68.0,'Warning' FROM factories f WHERE f.name='Bangalore Hair Care Hub'
UNION ALL SELECT f.id, 'Mixer-D1','High-Shear Mixer','GEA',2018,88.9,4800,62.5,'Warning' FROM factories f WHERE f.name='Suzhou Shampoo Facility'
UNION ALL SELECT f.id, 'Filler-D2','Rotary Filler','Krones',2019,91.2,7600,74.0,'Running' FROM factories f WHERE f.name='Suzhou Shampoo Facility'
UNION ALL SELECT f.id, 'Palletizer-D3','Palletizer','ABB',2022,97.8,1200,93.0,'Running' FROM factories f WHERE f.name='Suzhou Shampoo Facility'
UNION ALL SELECT f.id, 'Mixer-E1','High-Shear Mixer','IKA',2020,92.5,5400,80.0,'Running' FROM factories f WHERE f.name='Sao Paulo Toiletries Plant'
UNION ALL SELECT f.id, 'Filler-E2','Rotary Filler','KHS',2020,90.8,7200,72.5,'Running' FROM factories f WHERE f.name='Sao Paulo Toiletries Plant'
UNION ALL SELECT f.id, 'Mixer-F1','High-Shear Mixer','GEA',2021,95.6,6000,86.0,'Running' FROM factories f WHERE f.name='Chicago Lakeside Plant'
UNION ALL SELECT f.id, 'Filler-F2','Rotary Filler','Krones',2022,97.1,8800,90.5,'Running' FROM factories f WHERE f.name='Chicago Lakeside Plant'
UNION ALL SELECT f.id, 'Capper-F3','Capping Machine','Krones',2022,96.4,8600,87.0,'Running' FROM factories f WHERE f.name='Chicago Lakeside Plant'
UNION ALL SELECT f.id, 'Mixer-G1','High-Shear Mixer','IKA',2017,84.2,4200,55.0,'Down' FROM factories f WHERE f.name='Johannesburg Care Works'
ON CONFLICT (id) DO NOTHING;

-- IOT SENSORS
INSERT INTO iot_sensors (machine_id, sensor_code, metric, unit, current_value, min_threshold, max_threshold, status, last_reading_at)
SELECT m.id, 'SEN-A1-TMP','Temperature','C',38.2,30,45,'Normal',now() - interval '2 minutes' FROM machines m WHERE m.name='Mixer-A1'
UNION ALL SELECT m.id, 'SEN-A1-VIB','Vibration','mm/s',2.1,0,4.5,'Normal',now() - interval '1 minute' FROM machines m WHERE m.name='Mixer-A1'
UNION ALL SELECT m.id, 'SEN-A1-PRS','Pressure','bar',3.8,2.5,5.0,'Normal',now() - interval '3 minutes' FROM machines m WHERE m.name='Mixer-A1'
UNION ALL SELECT m.id, 'SEN-A2-TMP','Temperature','C',41.7,30,45,'Normal',now() - interval '2 minutes' FROM machines m WHERE m.name='Mixer-A2'
UNION ALL SELECT m.id, 'SEN-A2-VIB','Vibration','mm/s',4.8,0,4.5,'Critical',now() - interval '1 minute' FROM machines m WHERE m.name='Mixer-A2'
UNION ALL SELECT m.id, 'SEN-B1-SPD','Speed','rpm',2450,2200,2600,'Normal',now() - interval '2 minutes' FROM machines m WHERE m.name='Filler-B1'
UNION ALL SELECT m.id, 'SEN-B1-TMP','Temperature','C',36.5,30,48,'Normal',now() - interval '2 minutes' FROM machines m WHERE m.name='Filler-B1'
UNION ALL SELECT m.id, 'SEN-B2-SPD','Speed','rpm',2380,2200,2600,'Normal',now() - interval '3 minutes' FROM machines m WHERE m.name='Capper-B2'
UNION ALL SELECT m.id, 'SEN-C1-TMP','Temperature','C',37.0,30,46,'Normal',now() - interval '1 minute' FROM machines m WHERE m.name='Mixer-C1'
UNION ALL SELECT m.id, 'SEN-C1-VIB','Vibration','mm/s',1.8,0,4.0,'Normal',now() - interval '2 minutes' FROM machines m WHERE m.name='Mixer-C1'
UNION ALL SELECT m.id, 'SEN-C2-SPD','Speed','rpm',2510,2200,2600,'Normal',now() - interval '2 minutes' FROM machines m WHERE m.name='Filler-C2'
UNION ALL SELECT m.id, 'SEN-C2-TMP','Temperature','C',47.8,30,45,'Critical',now() - interval '1 minute' FROM machines m WHERE m.name='Filler-C2'
UNION ALL SELECT m.id, 'SEN-C3-TMP','Temperature','C',44.1,30,45,'Warning',now() - interval '2 minutes' FROM machines m WHERE m.name='Labeler-C3'
UNION ALL SELECT m.id, 'SEN-C3-VIB','Vibration','mm/s',3.9,0,4.0,'Warning',now() - interval '3 minutes' FROM machines m WHERE m.name='Labeler-C3'
UNION ALL SELECT m.id, 'SEN-D1-TMP','Temperature','C',45.8,30,45,'Critical',now() - interval '2 minutes' FROM machines m WHERE m.name='Mixer-D1'
UNION ALL SELECT m.id, 'SEN-D1-VIB','Vibration','mm/s',5.2,0,4.5,'Critical',now() - interval '1 minute' FROM machines m WHERE m.name='Mixer-D1'
UNION ALL SELECT m.id, 'SEN-D2-SPD','Speed','rpm',2240,2200,2600,'Normal',now() - interval '2 minutes' FROM machines m WHERE m.name='Filler-D2'
UNION ALL SELECT m.id, 'SEN-E1-TMP','Temperature','C',39.5,30,46,'Normal',now() - interval '2 minutes' FROM machines m WHERE m.name='Mixer-E1'
UNION ALL SELECT m.id, 'SEN-F1-TMP','Temperature','C',38.0,30,45,'Normal',now() - interval '2 minutes' FROM machines m WHERE m.name='Mixer-F1'
UNION ALL SELECT m.id, 'SEN-F2-SPD','Speed','rpm',2520,2200,2600,'Normal',now() - interval '1 minute' FROM machines m WHERE m.name='Filler-F2'
UNION ALL SELECT m.id, 'SEN-G1-TMP','Temperature','C',0,30,45,'Offline',now() - interval '45 minutes' FROM machines m WHERE m.name='Mixer-G1'
UNION ALL SELECT m.id, 'SEN-G1-VIB','Vibration','mm/s',0,0,4.5,'Offline',now() - interval '45 minutes' FROM machines m WHERE m.name='Mixer-G1'
ON CONFLICT (id) DO NOTHING;

-- INVENTORY
INSERT INTO inventory (item_code, description, type, warehouse_id, quantity, unit, reorder_point, safety_stock, unit_cost, shelf_life_days, status, updated_at)
SELECT 'RM-SUR-001','Sodium Laureth Sulfate','Raw Material',w.id,84000,'kg',40000,25000,1.85,730,'In Stock',now() FROM warehouses w WHERE w.code='WH-RTM-01'
UNION ALL SELECT 'RM-COC-002','Cocamidopropyl Betaine','Raw Material',w.id,62000,'kg',30000,18000,2.10,730,'In Stock',now() FROM warehouses w WHERE w.code='WH-RTM-01'
UNION ALL SELECT 'RM-GYC-003','Glycerin','Raw Material',w.id,28000,'kg',20000,12000,1.45,1095,'In Stock',now() FROM warehouses w WHERE w.code='WH-RTM-01'
UNION ALL SELECT 'RM-FRG-004','Fragrance Oil Lavender','Raw Material',w.id,4200,'kg',3000,1500,12.50,365,'In Stock',now() FROM warehouses w WHERE w.code='WH-RTM-01'
UNION ALL SELECT 'RM-PRV-005','Preservative Blend','Raw Material',w.id,1800,'kg',2500,1200,8.20,730,'Low Stock',now() FROM warehouses w WHERE w.code='WH-RTM-01'
UNION ALL SELECT 'PK-PET-101','PET Bottle 200ml','Packaging',w.id,240000,'pcs',120000,80000,0.08,1825,'In Stock',now() FROM warehouses w WHERE w.code='WH-RTM-01'
UNION ALL SELECT 'PK-PET-102','PET Bottle 340ml','Packaging',w.id,180000,'pcs',100000,60000,0.11,1825,'In Stock',now() FROM warehouses w WHERE w.code='WH-RTM-01'
UNION ALL SELECT 'PK-CAP-103','PP Cap 28mm','Packaging',w.id,95000,'pcs',80000,40000,0.05,1825,'In Stock',now() FROM warehouses w WHERE w.code='WH-RTM-01'
UNION ALL SELECT 'PK-PMP-104','Lotion Pump 33mm','Packaging',w.id,24000,'pcs',30000,15000,0.42,1825,'Low Stock',now() FROM warehouses w WHERE w.code='WH-RTM-01'
UNION ALL SELECT 'PK-CRT-105','Corrugated Carton','Packaging',w.id,42000,'pcs',20000,12000,0.65,1825,'In Stock',now() FROM warehouses w WHERE w.code='WH-RTM-01'
UNION ALL SELECT 'FG-DVE-DM-200','Dove Daily Moisture 200ml','Finished Goods',w.id,56000,'pcs',30000,18000,2.87,730,'In Stock',now() FROM warehouses w WHERE w.code='WH-LIV-01'
UNION ALL SELECT 'FG-DVE-DR-200','Dove Damage Repair 200ml','Finished Goods',w.id,38000,'pcs',25000,15000,3.07,730,'In Stock',now() FROM warehouses w WHERE w.code='WH-LIV-01'
UNION ALL SELECT 'FG-SSK-SS-340','Sunsilk Smooth 340ml','Finished Goods',w.id,72000,'pcs',40000,24000,2.48,730,'In Stock',now() FROM warehouses w WHERE w.code='WH-BLR-01'
UNION ALL SELECT 'FG-TRS-KS-340','Tresemme Keratin 340ml','Finished Goods',w.id,24000,'pcs',30000,18000,3.63,730,'Low Stock',now() FROM warehouses w WHERE w.code='WH-BLR-01'
UNION ALL SELECT 'FG-CLR-PC-340','Clear Pure Clean 340ml','Finished Goods',w.id,51000,'pcs',28000,16000,2.69,730,'In Stock',now() FROM warehouses w WHERE w.code='WH-CHI-01'
UNION ALL SELECT 'FG-AXE-MS-300','AXE Men Sport 300ml','Finished Goods',w.id,18000,'pcs',22000,12000,3.12,730,'Low Stock',now() FROM warehouses w WHERE w.code='WH-CHI-01'
UNION ALL SELECT 'FG-JNS-BG-200','Johnson Baby Gentle 200ml','Finished Goods',w.id,42000,'pcs',24000,14000,2.92,730,'In Stock',now() FROM warehouses w WHERE w.code='WH-SUZ-01'
UNION ALL SELECT 'FG-DVE-HF-200','Dove Hair Fall 200ml','Finished Goods',w.id,9000,'pcs',20000,12000,3.02,730,'Critical',now() FROM warehouses w WHERE w.code='WH-SUZ-01'
ON CONFLICT (id) DO NOTHING;

-- SHIPMENTS
INSERT INTO shipments (shipment_code, origin_warehouse_id, destination, carrier, mode, units, weight_kg, cost, co2_kg, status, eta, created_at)
SELECT 'SHP-2024-1001',w.id,'Tesco DC Northampton','DHL','Road',24000,5520,1850,420,'In Transit',now() + interval '2 days',now() - interval '1 day' FROM warehouses w WHERE w.code='WH-LIV-01'
UNION ALL SELECT 'SHP-2024-1002',w.id,'Walmart Mumbai','BlueDart','Road',48000,11040,3200,680,'Delivered',now() - interval '2 days',now() - interval '5 days' FROM warehouses w WHERE w.code='WH-BLR-01'
UNION ALL SELECT 'SHP-2024-1003',w.id,'Carrefour Shanghai','SF Express','Road',36000,8280,2480,520,'In Transit',now() + interval '1 day',now() - interval '2 days' FROM warehouses w WHERE w.code='WH-SUZ-01'
UNION ALL SELECT 'SHP-2024-1004',w.id,'Walmart Sao Paulo','JSL','Road',30000,6900,2100,440,'Pending',now() + interval '4 days',now() - interval '6 hours' FROM warehouses w WHERE w.code='WH-SAO-01'
UNION ALL SELECT 'SHP-2024-1005',w.id,'Target Minneapolis','XPO','Road',42000,9660,2950,610,'In Transit',now() + interval '3 days',now() - interval '1 day' FROM warehouses w WHERE w.code='WH-CHI-01'
UNION ALL SELECT 'SHP-2024-1006',w.id,'Albert Heijn Tilburg','Maersk','Sea',60000,13800,4200,980,'In Transit',now() + interval '6 days',now() - interval '3 days' FROM warehouses w WHERE w.code='WH-RTM-01'
UNION ALL SELECT 'SHP-2024-1007',w.id,'Pick n Pay Johannesburg','Imperial','Road',18000,4140,1380,290,'Delivered',now() - interval '1 day',now() - interval '4 days' FROM warehouses w WHERE w.code='WH-JNB-01'
UNION ALL SELECT 'SHP-2024-1008',w.id,'Sainsbury DC Coventry','DHL','Road',22000,5060,1700,385,'Pending',now() + interval '5 days',now() - interval '3 hours' FROM warehouses w WHERE w.code='WH-LIV-01'
UNION ALL SELECT 'SHP-2024-1009',w.id,'Big Bazaar Delhi','BlueDart','Road',52000,11960,3480,740,'Delivered',now() - interval '3 days',now() - interval '7 days' FROM warehouses w WHERE w.code='WH-BLR-01'
UNION ALL SELECT 'SHP-2024-1010',w.id,'Costco Chicago','XPO','Road',38000,8740,2680,560,'In Transit',now() + interval '1 day',now() - interval '12 hours' FROM warehouses w WHERE w.code='WH-CHI-01'
ON CONFLICT (id) DO NOTHING;

-- ROUTES
INSERT INTO routes (route_code, origin, destination, distance_km, duration_hrs, mode, cost_per_unit, co2_per_unit_kg, reliability_pct, status) VALUES
('RTE-EU-01','Liverpool','Northampton',245,4.5,'Road',0.077,0.0175,96.5,'Active'),
('RTE-EU-02','Rotterdam','Tilburg',180,3.2,'Road',0.070,0.0160,94.8,'Active'),
('RTE-EU-03','Rotterdam','Hamburg',420,8.0,'Sea',0.070,0.0163,92.0,'Active'),
('RTE-AS-01','Bangalore','Mumbai',980,18.0,'Road',0.067,0.0142,93.2,'Active'),
('RTE-AS-02','Bangalore','Delhi',2150,40.0,'Road',0.067,0.0142,89.5,'Active'),
('RTE-AS-03','Suzhou','Shanghai',120,2.5,'Road',0.069,0.0144,97.1,'Active'),
('RTE-AM-01','Sao Paulo','Rio de Janeiro',430,8.5,'Road',0.070,0.0147,90.4,'Active'),
('RTE-AM-02','Chicago','Minneapolis',640,11.0,'Road',0.071,0.0146,95.6,'Active'),
('RTE-AF-01','Johannesburg','Durban',600,9.5,'Road',0.077,0.0161,88.9,'Active'),
('RTE-INT-01','Rotterdam','New York',6480,336,'Sea',0.070,0.0163,85.0,'Active'),
('RTE-INT-02','Liverpool','New York',5600,168,'Air',0.420,0.6020,98.5,'Active')
ON CONFLICT (id) DO NOTHING;

-- FORECASTS (daily: 30 days history with actuals + 30 days future predicted only)
DO $$
DECLARE
  s record;
  base int;
  d int;
  fd date;
  pred int;
  act int;
  conf numeric(5,2);
  tr text;
  weekend_boost float;
  festival_boost float;
BEGIN
  FOR s IN SELECT id, sku_code, size_ml FROM skus LOOP
    base := 1200 + abs(hashtext(s.sku_code)::int % 800);
    FOR d IN -29..30 LOOP
      fd := (current_date + d);
      -- weekend lift
      weekend_boost := CASE WHEN extract(dow from fd) IN (0,6) THEN 1.18 ELSE 1.0 END;
      -- festival season boost in next 30 days (diwali/holiday ramp)
      festival_boost := CASE WHEN d >= 0 AND d <= 30 THEN 1.0 + (d * 0.012) ELSE 1.0 END;
      pred := (base * weekend_boost * festival_boost + floor(random()*200)::int);
      conf := CASE WHEN d < 0 THEN 92 + floor(random()*6)::int WHEN d <= 7 THEN 88 + floor(random()*8)::int WHEN d <= 14 THEN 82 + floor(random()*10)::int ELSE 74 + floor(random()*12)::int END;
      tr := CASE WHEN d > 0 AND festival_boost > 1.05 THEN 'Up' WHEN d < -15 AND pred < base THEN 'Down' ELSE 'Stable' END;
      act := CASE WHEN d < 0 THEN (pred + floor((random()-0.5)*180)::int) ELSE NULL END;
      INSERT INTO forecasts (sku_id, period, forecast_date, predicted_units, actual_units, confidence_pct, model_version, trend)
      VALUES (s.id, 'Daily', fd, pred, act, conf, 'SFAI-v2.3', tr);
    END LOOP;
  END LOOP;
END $$;

-- DEMAND REGIONS
INSERT INTO demand_regions (region, country, demand_units, growth_pct, share_pct) VALUES
('APAC','India',486000,18.5,34.2),
('APAC','China',324000,12.1,22.8),
('AMER','USA',216000,6.8,15.2),
('EMEA','UK',138000,3.4,9.7),
('AMER','Brazil',102000,9.2,7.2),
('EMEA','Netherlands',78000,4.1,5.5),
('EMEA','South Africa',54000,7.6,3.8),
('EMEA','Germany',42000,2.8,3.0)
ON CONFLICT (id) DO NOTHING;

-- MAINTENANCE
INSERT INTO maintenance (machine_id, work_order, type, priority, description, scheduled_date, estimated_hours, cost, failure_probability, status)
SELECT m.id, 'WO-2024-5001','Predictive','High','Vibration anomaly on Mixer-A2 bearing, replace within 7 days',now()::date + 3,4.5,1850,72.5,'Open' FROM machines m WHERE m.name='Mixer-A2'
UNION ALL SELECT m.id, 'WO-2024-5002','Predictive','Critical','Filler-C2 overheating, inspect cooling system immediately',now()::date + 1,6.0,2400,88.0,'Open' FROM machines m WHERE m.name='Filler-C2'
UNION ALL SELECT m.id, 'WO-2024-5003','Preventive','Medium','Labeler-C3 quarterly lubrication and alignment',now()::date + 10,3.0,950,42.0,'Scheduled' FROM machines m WHERE m.name='Labeler-C3'
UNION ALL SELECT m.id, 'WO-2024-5004','Corrective','Critical','Mixer-D1 emergency repair, motor overheating',now()::date,8.0,4200,94.0,'In Progress' FROM machines m WHERE m.name='Mixer-D1'
UNION ALL SELECT m.id, 'WO-2024-5005','Preventive','Low','Mixer-A1 monthly inspection',now()::date + 14,2.0,450,18.0,'Scheduled' FROM machines m WHERE m.name='Mixer-A1'
UNION ALL SELECT m.id, 'WO-2024-5006','Predictive','High','Mixer-G1 complete overhaul, end of life',now()::date + 7,16.0,8900,96.5,'Open' FROM machines m WHERE m.name='Mixer-G1'
UNION ALL SELECT m.id, 'WO-2024-5007','Preventive','Medium','Filler-B1 sensor calibration',now()::date + 5,1.5,380,22.0,'Scheduled' FROM machines m WHERE m.name='Filler-B1'
UNION ALL SELECT m.id, 'WO-2024-5008','Corrective','Medium','Capper-B2 seal replacement',now()::date - 2,2.5,620,0,'Completed' FROM machines m WHERE m.name='Capper-B2'
ON CONFLICT (id) DO NOTHING;

-- CARBON METRICS (last 6 months per factory)
DO $$
DECLARE f record; m int; pd text;
BEGIN
  FOR f IN SELECT id FROM factories LOOP
    FOR m IN 0..5 LOOP
      pd := to_char(date_trunc('month', now() - (m || ' months')::interval), 'YYYY-MM');
      INSERT INTO carbon_metrics (factory_id, period, scope1_tons, scope2_tons, scope3_tons, energy_mwh, renewable_pct, water_m3, waste_kg, intensity_kg_per_unit)
      VALUES (
        f.id, pd,
        180 + floor(random()*80)::int,
        240 + floor(random()*120)::int,
        420 + floor(random()*200)::int,
        1200 + floor(random()*400)::int,
        38 + floor(random()*30)::int,
        5400 + floor(random()*2200)::int,
        1800 + floor(random()*900)::int,
        0.038 + (random()*0.02)
      );
    END LOOP;
  END LOOP;
END $$;

-- ALERTS
INSERT INTO alerts (severity, category, source, message, recommended_action, status, created_at) VALUES
('Critical','IoT','Mixer-A2','Vibration 4.8 mm/s exceeds threshold 4.5 mm/s','Schedule bearing inspection within 24h','Open',now() - interval '15 minutes'),
('Critical','IoT','Filler-C2','Temperature 47.8C exceeds threshold 45C','Inspect cooling system immediately','Open',now() - interval '8 minutes'),
('Critical','IoT','Mixer-D1','Temperature 45.8C and vibration 5.2 mm/s both critical','Initiate emergency shutdown and repair','Open',now() - interval '25 minutes'),
('Warning','IoT','Labeler-C3','Vibration trending upward toward threshold','Add to next preventive maintenance cycle','Open',now() - interval '1 hour'),
('Warning','Inventory','FG-DVE-HF-200','Finished goods below safety stock (9000 vs 12000)','Expedite production batch at Suzhou','Open',now() - interval '2 hours'),
('Warning','Inventory','RM-PRV-005','Preservative Blend below reorder point','Raise PO with Dow Chemical','Open',now() - interval '3 hours'),
('Warning','Inventory','PK-PMP-104','Lotion Pump stock below reorder point','Raise PO with Berry Global','Open',now() - interval '4 hours'),
('Info','Forecast','SFAI-v2.3','Demand for Tresemme Keratin trending up 18% next 8 weeks','Increase production allocation at Bangalore','Open',now() - interval '5 hours'),
('Warning','Supplier','Dow Chemical','On-time rate dropped to 88.9%, lead time +5 days','Qualify secondary supplier for preservatives','Open',now() - interval '6 hours'),
('Critical','Maintenance','Mixer-G1','Machine down, health score 55','Dispatch field service team','Open',now() - interval '45 minutes'),
('Info','Carbon','Liverpool Plant','Renewable energy share reached 68% this month','On track for 2030 target','Resolved',now() - interval '1 day'),
('Info','Logistics','SHP-2024-1002','Shipment delivered to Walmart Mumbai','No action required','Resolved',now() - interval '2 days')
ON CONFLICT (id) DO NOTHING;
