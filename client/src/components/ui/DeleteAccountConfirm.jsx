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
      aria-label={`Deactivate ${username}'s account`}
    >
      <p className="delete-confirm__message">
        Deactivate <strong>{username}</strong>&rsquo;s account? They will no longer be able to log in. The records they created are kept.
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
          loadingText="Deactivating…"
        >
          Deactivate
        </Button>
      </div>
    </div>
  );
}
