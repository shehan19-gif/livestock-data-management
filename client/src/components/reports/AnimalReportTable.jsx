import React from 'react';
import Button from '../ui/Button';
import { CATEGORY_LABELS, BREED_LABELS, GENDER_LABELS } from '../../utils/animalLabels';
import './AnimalReportTable.css';

const PAGE_SIZE = 10;

function fmtDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function AnimalReportTable({ animals = [], visible = PAGE_SIZE, isAdmin = false, onShowMore }) {
  const rows = animals.slice(0, visible);
  const remaining = animals.length - visible;
  return (
    <>
      <div className="animal-report__table-scroll">
        <table className="animal-report__table">
          <thead>
            <tr>
              <th scope="col">Ear Mark</th>
              <th scope="col">Farm Reg. No.</th>
              <th scope="col">District</th>
              <th scope="col">Category</th>
              <th scope="col">Gender</th>
              <th scope="col">Breed</th>
              <th scope="col">Birth Date</th>
              <th scope="col">Date Registered</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.earMark + a.registeredAt} className="animal-report__row" data-isadmin={isAdmin ? '1' : '0'}>
                <th scope="row" className="animal-report__earmark">{a.earMark}</th>
                <td className="animal-report__cell" data-label="Farm Reg. No.">{a.farmRegNumber}</td>
                <td className="animal-report__cell" data-label="District">{a.district}</td>
                <td className="animal-report__cell" data-label="Category">{CATEGORY_LABELS[a.category] || a.category}</td>
                <td className="animal-report__cell" data-label="Gender">{GENDER_LABELS[a.gender] || a.gender}</td>
                <td className="animal-report__cell" data-label="Breed">{BREED_LABELS[a.breed] || a.breed}</td>
                <td className="animal-report__cell" data-label="Birth Date">{fmtDate(a.birthDate)}</td>
                <td className="animal-report__cell" data-label="Date Registered">{fmtDate(a.registeredAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {remaining > 0 && (
        <div className="animal-report__more">
          <Button variant="secondary" onClick={onShowMore}>Show more ({remaining} remaining)</Button>
        </div>
      )}
    </>
  );
}
