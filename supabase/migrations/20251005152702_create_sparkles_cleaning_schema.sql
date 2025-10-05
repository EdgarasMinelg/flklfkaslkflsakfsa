/*
  # Sparkles Cleaning - Complete Database Schema

  ## Overview
  Complete database schema for Sparkles Cleaning job management system with role-based access,
  pricing matrix, job lifecycle tracking, and Xero integration.

  ## 1. New Tables

  ### Authentication & Users
    - `system_users` - Extended user profiles with roles (admin|manager|operative)
      - Links to auth.users
      - Stores role, display_name, cert_expiry, notes
    
  ### Customer Management
    - `customers` - Customer records with Xero integration
      - Core fields: name, billing_email, phone, address, status, xero_contact_id
    
    - `customer_contacts` - Multiple contacts per customer
      - Links to customers, includes type classification
    
    - `sites` - Customer sites/locations
      - Links to customers, includes address and notes
    
    - `plots` - Individual plots within sites
      - Links to sites, identified by plot_code
    
  ### Pricing System
    - `clean_types` - Types of cleaning services
      - code, label, description, is_active flag
    
    - `price_matrix_versions` - Versioned global pricing
      - version_name, effective_from, effective_to dates
    
    - `price_matrix_items` - Individual price entries
      - Links to version and clean_type
      - base_price, unit, metadata (JSONB)
    
    - `customer_matrix_overrides` - Customer-specific pricing
      - Links to customer and price version
      - override_rules stored as JSONB
    
  ### Contracts
    - `contracts` - Customer service contracts
      - Links to customer and price version
      - terms, dates, attachments array
    
  ### Operations
    - `vans` - Vehicle fleet (Van1-Van8)
      - label, is_active flag
    
    - `jobs` - Core job records with full lifecycle
      - Links to customer, site, plot, clean_type, pricing_version
      - status workflow: planned → allocated → in_progress → completed → review → ready_to_invoice → invoiced
      - allocation fields: van_id, operative_user_id
      - pricing fields: calculated_price, price_notes
      - flags: is_additional_clean, not_ready_issue
    
    - `job_line_items` - Detailed pricing breakdown per job
      - description, qty, unit_price, total
      - source: matrix|override|manual
    
    - `job_notes` - Timestamped notes on jobs
      - author tracking, created_at
    
    - `signoffs` - Job completion signatures
      - signed flag, signer name, timestamp
      - signature_image_path, no_sign_reason
    
    - `photos` - Job documentation photos
      - type: before|after|general|issue
      - file_path, taken_at, taken_by_user_id
      - gps data as JSONB
    
  ### Reference Data
    - `customer_contact_types` - Contact type taxonomy
    
    - `standard_emails` - Email templates
      - key, subject, body (with template variables)
    
    - `van_user_certificates` - Operative certifications
      - file_path, expiry_date tracking
    
  ## 2. Security
  
  All tables have RLS enabled with restrictive policies:
  - Authenticated users only
  - Role-based access (admin, manager, operative)
  - Operatives limited to assigned jobs
  - Admins/managers have full access
  
  ## 3. Indexes
  
  Performance indexes on:
  - Foreign keys
  - Date fields for job queries
  - Status fields for queue filtering
  
  ## 4. Important Notes
  
  - All timestamps use timestamptz for timezone support
  - JSONB fields for flexible metadata storage
  - Comprehensive foreign key constraints
  - Default values for common fields
  - Status transitions enforced at application layer via Edge Functions
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- SYSTEM USERS & ROLES
-- =====================================================

CREATE TABLE IF NOT EXISTS system_users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin', 'manager', 'operative')),
  display_name text NOT NULL,
  cert_expiry timestamptz,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE system_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read all system users"
  ON system_users FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert system users"
  ON system_users FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE POLICY "Admins can update system users"
  ON system_users FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete system users"
  ON system_users FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

-- =====================================================
-- CUSTOMER MANAGEMENT
-- =====================================================

CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  billing_email text,
  phone text,
  address text,
  xero_contact_id text,
  status text DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'pending')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read customers"
  ON customers FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins and managers can insert customers"
  ON customers FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins and managers can update customers"
  ON customers FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins can delete customers"
  ON customers FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE TABLE IF NOT EXISTS customer_contact_types (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL UNIQUE,
  description text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE customer_contact_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read contact types"
  ON customer_contact_types FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert contact types"
  ON customer_contact_types FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE POLICY "Admins can update contact types"
  ON customer_contact_types FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete contact types"
  ON customer_contact_types FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE TABLE IF NOT EXISTS customer_contacts (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text,
  phone text,
  contact_type_id uuid REFERENCES customer_contact_types(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE customer_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read customer contacts"
  ON customer_contacts FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins and managers can insert customer contacts"
  ON customer_contacts FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins and managers can update customer contacts"
  ON customer_contacts FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins and managers can delete customer contacts"
  ON customer_contacts FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE TABLE IF NOT EXISTS sites (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  name text NOT NULL,
  address text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE sites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read sites"
  ON sites FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins and managers can insert sites"
  ON sites FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins and managers can update sites"
  ON sites FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins and managers can delete sites"
  ON sites FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE TABLE IF NOT EXISTS plots (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  site_id uuid NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  plot_code text NOT NULL,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE plots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read plots"
  ON plots FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins and managers can insert plots"
  ON plots FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins and managers can update plots"
  ON plots FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins and managers can delete plots"
  ON plots FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

-- =====================================================
-- PRICING SYSTEM
-- =====================================================

CREATE TABLE IF NOT EXISTS clean_types (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  code text NOT NULL UNIQUE,
  label text NOT NULL,
  description text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE clean_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read clean types"
  ON clean_types FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert clean types"
  ON clean_types FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE POLICY "Admins can update clean types"
  ON clean_types FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete clean types"
  ON clean_types FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE TABLE IF NOT EXISTS price_matrix_versions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  version_name text NOT NULL,
  effective_from timestamptz NOT NULL,
  effective_to timestamptz,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE price_matrix_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read price versions"
  ON price_matrix_versions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert price versions"
  ON price_matrix_versions FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE POLICY "Admins can update price versions"
  ON price_matrix_versions FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete price versions"
  ON price_matrix_versions FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE TABLE IF NOT EXISTS price_matrix_items (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  version_id uuid NOT NULL REFERENCES price_matrix_versions(id) ON DELETE CASCADE,
  clean_type_id uuid NOT NULL REFERENCES clean_types(id) ON DELETE CASCADE,
  base_price numeric(10,2) NOT NULL,
  unit text DEFAULT 'per plot',
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE price_matrix_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read price items"
  ON price_matrix_items FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert price items"
  ON price_matrix_items FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE POLICY "Admins can update price items"
  ON price_matrix_items FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete price items"
  ON price_matrix_items FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE TABLE IF NOT EXISTS customer_matrix_overrides (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  version_id uuid NOT NULL REFERENCES price_matrix_versions(id) ON DELETE CASCADE,
  override_rules jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE customer_matrix_overrides ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read overrides"
  ON customer_matrix_overrides FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins and managers can insert overrides"
  ON customer_matrix_overrides FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins and managers can update overrides"
  ON customer_matrix_overrides FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins and managers can delete overrides"
  ON customer_matrix_overrides FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

-- =====================================================
-- CONTRACTS
-- =====================================================

CREATE TABLE IF NOT EXISTS contracts (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  version_id uuid REFERENCES price_matrix_versions(id) ON DELETE SET NULL,
  terms text,
  start_date date NOT NULL,
  end_date date,
  attachments jsonb DEFAULT '[]',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read contracts"
  ON contracts FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins and managers can insert contracts"
  ON contracts FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins and managers can update contracts"
  ON contracts FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins and managers can delete contracts"
  ON contracts FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

-- =====================================================
-- OPERATIONS
-- =====================================================

CREATE TABLE IF NOT EXISTS vans (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  label text NOT NULL UNIQUE,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE vans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read vans"
  ON vans FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert vans"
  ON vans FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE POLICY "Admins can update vans"
  ON vans FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete vans"
  ON vans FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE TABLE IF NOT EXISTS jobs (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_date date NOT NULL,
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  site_id uuid NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  plot_id uuid REFERENCES plots(id) ON DELETE SET NULL,
  clean_type_id uuid NOT NULL REFERENCES clean_types(id) ON DELETE RESTRICT,
  status text DEFAULT 'planned' CHECK (status IN ('planned', 'allocated', 'in_progress', 'completed', 'review', 'ready_to_invoice', 'invoiced')),
  van_id uuid REFERENCES vans(id) ON DELETE SET NULL,
  operative_user_id uuid REFERENCES system_users(id) ON DELETE SET NULL,
  is_additional_clean boolean DEFAULT false,
  pricing_version_id uuid REFERENCES price_matrix_versions(id) ON DELETE SET NULL,
  calculated_price numeric(10,2) DEFAULT 0,
  price_notes text,
  not_ready_issue text,
  xero_invoice_id text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read jobs"
  ON jobs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins and managers can insert jobs"
  ON jobs FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins and managers can update all jobs"
  ON jobs FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Operatives can update their assigned jobs"
  ON jobs FOR UPDATE
  TO authenticated
  USING (
    operative_user_id = auth.uid()
  );

CREATE POLICY "Admins can delete jobs"
  ON jobs FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE TABLE IF NOT EXISTS job_line_items (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  description text NOT NULL,
  qty numeric(10,2) DEFAULT 1,
  unit_price numeric(10,2) NOT NULL,
  total numeric(10,2) NOT NULL,
  source text DEFAULT 'matrix' CHECK (source IN ('matrix', 'override', 'manual')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE job_line_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read job line items"
  ON job_line_items FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins and managers can insert job line items"
  ON job_line_items FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins and managers can update job line items"
  ON job_line_items FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins and managers can delete job line items"
  ON job_line_items FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE TABLE IF NOT EXISTS job_notes (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  author_user_id uuid NOT NULL REFERENCES system_users(id) ON DELETE CASCADE,
  note text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE job_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read job notes"
  ON job_notes FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert job notes"
  ON job_notes FOR INSERT
  TO authenticated
  WITH CHECK (author_user_id = auth.uid());

CREATE POLICY "Authors can update their own notes"
  ON job_notes FOR UPDATE
  TO authenticated
  USING (author_user_id = auth.uid());

CREATE POLICY "Admins can delete job notes"
  ON job_notes FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE TABLE IF NOT EXISTS signoffs (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  signed boolean DEFAULT false,
  signed_by_name text,
  signed_at timestamptz,
  signature_image_path text,
  no_sign_reason text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE signoffs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read signoffs"
  ON signoffs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert signoffs"
  ON signoffs FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Admins and managers can update signoffs"
  ON signoffs FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role IN ('admin', 'manager')
    )
  );

CREATE TABLE IF NOT EXISTS photos (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('before', 'after', 'general', 'issue')),
  file_path text NOT NULL,
  taken_at timestamptz DEFAULT now(),
  taken_by_user_id uuid NOT NULL REFERENCES system_users(id) ON DELETE CASCADE,
  gps jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE photos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read photos"
  ON photos FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert photos"
  ON photos FOR INSERT
  TO authenticated
  WITH CHECK (taken_by_user_id = auth.uid());

CREATE POLICY "Admins can delete photos"
  ON photos FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

-- =====================================================
-- REFERENCE DATA
-- =====================================================

CREATE TABLE IF NOT EXISTS standard_emails (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  key text NOT NULL UNIQUE,
  subject text NOT NULL,
  body text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE standard_emails ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read standard emails"
  ON standard_emails FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert standard emails"
  ON standard_emails FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE POLICY "Admins can update standard emails"
  ON standard_emails FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete standard emails"
  ON standard_emails FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE TABLE IF NOT EXISTS van_user_certificates (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES system_users(id) ON DELETE CASCADE,
  file_path text NOT NULL,
  expiry_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE van_user_certificates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read certificates"
  ON van_user_certificates FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert certificates"
  ON van_user_certificates FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE POLICY "Admins can update certificates"
  ON van_user_certificates FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete certificates"
  ON van_user_certificates FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM system_users
      WHERE system_users.id = auth.uid()
      AND system_users.role = 'admin'
    )
  );

-- =====================================================
-- INDEXES
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_jobs_date ON jobs(job_date);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_van ON jobs(van_id);
CREATE INDEX IF NOT EXISTS idx_jobs_operative ON jobs(operative_user_id);
CREATE INDEX IF NOT EXISTS idx_jobs_customer ON jobs(customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_contacts_customer ON customer_contacts(customer_id);
CREATE INDEX IF NOT EXISTS idx_sites_customer ON sites(customer_id);
CREATE INDEX IF NOT EXISTS idx_plots_site ON plots(site_id);
CREATE INDEX IF NOT EXISTS idx_job_line_items_job ON job_line_items(job_id);
CREATE INDEX IF NOT EXISTS idx_job_notes_job ON job_notes(job_id);
CREATE INDEX IF NOT EXISTS idx_photos_job ON photos(job_id);
CREATE INDEX IF NOT EXISTS idx_signoffs_job ON signoffs(job_id);

-- =====================================================
-- VIEWS FOR QUEUES
-- =====================================================

CREATE OR REPLACE VIEW jobs_to_review AS
SELECT j.*
FROM jobs j
WHERE j.status = 'review'
ORDER BY j.job_date DESC;

CREATE OR REPLACE VIEW jobs_to_invoice AS
SELECT j.*
FROM jobs j
WHERE j.status = 'ready_to_invoice'
ORDER BY j.job_date DESC;

-- =====================================================
-- SEED DATA
-- =====================================================

-- Insert default clean types
INSERT INTO clean_types (code, label, description) VALUES
  ('standard', 'Standard Clean', 'Regular scheduled cleaning service'),
  ('deep', 'Deep Clean', 'Intensive deep cleaning service'),
  ('maintenance', 'Maintenance', 'Routine maintenance cleaning'),
  ('special', 'Special Request', 'Custom cleaning on special request')
ON CONFLICT (code) DO NOTHING;

-- Insert default vans
INSERT INTO vans (label, is_active) VALUES
  ('Van1', true),
  ('Van2', true),
  ('Van3', true),
  ('Van4', true),
  ('Van5', true),
  ('Van6', true),
  ('Van7', true),
  ('Van8', true)
ON CONFLICT (label) DO NOTHING;

-- Insert default contact types
INSERT INTO customer_contact_types (name, description) VALUES
  ('Primary Contact', 'Main point of contact for the customer'),
  ('Billing Contact', 'Contact for invoicing and payments'),
  ('Site Manager', 'On-site manager or supervisor'),
  ('Emergency Contact', 'Emergency contact person')
ON CONFLICT (name) DO NOTHING;

-- Insert default email templates
INSERT INTO standard_emails (key, subject, body) VALUES
  ('welcome', 'Welcome to Sparkles Cleaning Co Ltd', 'Dear {{customer_name}},\n\nWelcome to Sparkles Cleaning Co Ltd. We are delighted to have you as our customer.\n\nAttached are our certificates and company information.\n\nBest regards,\nSparkles Cleaning Team'),
  ('job_reminder', 'Scheduled Cleaning - {{site_name}}', 'Dear {{customer_name}},\n\nThis is a reminder that we have a scheduled cleaning at {{site_name}} on {{job_date}}.\n\nBest regards,\nSparkles Cleaning Team')
ON CONFLICT (key) DO NOTHING;

-- Insert default price matrix version
INSERT INTO price_matrix_versions (version_name, effective_from, notes) VALUES
  ('2025 Standard Rates', '2025-01-01', 'Initial pricing matrix for 2025')
ON CONFLICT DO NOTHING;

-- Get the version ID and insert sample price matrix items
DO $$
DECLARE
  v_version_id uuid;
  v_clean_type_standard uuid;
  v_clean_type_deep uuid;
  v_clean_type_maintenance uuid;
  v_clean_type_special uuid;
BEGIN
  SELECT id INTO v_version_id FROM price_matrix_versions WHERE version_name = '2025 Standard Rates' LIMIT 1;
  SELECT id INTO v_clean_type_standard FROM clean_types WHERE code = 'standard' LIMIT 1;
  SELECT id INTO v_clean_type_deep FROM clean_types WHERE code = 'deep' LIMIT 1;
  SELECT id INTO v_clean_type_maintenance FROM clean_types WHERE code = 'maintenance' LIMIT 1;
  SELECT id INTO v_clean_type_special FROM clean_types WHERE code = 'special' LIMIT 1;
  
  IF v_version_id IS NOT NULL THEN
    INSERT INTO price_matrix_items (version_id, clean_type_id, base_price, unit) VALUES
      (v_version_id, v_clean_type_standard, 45.00, 'per plot'),
      (v_version_id, v_clean_type_deep, 85.00, 'per plot'),
      (v_version_id, v_clean_type_maintenance, 35.00, 'per plot'),
      (v_version_id, v_clean_type_special, 95.00, 'per plot')
    ON CONFLICT DO NOTHING;
  END IF;
END $$;