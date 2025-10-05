import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Users, Truck, Tag, Mail, DollarSign } from 'lucide-react';

export function Settings() {
  const settingsSections = [
    {
      title: 'System Users',
      description: 'Manage user accounts and roles',
      icon: Users,
    },
    {
      title: 'Vans',
      description: 'Manage vehicle fleet',
      icon: Truck,
    },
    {
      title: 'Clean Types',
      description: 'Define cleaning service types',
      icon: Tag,
    },
    {
      title: 'Contact Types',
      description: 'Manage customer contact categories',
      icon: Users,
    },
    {
      title: 'Email Templates',
      description: 'Configure standard email templates',
      icon: Mail,
    },
    {
      title: 'Price Matrix',
      description: 'Manage global pricing versions',
      icon: DollarSign,
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">Settings</h1>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {settingsSections.map((section) => {
          const Icon = section.icon;
          return (
            <Card key={section.title} hover>
              <CardContent className="flex items-center gap-4">
                <div className="rounded-full bg-neutral-900/50 p-3">
                  <Icon className="h-6 w-6 text-neutral-300" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium">{section.title}</h3>
                  <p className="text-sm text-neutral-400">{section.description}</p>
                </div>
                <Button size="sm" variant="ghost">
                  Manage
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Van User Certificates</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-neutral-400">
            Upload and manage certificates for operative users. System will alert when certificates are
            nearing expiry.
          </p>
          <Button variant="secondary">Upload Certificates</Button>
        </CardContent>
      </Card>
    </div>
  );
}
