import React from 'react';
import Button from '../ui/Button';
import './UserReportTable.css';

const PAGE_SIZE = 10;

function fmtDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function UserReportTable({ users = [], visible = PAGE_SIZE, isAdmin = false, onShowMore }) {
  const rows = users.slice(0, visible);
  const remaining = users.length - visible;
  return (
    <>
      <div className="user-report__table-scroll">
        <table className="user-report__table">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Username</th>
              <th scope="col">Employee / NIC No.</th>
              <th scope="col">Contact No.</th>
              <th scope="col">Role</th>
              <th scope="col">Date Registered</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className="user-report__row" data-isadmin={isAdmin ? '1' : '0'}>
                <th scope="row" className="user-report__name">{u.name}</th>
                <td className="user-report__cell" data-label="Username">{u.username}</td>
                <td className="user-report__cell" data-label="Employee / NIC No.">{u.nicNumber}</td>
                <td className="user-report__cell" data-label="Contact No.">{u.contactNumber}</td>
                <td className="user-report__cell" data-label="Role">
                  <span className={`user-report__role user-report__role--${String(u.role).toLowerCase()}`}>{u.role}</span>
                </td>
                <td className="user-report__cell" data-label="Date Registered">{fmtDate(u.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {remaining > 0 && (
        <div className="user-report__more">
          <Button variant="secondary" onClick={onShowMore}>Show more ({remaining} remaining)</Button>
        </div>
      )}
    </>
  );
}
