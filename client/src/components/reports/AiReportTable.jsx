import React from 'react';
import Button from '../ui/Button';
import './AiReportTable.css';

const PAGE_SIZE = 10;

function fmtDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function fmtPastBirth(a) {
  if (!a.pastBirthDate) return '—';
  const d = fmtDate(a.pastBirthDate);
  const g = a.pastBirthGender ? (a.pastBirthGender === 'male' ? 'Male' : 'Female') : '';
  return g ? `${d} · ${g}` : d;
}

export default function AiReportTable({ activities = [], visible = PAGE_SIZE, isAdmin = false, onShowMore }) {
  const rows = activities.slice(0, visible);
  const remaining = activities.length - visible;
  return (
    <>
      <div className="ai-report__table-scroll">
        <table className="ai-report__table">
          <thead>
            <tr>
              <th scope="col">AI Certificate No.</th>
              <th scope="col">Animal ID</th>
              <th scope="col">Farmer ID</th>
              <th scope="col">Technician ID</th>
              <th scope="col">PUNGAWA No.</th>
              <th scope="col">AI Date</th>
              <th scope="col">Previous Birth</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.certificateNumber + a.recordedAt} className="ai-report__row" data-isadmin={isAdmin ? '1' : '0'}>
                <th scope="row" className="ai-report__cert">{a.certificateNumber}</th>
                <td className="ai-report__cell" data-label="Animal ID">{a.animalId}</td>
                <td className="ai-report__cell" data-label="Farmer ID">{a.farmerId}</td>
                <td className="ai-report__cell" data-label="Technician ID">{a.technicianId}</td>
                <td className="ai-report__cell" data-label="PUNGAWA No.">{a.pungawaNumber}</td>
                <td className="ai-report__cell" data-label="AI Date">{fmtDate(a.aiDate)}</td>
                <td className="ai-report__cell" data-label="Previous Birth">{fmtPastBirth(a)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {remaining > 0 && (
        <div className="ai-report__more">
          <Button variant="secondary" onClick={onShowMore}>Show more ({remaining} remaining)</Button>
        </div>
      )}
    </>
  );
}