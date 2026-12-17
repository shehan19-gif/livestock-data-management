import { useState, useCallback } from 'react';
import * as usersApi from '../../api/usersApi';

/**
 * useDeleteUser — the single shared implementation of the "delete an account"
 * flow, used by BOTH the Technician list rows and the detail page so the two
 * entry points don't duplicate the confirm/delete logic.
 *
 * The hook owns:
 *   - the own-account safeguard (`isSelf`) that mirrors the backend's
 *     `403 deleting own account`
 *   - the confirming → deleting → error state machine
 *   - the DELETE call and its result handling (404 means "already gone", which
 *     from the Admin's point of view is a success)
 *
 * Rendering of the confirmation UI is left to the caller (it sits in a table
 * row on the list page and inline in the card on the detail page), but both use
 * the shared <DeleteAccountConfirm> component for the copy + buttons.
 */
export default function useDeleteUser(currentUserId) {
  const [confirmingUser, setConfirmingUser] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  // Is this the Admin's own record? Compared as strings so `id`/`_id` of
  // either type (number or string) still match.
  const isSelf = useCallback(
    (user) => !!user && String(user.id ?? user._id) === String(currentUserId),
    [currentUserId]
  );

  const openConfirm = useCallback((user) => {
    setError('');
    setDeleting(false);
    setConfirmingUser(user);
  }, []);

  const closeConfirm = useCallback(() => {
    setError('');
    setDeleting(false);
    setConfirmingUser(null);
  }, []);

  /**
   * Perform the delete for the currently-confirming user.
   * Resolves to the deleted user object on success (including a treated-404),
   * or `null` when the delete failed — the caller then stays on the confirm
   * step and shows `error`.
   */
  const confirmDelete = useCallback(async () => {
    if (!confirmingUser) return null;

    const target = confirmingUser;
    setDeleting(true);
    setError('');

    try {
      await usersApi.deleteUser(target.id ?? target._id);
      setDeleting(false);
      setConfirmingUser(null);
      return target;
    } catch (err) {
      setDeleting(false);

      // The account is gone either way — treat 404 as a success so the Admin
      // isn't shown a confusing error for a user that no longer exists.
      if (err.status === 404) {
        setConfirmingUser(null);
        return target;
      }

      setError(
        err.status === 403
          ? "You can't deactivate your own account."
          : err.message || 'Unable to deactivate this account. Please try again.'
      );
      return null;
    }
  }, [confirmingUser]);

  return {
    confirmingUser,
    deleting,
    error,
    isSelf,
    openConfirm,
    closeConfirm,
    confirmDelete,
  };
}
