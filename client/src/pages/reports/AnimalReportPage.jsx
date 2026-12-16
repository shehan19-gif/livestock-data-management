import React, { useEffect, useMemo, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Alert from '../../components/ui/Alert';
import StatCard from '../../components/ui/StatCard';
import ReportsLayout from '../../components/reports/ReportsLayout';
import ReportFilters from '../../components/reports/ReportFilters';
import { TimeChart, ChartSkeleton } from '../../components/reports/ReportChart';
import { getAnimalReport } from '../../api/animalReportsApi';
import { exportAnimalReportToExcel } from '../../utils/exportAnimalReportToExcel';
import { periodLabel } from '../../utils/exportToExcel';
import { CATEGORY_LABELS, BREED_LABELS, CATEGORY_ORDER, BREED_ORDER } from '../../utils/animalLabels';
import AnimalReportTable from '../../components/reports/AnimalReportTable';
import './AnimalReportPage.css';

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
            <Bar dataKey={dataKey} name="Registrations" fill={NAVY} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export default function AnimalReportPage({ user = {} }) {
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
    getAnimalReport({ type: reportType, month: reportType === 'monthly' ? month : null, year })
      .then((res) => { if (ignore) return; setData(res); setIsLoading(false); })
      .catch((e) => {
        if (ignore) return;
        if (e && e.status === 403) { setError((e && e.message) || 'You do not have access to this report.'); setIsLoading(false); return; }
        if (e && e.status === 401) { window.location.assign('/login'); return; }
        setError((e && e.message) || 'Unable to load the animal report. Please try again.');
        setIsLoading(false);
      });
    return () => { ignore = true; };
  }, [reportType, month, year, reloadKey]);
  const avg = useMemo(() => {
    if (!data || data.totalAnimals === 0) return null;
    if (data.period.type === 'monthly') {
      const isCurrent = data.period.year === now.getFullYear() && data.period.month === now.getMonth() + 1;
      const days = isCurrent ? Math.max(1, now.getDate()) : (data.timeSeries.length || 1);
      if (!days) return null;
      return { value: (data.totalAnimals / days).toFixed(1), label: 'Average per day', trend: isCurrent ? `over ${days} days so far` : `over ${days} days` };
    }
    const isCurrent = data.period.year === now.getFullYear();
    const months = isCurrent ? now.getMonth() + 1 : 12;
    if (!months) return null;
    return { value: (data.totalAnimals / months).toFixed(1), label: 'Average per month', trend: isCurrent ? `over ${months} months so far` : `over 12 months` };
  }, [data]);

  const mostCommon = useMemo(() => {
    if (!data || !data.byCategory || data.byCategory.length === 0) return null;
    if (data.byCategory.every((c) => c.count === 0)) return null;
    let best = data.byCategory[0];
    for (let i = 1; i < data.byCategory.length; i++) {
      if (data.byCategory[i].count > best.count) best = data.byCategory[i];
    }
    return best;
  }, [data]);

  const categoryChartData = useMemo(() => {
    if (!data) return [];
    return CATEGORY_ORDER.map((cat) => ({
      label: CATEGORY_LABELS[cat],
      count: (data.byCategory.find((c) => c.category === cat) || { count: 0 }).count,
    }));
  }, [data]);

  const breedChartData = useMemo(() => {
    if (!data) return [];
    return BREED_ORDER.map((b) => ({
      label: BREED_LABELS[b],
      count: (data.byBreed.find((x) => x.breed === b) || { count: 0 }).count,
    }));
  }, [data]);

  const femaleCount = data ? (data.byGender.find((g) => g.gender === 'female') || { count: 0 }).count : 0;
  const maleCount = data ? (data.byGender.find((g) => g.gender === 'male') || { count: 0 }).count : 0;

  const empty = !isLoading && !error && data && data.totalAnimals === 0;

  return (
    <ReportsLayout user={user}>
      <p className="animal-report__caption">Individually registered animals only. Herd counts entered during farm registration are not included.</p>
      <div className="animal-report__head">
        <div>
          <h2 className="animal-report__title">Animal Registration</h2>
          <p className="animal-report__sub">{periodLabel({ type: reportType, month: reportType === 'monthly' ? month : null, year })}</p>
        </div>
        <Button variant="secondary" disabled={isLoading || !data || data.totalAnimals === 0} onClick={() => exportAnimalReportToExcel(data)}>Download Excel</Button>
      </div>
      <Card className="animal-report__filters-card">
        <ReportFilters reportType={reportType} month={month} year={year} onTypeChange={setReportType} onMonthChange={setMonth} onYearChange={setYear} />
      </Card>
      {error && (<Alert variant="error" className="animal-report__alert">{error} <button type="button" className="animal-report__retry" onClick={() => setReloadKey((k) => k + 1)}>Try again</button></Alert>)}
      {!error && (
        <>
          <section className="animal-report__stats" aria-label="Summary">
            {isLoading ? (<><StatCard loading /><StatCard loading /><StatCard loading /></>) : data && (
              <>
                <StatCard label="Total animals registered" value={String(data.totalAnimals)} />
                {avg && (<StatCard label={avg.label} value={avg.value} trend={avg.trend} />)}
                {mostCommon && (<StatCard label="Most common category" value={`${CATEGORY_LABELS[mostCommon.category] || mostCommon.category} (${mostCommon.count})`} />)}
              </>
            )}
          </section>
          {isLoading ? (
            <section className="animal-report__charts">
              <ChartSkeleton /><ChartSkeleton /><ChartSkeleton />
            </section>
          ) : empty ? (
            <Card className="animal-report__empty"><p>No animals were registered in this period.</p></Card>
          ) : data && (
            <>
              <section className="animal-report__charts">
                <TimeChart title={data.period.type === 'monthly' ? 'Registrations per day' : 'Registrations per month'} data={data.timeSeries} xLabel={data.period.type === 'monthly' ? 'Day' : 'Month'} testSummary={`${data.totalAnimals} animals in ${periodLabel(data.period)}.`} />
                <div className="animal-report__chart-wrap">
                  <HBarChart title="Animals by category" data={categoryChartData} dataKey="count" labelKey="label" testSummary={`Category counts: ${categoryChartData.map((c) => c.label + ' ' + c.count).join(', ')}.`} />
                  <p className="animal-report__gender-line">Female {femaleCount} · Male {maleCount}</p>
                </div>
                <HBarChart title="Animals by breed" data={breedChartData} dataKey="count" labelKey="label" testSummary={`Breed counts: ${breedChartData.map((b) => b.label + ' ' + b.count).join(', ')}.`} />
              </section>
              <Card className="animal-report__table-card">
                <h3 className="animal-report__table-title">Registered animals ({data.animals.length})</h3>
                <AnimalReportTable animals={data.animals} visible={visible} isAdmin={isAdmin} onShowMore={() => setVisible((v) => v + PAGE_SIZE)} />
              </Card>
            </>
          )}
        </>
      )}
    </ReportsLayout>
  );
}

