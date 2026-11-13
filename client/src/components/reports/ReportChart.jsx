import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import Card from '../ui/Card';
import './ReportChart.css';
const PRIMARY = '#145c43';
const NAVY = '#1b3a4b';
export function TimeChart({ title, data, xLabel, testSummary }) {
  return (
    <Card className="report-chart">
      <h3 className="report-chart__title">{title}</h3>
      <p className="report-chart__sr" aria-live="polite">{testSummary}</p>
      <div className="report-chart__body" role="img" aria-label={testSummary}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 24 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#dcd5c4" />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" label={{ value: xLabel, position: 'insideBottom', offset: -12, fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Bar dataKey="count" name="Registrations" fill={PRIMARY} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
export function DistrictChart({ title, data, testSummary }) {
  return (
    <Card className="report-chart">
      <h3 className="report-chart__title">{title}</h3>
      <p className="report-chart__sr" aria-live="polite">{testSummary}</p>
      <div className="report-chart__body" role="img" aria-label={testSummary}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#dcd5c4" />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
            <YAxis type="category" dataKey="district" tick={{ fontSize: 11 }} width={110} />
            <Tooltip />
            <Bar dataKey="count" name="Registrations" fill={NAVY} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
export function ChartSkeleton() {
  return (
    <Card className="report-chart report-chart--loading" aria-hidden="true">
      <span className="report-chart__skel report-chart__skel--title" />
      <span className="report-chart__skel report-chart__skel--body" />
    </Card>
  );
}
