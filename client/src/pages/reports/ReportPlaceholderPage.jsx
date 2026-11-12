import React from 'react';
import Card from '../../components/ui/Card';
import ReportsLayout from '../../components/reports/ReportsLayout';
export default function ReportPlaceholderPage({ title = 'Report' }) {
  return (
    <ReportsLayout>
      <Card style={{ padding: 'var(--space-xl)', textAlign: 'center' }}>
        <h3 style={{ margin: '0 0 var(--space-sm)' }}>{title}</h3>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>This report is not available yet.</p>
      </Card>
    </ReportsLayout>
  );
}
