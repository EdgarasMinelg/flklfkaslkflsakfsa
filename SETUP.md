# Sparkles Cleaning - Setup Guide

## Overview

This is a complete job management system for Sparkles Cleaning Co Ltd, featuring role-based access, pricing management, job lifecycle tracking, and Xero integration.

## Quick Start

### 1. Create Demo Users

To test the system, create three users in Supabase:

#### Via Supabase Dashboard:

1. Go to Authentication > Users
2. Add three users with these emails:
   - `admin@sparkles.com` (password: `admin123`)
   - `manager@sparkles.com` (password: `manager123`)
   - `operative@sparkles.com` (password: `operative123`)

#### Then add their profiles:

Run this SQL in the Supabase SQL Editor (replace the UUIDs with actual user IDs from auth.users):

```sql
-- Get the user IDs first
SELECT id, email FROM auth.users;

-- Then insert system_users records (replace the UUIDs with real ones)
INSERT INTO system_users (id, role, display_name) VALUES
  ('<admin-user-uuid>', 'admin', 'Admin User'),
  ('<manager-user-uuid>', 'manager', 'Manager User'),
  ('<operative-user-uuid>', 'operative', 'Operative User');
```

### 2. Add Sample Data

```sql
-- Add a sample customer
INSERT INTO customers (name, billing_email, phone, address, status)
VALUES ('Sample Corp', 'billing@sample.com', '0123456789', '123 Test St, London', 'active');

-- Get the customer ID
SELECT id, name FROM customers WHERE name = 'Sample Corp';

-- Add a site (replace <customer-id> with actual ID)
INSERT INTO sites (customer_id, name, address)
VALUES ('<customer-id>', 'Main Office', '123 Test St, London');

-- Get the site ID
SELECT id, name FROM sites WHERE name = 'Main Office';

-- Add plots (replace <site-id> with actual ID)
INSERT INTO plots (site_id, plot_code)
VALUES
  ('<site-id>', 'PLOT-A'),
  ('<site-id>', 'PLOT-B');

-- Get IDs for jobs
SELECT
  c.id as customer_id,
  s.id as site_id,
  p.id as plot_id,
  ct.id as clean_type_id,
  v.id as van_id,
  u.id as operative_id
FROM customers c
CROSS JOIN sites s
CROSS JOIN plots p
CROSS JOIN clean_types ct
CROSS JOIN vans v
CROSS JOIN system_users u
WHERE c.name = 'Sample Corp'
  AND s.name = 'Main Office'
  AND p.plot_code = 'PLOT-A'
  AND ct.code = 'standard'
  AND v.label = 'Van1'
  AND u.role = 'operative'
LIMIT 1;

-- Add a sample job (replace all <id> placeholders)
INSERT INTO jobs (
  job_date,
  customer_id,
  site_id,
  plot_id,
  clean_type_id,
  status,
  van_id,
  operative_user_id,
  calculated_price
)
VALUES (
  CURRENT_DATE,
  '<customer-id>',
  '<site-id>',
  '<plot-id>',
  '<clean-type-id>',
  'allocated',
  '<van-id>',
  '<operative-user-id>',
  45.00
);
```

### 3. Login

Navigate to the app and login with any of the demo accounts:

- **Admin**: Full access to all features
- **Manager**: Full access except system settings
- **Operative**: Mobile-optimized job view for van users

## System Architecture

### Database Tables

- **system_users**: User profiles with roles
- **customers**: Customer records with Xero integration
- **customer_contacts**: Multiple contacts per customer
- **sites**: Customer locations
- **plots**: Individual plots within sites
- **clean_types**: Service types
- **price_matrix_versions**: Versioned pricing
- **price_matrix_items**: Individual price entries
- **customer_matrix_overrides**: Customer-specific pricing
- **contracts**: Service agreements
- **vans**: Vehicle fleet
- **jobs**: Core job records with full lifecycle
- **job_line_items**: Detailed pricing breakdown
- **job_notes**: Timestamped job notes
- **signoffs**: Job completion signatures
- **photos**: Job documentation photos
- **standard_emails**: Email templates
- **van_user_certificates**: Operative certifications

### Job Status Flow

```
planned → allocated → in_progress → completed → review/ready_to_invoice → invoiced
```

### Edge Functions

1. **price-engine**: Calculates job pricing from matrix + overrides
2. **email-send**: Sends templated emails
3. **xero-create-invoice**: Creates invoices in Xero

## Features

### Admin/Manager Console

- **Dashboard**: Overview of jobs, completions, reviews, and invoicing
- **Jobs**: Create, allocate, and manage jobs by date
- **Customers**: Manage customers, sites, plots, and contacts
- **Invoicing**: Generate invoices for completed jobs
- **Settings**: Configure users, vans, clean types, email templates, pricing

### Operative Mobile UI

- **Jobs Today**: View assigned jobs
- **Job Details**: Take photos, capture signatures, mark issues
- **Sign-off Flow**: Complete with signature or mark as "No Sign" with reason
- **Not Ready**: Report site access issues

## Price Matrix System

The pricing engine:

1. Finds active price matrix version for job date
2. Looks up base price for clean type
3. Applies customer-specific overrides if present
4. Generates line items automatically
5. Allows manual adjustments before invoicing

## Security

- Row Level Security (RLS) on all tables
- Role-based access control
- Operatives can only see their assigned jobs
- Admins/Managers have full access
- All tables require authentication

## Storage Buckets

Create these buckets in Supabase Storage:

- `job-photos`: Job documentation photos
- `documents`: Contracts and certificates
- `van-certs`: Operative certificates
- `invoices`: Generated invoice PDFs

## Next Steps

1. Configure Xero API credentials (when ready for production)
2. Set up email service integration
3. Implement photo capture with device camera
4. Add signature pad library for digital signatures
5. Create additional report views
6. Add job scheduling/calendar view
7. Implement job recurrence for regular contracts

## Support

For issues or questions, refer to the inline documentation in the code or consult the Supabase documentation.
