import React, { useEffect, useMemo, useState } from 'react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Alert from '../../components/ui/Alert';
import StatCard from '../../components/ui/StatCard';
import ReportsLayout from '../../components/reports/ReportsLayout';
import ReportFilters from '../../components/reports/ReportFilters';
import { TimeChart, ChartSkeleton } from '../../components/reports/ReportChart';
import { getFarmReport } from '../../api/reportsApi';
import { exportFarmReportToExcel, periodLabel } from '../../utils/exportToExcel';
import './FarmReportPage.css';
const PAGE_SIZE = 10;
function fmtDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
function FarmRow({ farm, isAdmin }) {
  return (
    <tr className="farm-report__row" data-isadmin={isAdmin ? '1' : '0'}>
      <th scope="row" className="farm-report__reg">{farm.registrationNumber}</th>
      <td className="farm-report__cell" data-label="Farmer Name">{farm.farmerName}</td>
      <td className="farm-report__cell" data-label="NIC">{farm.nic}</td>
      <td className="farm-report__cell" data-label="Veterinary Division">{farm.veterinaryDivision}</td>
      <td className="farm-report__cell" data-label="Date Registered">{fmtDate(farm.registeredAt)}</td>
    </tr>
  );
}

export default function FarmReportPage({ user = {} }) {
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
    getFarmReport({ type: reportType, month: reportType === 'monthly' ? month : null, year })
      .then((res) => { if (ignore) return; setData(res); setIsLoading(false); })
      .catch((e) => {
        if (ignore) return;
        if (e && (e.status === 401 || e.status === 403)) { window.location.assign('/login'); return; }
        setError((e && e.message) || 'Unable to load the farm report. Please try again.');
        setIsLoading(false);
      });
    return () => { ignore = true; };
  }, [reportType, month, year, reloadKey]);
  const avg = useMemo(() => {
    if (!data || data.totalFarms === 0) return null;
    if (data.period.type === 'monthly') {
      const days = data.timeSeries.length || 1;
      return (data.totalFarms / days).toFixed(1);
    }
    return (data.totalFarms / 12).toFixed(1);
  }, [data]);
  const empty = !isLoading && !error && data && data.totalFarms === 0;
  const rows = data ? data.farms.slice(0, visible) : [];
  return (
    <ReportsLayout user={user}>
      <div className="farm-report__head">
        <div>
          <h3 className="farm-report__title">Farm Registration</h3>
          <p className="farm-report__sub">{data ? periodLabel(data.period) : ''}</p>
        </div>
        <Button variant="secondary" disabled={isLoading || !data || data.totalFarms === 0} onClick={() => exportFarmReportToExcel(data)}>Download Excel</Button>
      </div>
      <Card className="farm-report__filters-card">
        <ReportFilters reportType={reportType} month={month} year={year} onTypeChange={setReportType} onMonthChange={setMonth} onYearChange={setYear} />
      </Card>
      {error && (<Alert variant="error" className="farm-report__alert">{error} <button type="button" className="farm-report__retry" onClick={() => setReloadKey((k) => k + 1)}>Try again</button></Alert>)}
      {!error && (
        <>
          <section className="farm-report__stats" aria-label="Summary">
            {isLoading ? (<><StatCard loading /><StatCard loading /></>) : data && (
              <>
                <StatCard label="Total farms registered" value={String(data.totalFarms)} />
                {avg !== null && (<StatCard label={data.period.type === 'monthly' ? 'Average per day' : 'Average per month'} value={avg} />)}
              </>
            )}
          </section>
          {isLoading ? (<section className="farm-report__charts"><ChartSkeleton /></section>)
          : empty ? (<Card className="farm-report__empty"><p>No farms were registered in this period.</p></Card>)
          : data && (
            <>
              <section className="farm-report__charts">
                <TimeChart title={data.period.type === 'monthly' ? 'Registrations per day' : 'Registrations per month'} data={data.timeSeries} xLabel={data.period.type === 'monthly' ? 'Day' : 'Month'} testSummary={`${data.totalFarms} farms in ${periodLabel(data.period)}.`} />
              </section>
              <Card className="farm-report__table-card">
                <h3 className="farm-report__table-title">Registered farms ({data.farms.length})</h3>
                <div className="farm-report__table-scroll">
                  <table className="farm-report__table">
                    <thead><tr><th scope="col">Farm Registration Number</th><th scope="col">Farmer Name</th><th scope="col">NIC</th><th scope="col">Veterinary Division</th><th scope="col">Date Registered</th></tr></thead>
                    <tbody>
                      {rows.map((f) => (
                        <FarmRow key={f.registrationNumber} farm={f} isAdmin={isAdmin} />
                      ))}
                    </tbody>
                  </table>
                </div>
                {visible < data.farms.length && (<div className="farm-report__more"><Button variant="secondary" onClick={() => setVisible((v) => v + PAGE_SIZE)}>Show more ({data.farms.length - visible} remaining)</Button></div>)}
              </Card>
            </>
          )}
        </>
      )}
    </ReportsLayout>
  );
}
