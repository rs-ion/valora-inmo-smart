-- Datos semilla iniciales para Valora Inmo Smart (Chile)
-- Ejecuta despues de schema.sql para poblar comparables y propiedades demo aprobadas en el Pool.

insert into public.comparables (comuna, sector, tipo_propiedad, m2, estado, valor_uf, fuente) values
  ('Providencia', 'Metro Pedro de Valdivia', 'Departamento', 68, 'Muy Bueno', 5950, 'CBR Santiago'),
  ('Providencia', 'Barrio Italia', 'Departamento', 58, 'Nuevo / Remodelado', 5400, 'Portales Referenciales'),
  ('Providencia', 'Los Leones', 'Departamento', 82, 'Bueno', 6850, 'CBR Santiago'),
  ('Las Condes', 'El Golf', 'Departamento', 110, 'Muy Bueno', 11800, 'CBR Santiago'),
  ('Las Condes', 'Manquehue / Apoquindo', 'Departamento', 76, 'Muy Bueno', 7250, 'Portales Referenciales'),
  ('Las Condes', 'Los Dominicos', 'Casa', 165, 'Bueno', 14200, 'CBR Santiago'),
  ('Ñuñoa', 'Plaza Ñuñoa', 'Departamento', 64, 'Muy Bueno', 5150, 'CBR Santiago'),
  ('Ñuñoa', 'Metro Irarrázaval', 'Departamento', 52, 'Nuevo / Remodelado', 4350, 'Portales Referenciales'),
  ('Ñuñoa', 'Parque Juan XXIII', 'Casa', 135, 'Bueno', 9400, 'CBR Santiago'),
  ('Vitacura', 'Jardín del Este', 'Departamento', 128, 'Nuevo / Remodelado', 14500, 'CBR Santiago'),
  ('Vitacura', 'Santa María de Manquehue', 'Casa', 240, 'Muy Bueno', 24800, 'CBR Santiago'),
  ('Santiago Centro', 'Barrio Lastarria', 'Departamento', 48, 'Muy Bueno', 3150, 'Portales Referenciales'),
  ('Santiago Centro', 'Parque Almagro', 'Departamento', 42, 'Bueno', 2480, 'Portales Referenciales'),
  ('La Reina', 'Plaza Ossandón', 'Casa', 150, 'Muy Bueno', 10900, 'CBR Santiago'),
  ('San Miguel', 'El Llano', 'Departamento', 56, 'Muy Bueno', 3480, 'Portales Referenciales'),
  ('Lo Barnechea', 'La Dehesa Central', 'Departamento', 132, 'Nuevo / Remodelado', 13900, 'CBR Santiago'),
  ('Viña del Mar', 'Reñaca', 'Departamento', 74, 'Muy Bueno', 5650, 'CBR Valparaíso'),
  ('Concepción', 'Pedro de Valdivia', 'Casa', 140, 'Bueno', 6900, 'CBR Biobío');

insert into public.leads_propietarios (
  nombre, email, telefono, comuna, sector, tipo_propiedad, m2, dormitorios, banos, estacionamientos, estado,
  valor_estimado_uf, valor_min_uf, valor_max_uf, valor_uf_dia, publicado_pool, aprobado_admin, reporte_ia
) values
  (
    'Propietario Verificado #101', 'demo-prop1@valorainmosmart.cl', '+56981000001',
    'Ñuñoa', 'Plaza Ñuñoa', 'Departamento', 66, 2, 2, 1, 'Muy Bueno',
    5280, 4960, 5600, 38450, true, true,
    'Propiedad con alta liquidez en sector Plaza Ñuñoa. Rango competitivo en UF/m2 frente a comparables recientes.'
  ),
  (
    'Propietario Verificado #102', 'demo-prop2@valorainmosmart.cl', '+56981000002',
    'Providencia', 'Barrio Italia', 'Departamento', 58, 2, 1, 1, 'Nuevo / Remodelado',
    5350, 5030, 5670, 38450, true, true,
    'Excelente conectividad y alta demanda de compradores jóvenes con crédito aprobado.'
  ),
  (
    'Propietario Verificado #103', 'demo-prop3@valorainmosmart.cl', '+56981000003',
    'Las Condes', 'Manquehue / Apoquindo', 'Departamento', 78, 2, 2, 1, 'Muy Bueno',
    7420, 6970, 7870, 38450, true, true,
    'Activo consolidado en Las Condes con fuerte absorción para compradores con pie >= 20%.'
  ),
  (
    'Propietario Verificado #104', 'demo-prop4@valorainmosmart.cl', '+56981000004',
    'Santiago Centro', 'Barrio Lastarria', 'Departamento', 46, 1, 1, 0, 'Muy Bueno',
    2990, 2810, 3170, 38450, true, true,
    'Ticket ideal para primera vivienda o inversionista bajo exención transitoria Ley 21.850 / FOGAES.'
  ),
  (
    'Propietario Verificado #105', 'demo-prop5@valorainmosmart.cl', '+56981000005',
    'San Miguel', 'El Llano', 'Departamento', 56, 2, 2, 1, 'Bueno',
    3420, 3210, 3630, 38450, true, true,
    'Excelente relación precio/m2 en eje Gran Avenida - El Llano.'
  );

insert into public.leads_compradores (
  nombre, email, telefono, comuna, sector_preferencia, m2_min, renta_liquida_clp, pie_uf, banco, tasa, plazo_anos,
  capacidad_compra_uf, presupuesto_uf, con_preaprobacion, resumen_ia
) values
  (
    'Comprador Calificado #201', 'demo-comp1@valorainmosmart.cl', '+56992000001',
    'Ñuñoa', 'Plaza Ñuñoa', 55, 3200000, 1100, 'Banco de Chile', 4.0, 25,
    5450, 5450, true,
    'Comprador preaprobado con dividendo holgado bajo tope del 25% de renta.'
  ),
  (
    'Comprador Calificado #202', 'demo-comp2@valorainmosmart.cl', '+56992000002',
    'Providencia', 'Barrio Italia', 50, 3500000, 1200, 'Banco Santander', 3.5, 25,
    6050, 6050, true,
    'Perfil elegible a tasa competitiva con pie superior al 20%.'
  );
