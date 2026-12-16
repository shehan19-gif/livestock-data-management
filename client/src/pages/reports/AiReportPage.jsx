import React, { useEffect, useMemo, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Alert from '../../components/ui/Alert';
import StatCard from '../../components/ui/StatCard';
import ReportsLayout from '../../components/reports/ReportsLayout';
import ReportFilters from '../../components/reports/ReportFilters';
import { TimeChart, ChartSkeleton } from '../../components/reports/ReportChart';
import { getAiReport } from '../../api/aiReportsApi';
import { exportAiReportToExcel } from '../../utils/exportAiReportToExcel';
import { periodLabel } from '../../utils/exportToExcel';
import AiReportTable from '../../components/reports/AiReportTable';
import './AiReportPage.css';

const PAGE_SIZE = 10;
const NAVY = '#1b3a4b';

function HBarChart({ title, data, dataKey, labelKey, testSummary }) {
  return (
    <Card className="report-chart">
      <h3 className="report-chart__title">{title}</h3>
      <p className="report-chart__sr" aria-live="polite">{testSummary}</p>
      <div className="report-chart__body" role="img" aria-label={testSummary}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#dcd5c4" />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
            <YAxis type="category" dataKey={labelKey} tick={{ fontSize: 11 }} width={150} />
            <Tooltip />
            <Bar dataKey={dataKey} name="Activities" fill={NAVY} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
export default function AiReportPage({ user = {} }) {
  const now = new Date();
  const [reportType, setReportType] = useState('monthly');
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const isAdmin = user.role === 'Admin';

  useEffect(() => { setVisible(PAGE_SIZE); }, [reportType, month, year]);

  useEffect(() => {
    let ignore = false;
    setIsLoading(true);
    setError('');
    getAiReport({ type: reportType, month: reportType === 'monthly' ? month : null, year })
      .then((res) => { if (ignore) return; setData(res); setIsLoading(false); })
      .catch((e) => {
        if (ignore) return;
        if (e && e.status === 403) { setError((e && e.message) || 'You do not have access to this report.'); setIsLoading(false); return; }
        if (e && e.status === 401) { window.location.assign('/login'); return; }
        setError((e && e.message) || 'Unable to load the AI activity report. Please try again.');
        setIsLoading(false);
      });
    return () => { ignore = true; };
  }, [reportType, month, year, reloadKey]);

  const avg = useMemo(() => {
    if (!data || data.totalActivities === 0) return null;
    if (data.period.type === 'monthly') {
      const isCurrent = data.period.year === now.getFullYear() && data.period.month === now.getMonth() + 1;
      const days = isCurrent ? now.getDate() : (data.timeSeries.length || 1);
      if (!days) return null;
      return { label: isCurrent ? 'Average per day (so far)' : 'Average per day', value: (data.totalActivities / days).toFixed(1) };
    }
    const isCurrentYear = data.period.year === now.getFullYear();
    const monthsElapsed = isCurrentYear ? now.getMonth() + 1 : 12;
    if (!monthsElapsed) return null;
    return { label: isCurrentYear ? 'Average per month (so far)' : 'Average per month', value: (data.totalActivities / monthsElapsed).toFixed(1) };
  }, [data, now]);

  const mostActive = useMemo(() => {
    if (!data || !data.byTechnician || data.byTechnician.length === 0) return null;
    if (data.byTechnician.every((t) => t.count === 0)) return null;
    const sorted = [...data.byTechnician].sort((a, b) => b.count - a.count || a.technicianId.localeCompare(b.technicianId));
    return sorted[0];
  }, [data]);

  const technicianChartData = useMemo(() => {
    if (!data) return [];
    const sorted = [...data.byTechnician].sort((a, b) => b.count - a.count);
    if (sorted.length <= 10) return sorted.map((t) => ({ label: t.technicianId, count: t.count }));
    const top = sorted.slice(0, 10).map((t) => ({ label: t.technicianId, count: t.count }));
    const other = sorted.slice(10).reduce((s, t) => s + t.count, 0);
    top.push({ label: 'Other', count: other });
    return top;
  }, [data]);
  const pungawaChartData = useMemo(() => {
    if (!data) return [];
    const sorted = [...data.byPungawa].sort((a, b) => b.count - a.count);
    if (sorted.length <= 10) return sorted.map((p) => ({ label: p.pungawaNumber, count: p.count }));
    const top = sorted.slice(0, 10).map((p) => ({ label: p.pungawaNumber, count: p.count }));
    const other = sorted.slice(10).reduce((s, p) => s + p.count, 0);
    top.push({ label: 'Other', count: other });
    return top;
  }, [data]);

  const empty = !isLoading && !error && data && data.totalActivities === 0;

  return (
    <ReportsLayout user={user}>
      <p className="ai-report__caption">Based on the AI date of each record.</p>
      <div className="ai-report__head">
        <div>
          <h2 className="ai-report__title">AI Activity</h2>
          <p className="ai-report__sub">{data ? periodLabel(data.period) : ''}</p>
        </div>
        <Button variant="secondary" disabled={isLoading || !data || data.totalActivities === 0} onClick={() => exportAiReportToExcel(data)}>Download Excel</Button>
      </div>
      <Card className="ai-report__filters-card">
        <ReportFilters reportType={reportType} month={month} year={year} onTypeChange={setReportType} onMonthChange={setMonth} onYearChange={setYear} />
      </Card>
      {error && (<Alert variant="error" className="ai-report__alert">{error} <button type="button" className="ai-report__retry" onClick={() => setReloadKey((k) => k + 1)}>Try again</button></Alert>)}
      {!error && (
        <>
          <section className="ai-report__stats" aria-label="Summary">
            {isLoading ? (<><StatCard loading /><StatCard loading /><StatCard loading /></>) : data && (
              <>
                <StatCard label="Total AI activities" value={String(data.totalActivities)} />
                {avg !== null && (<StatCard label={avg.label} value={avg.value} />)}
                {mostActive !== null && (<StatCard label="Most active technician" value={`${mostActive.technicianId} (${mostActive.count})`} />)}
              </>
            )}
          </section>
          {isLoading ? (<section className="ai-report__charts"><ChartSkeleton /><ChartSkeleton /><ChartSkeleton /></section>)
            : empty ? (<Card className="ai-report__empty"><p>No AI activities were recorded in this period.</p></Card>)
            : data && (
              <>
                <section className="ai-report__charts">
                  <TimeChart title={data.period.type === 'monthly' ? 'AI activities per day' : 'AI activities per month'} data={data.timeSeries} xLabel={data.period.type === 'monthly' ? 'Day' : 'Month'} testSummary={`${data.totalActivities} AI activities in ${periodLabel(data.period)}.`} />
                  <div className="ai-report__chart-wrap">
                    <HBarChart title="AI activities by technician" data={technicianChartData} dataKey="count" labelKey="label" testSummary={`Technician counts: ${technicianChartData.map((t) => t.label + ' ' + t.count).join(', ')}.`} />
                  </div>
                  <div className="ai-report__chart-wrap">
                    <HBarChart title="AI activities by PUNGAWA number" data={pungawaChartData} dataKey="count" labelKey="label" testSummary={`PUNGAWA counts: ${pungawaChartData.map((p) => p.label + ' ' + p.count).join(', ')}.`} />
                  </div>
                </section>
                <Card className="ai-report__table-card">
                  <h3 className="ai-report__table-title">AI activities ({data.activities.length})</h3>
                  <AiReportTable activities={data.activities} visible={visible} isAdmin={isAdmin} onShowMore={() => setVisible((v) => v + PAGE_SIZE)} />
                </Card>
              </>
            )}
        </>
      )}
    </ReportsLayout>
  );
}