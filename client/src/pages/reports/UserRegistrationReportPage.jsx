import React, { useEffect, useMemo, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LabelList } from 'recharts';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Alert from '../../components/ui/Alert';
import StatCard from '../../components/ui/StatCard';
import ReportsLayout from '../../components/reports/ReportsLayout';
import ReportFilters from '../../components/reports/ReportFilters';
import { TimeChart, ChartSkeleton } from '../../components/reports/ReportChart';
import { getUserRegistrationReport } from '../../api/userReportsApi';
import { exportUserReportToExcel } from '../../utils/exportUserReportToExcel';
import { periodLabel } from '../../utils/exportToExcel';
import UserReportTable from '../../components/reports/UserReportTable';
import './UserRegistrationReportPage.css';

const PAGE_SIZE = 10;
const NAVY = '#1b3a4b';

function HBarChart({ title, data, dataKey, labelKey, testSummary }) {
  return (
    <Card className="report-chart">
      <h3 className="report-chart__title">{title}</h3>
      <p className="report-chart__sr" aria-live="polite">{testSummary}</p>
      <div className="report-chart__body" role="img" aria-label={testSummary}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 8, right: 24, left: 8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#dcd5c4" />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
            <YAxis type="category" dataKey={labelKey} tick={{ fontSize: 11 }} width={110} />
            <Tooltip />
            <Bar dataKey={dataKey} name="Registrations" fill={NAVY} radius={[0, 4, 4, 0]}>
              <LabelList dataKey={dataKey} position="right" style={{ fontSize: 11, fill: NAVY }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export default function UserRegistrationReportPage({ user = {} }) {
  const navigate = useNavigate();
  const now = new Date();
  const [reportType, setReportType] = useState('monthly');
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [visible, setVisible] = useState(PAGE_SIZE);

  useEffect(() => {
    if (!user || user.role !== 'Admin') {
      navigate('/login', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => { setVisible(PAGE_SIZE); }, [reportType, month, year]);

  useEffect(() => {
    if (!user || user.role !== 'Admin') return;
    let ignore = false;
    setIsLoading(true);
    setError('');
    getUserRegistrationReport({ type: reportType, month: reportType === 'monthly' ? month : null, year })
      .then((res) => { if (ignore) return; setData(res); setIsLoading(false); })
      .catch((e) => {
        if (ignore) return;
        if (e && e.status === 403) { window.location.assign('/dashboard'); return; }
        if (e && e.status === 401) { window.location.assign('/login'); return; }
        setError((e && e.message) || 'Unable to load the user registration report. Please try again.');
        setIsLoading(false);
      });
    return () => { ignore = true; };
  }, [reportType, month, year, reloadKey, user]);

  const avg = useMemo(() => {
    if (!data || data.totalUsers === 0) return null;
    if (data.period.type === 'monthly') {
      const isCurrent = data.period.year === now.getFullYear() && data.period.month === now.getMonth() + 1;
      const days = isCurrent ? now.getDate() : (data.timeSeries.length || 1);
      if (!days) return null;
      return { label: isCurrent ? 'Average per day (so far)' : 'Average per day', value: (data.totalUsers / days).toFixed(1) };
    }
    const isCurrentYear = data.period.year === now.getFullYear();
    const monthsElapsed = isCurrentYear ? now.getMonth() + 1 : 12;
    if (!monthsElapsed) return null;
    return { label: isCurrentYear ? 'Average per month (so far)' : 'Average per month', value: (data.totalUsers / monthsElapsed).toFixed(1) };
  }, [data, now]);

  const roleChartData = useMemo(() => {
    if (!data) return [];
    return (data.byRole || []).map((r) => ({ label: r.role, count: r.count }));
  }, [data]);

  const empty = !isLoading && !error && data && data.totalUsers === 0;
  const techCount = data ? (data.byRole.find((r) => r.role === 'Technician') || { count: 0 }).count : 0;
  const adminCount = data ? (data.byRole.find((r) => r.role === 'Admin') || { count: 0 }).count : 0;
  return (
    <ReportsLayout user={user}>
      <p className="user-report__caption">Based on the date each account was registered.</p>
      <div className="user-report__head">
        <div>
          <h2 className="user-report__title">User Registration</h2>
          <p className="user-report__sub">{data ? periodLabel(data.period) : ''}</p>
        </div>
        <Button variant="secondary" disabled={isLoading || !data || data.totalUsers === 0} onClick={() => exportUserReportToExcel(data)}>Download Excel</Button>
      </div>
      <Card className="user-report__filters-card">
        <ReportFilters reportType={reportType} month={month} year={year} onTypeChange={setReportType} onMonthChange={setMonth} onYearChange={setYear} />
      </Card>
      {error && (<Alert variant="error" className="user-report__alert">{error} <button type="button" className="user-report__retry" onClick={() => setReloadKey((k) => k + 1)}>Try again</button></Alert>)}
      {!error && (
        <>
          <section className="user-report__stats" aria-label="Summary">
            {isLoading ? (<><StatCard loading /><StatCard loading /><StatCard loading /></>) : data && (
              <>
                <StatCard label="Total users registered" value={String(data.totalUsers)} />
                {avg !== null && (<StatCard label={avg.label} value={avg.value} />)}
                <StatCard label="Technician accounts" value={String(techCount)} trend={`${adminCount} Admin accounts`} />
              </>
            )}
          </section>
          {isLoading ? (<section className="user-report__charts"><ChartSkeleton /><ChartSkeleton /></section>)
            : empty ? (<Card className="user-report__empty"><p>No users were registered in this period.</p></Card>)
            : data && (
              <>
                <section className="user-report__charts">
                  <TimeChart title={data.period.type === 'monthly' ? 'Registrations per day' : 'Registrations per month'} data={data.timeSeries} xLabel={data.period.type === 'monthly' ? 'Day' : 'Month'} testSummary={`${data.totalUsers} users in ${periodLabel(data.period)}.`} />
                  <HBarChart title="Registrations by role" data={roleChartData} dataKey="count" labelKey="label" testSummary={`Role counts: ${roleChartData.map((r) => r.label + ' ' + r.count).join(', ')}.`} />
                </section>
                <Card className="user-report__table-card">
                  <h3 className="user-report__table-title">Registered users ({data.users.length})</h3>
                  <UserReportTable users={data.users} visible={visible} isAdmin={user.role === 'Admin'} onShowMore={() => setVisible((v) => v + PAGE_SIZE)} />
                </Card>
              </>
            )}
        </>
      )}
    </ReportsLayout>
  );
}

