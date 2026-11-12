import React from 'react';
import Select from '../ui/Select';
import './ReportFilters.css';
export const MONTH_OPTIONS = [
  { value: 1, label: 'January' }, { value: 2, label: 'February' },
  { value: 3, label: 'March' }, { value: 4, label: 'April' },
  { value: 5, label: 'May' }, { value: 6, label: 'June' },
  { value: 7, label: 'July' }, { value: 8, label: 'August' },
  { value: 9, label: 'September' }, { value: 10, label: 'October' },
  { value: 11, label: 'November' }, { value: 12, label: 'December' },
];
export const EARLIEST_YEAR = 2020;
export default function ReportFilters({ reportType, month, year, onTypeChange, onMonthChange, onYearChange }) {
  const now = new Date();
  const curY = now.getFullYear();
  const curM = now.getMonth() + 1;
  const years = [];
  for (let y = curY; y >= EARLIEST_YEAR; y -= 1) years.push({ value: y, label: String(y) });
  const months = MONTH_OPTIONS.filter((m) => year !== curY || m.value <= curM);
  return (
    <div className="report-filters" role="group" aria-label="Report filters">
      <div className="report-filters__toggle" role="radiogroup" aria-label="Report type">
        {[{ v: 'monthly', l: 'Monthly' }, { v: 'yearly', l: 'Yearly (Annual)' }].map((o) => (
          <label key={o.v} className={`report-filters__toggle-opt${reportType === o.v ? ' report-filters__toggle-opt--active' : ''}`}>
            <input type="radio" name="report-type" value={o.v} checked={reportType === o.v} onChange={() => onTypeChange(o.v)} className="report-filters__radio" />
            <span>{o.l}</span>
          </label>
        ))}
      </div>
      <div className="report-filters__selects">
        {reportType === 'monthly' && (
          <Select id="report-month" label="Month" value={String(month)} onChange={(e) => onMonthChange(Number(e.target.value))} options={months.map((m) => ({ value: String(m.value), label: m.label }))} placeholder="Select month" />
        )}
        <Select id="report-year" label="Year" value={String(year)} onChange={(e) => onYearChange(Number(e.target.value))} options={years.map((y) => ({ value: String(y.value), label: y.label }))} placeholder="Select year" />
      </div>
    </div>
  );
}
