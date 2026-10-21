import React from 'react';
import Button from './Button';
import './DeleteAccountConfirm.css';

/**
 * DeleteAccountConfirm — the inline confirmation step shown before an account
 * is deleted (no modal exists in the component library, so this matches the
 * established inline-confirmation approach).
 *
 * Shared by the Technician list rows and the detail page so the copy, the
 * Cancel/Delete buttons and the destructive button treatment live in one place.
 * The surrounding state (confirming / deleting / error) is supplied by the
 * caller via the shared `useDeleteUser` hook.
 */
export default function DeleteAccountConfirm({
  user,
  deleting = false,
  error = '',
  onCancel,
  onConfirm,
  className = '',
}) {
  const username = user?.username || 'this user';

  return (
    <div
      className={`delete-confirm ${className}`}
      role="alertdialog"
      aria-label={`Delete ${username}'s account`}
    >
      <p className="delete-confirm__message">
        Delete <strong>{username}</strong>&rsquo;s account? This cannot be undone.
      </p>

      {error && (
        <p className="delete-confirm__error" role="alert">
          {error}
        </p>
      )}

      <div className="delete-confirm__actions">
        <Button variant="ghost" type="button" onClick={onCancel} disabled={deleting}>
          Cancel
        </Button>
        <Button
          variant="secondary"
          type="button"
          className="delete-confirm__delete-btn"
          onClick={onConfirm}
          loading={deleting}
          loadingText="Deleting…"
        >
          Delete
        </Button>
      </div>
    </div>
  );
}
