import Swal from 'sweetalert2'

/**
 * Displays a SweetAlert2 confirmation modal and resolves to true when confirmed.
 */
export async function showConfirmAlert({
  title,
  text,
  confirmText = 'Yes, Continue',
  cancelText = 'Cancel',
  icon = 'warning',
  variant = 'danger',
}) {
  const isDanger = variant === 'danger'

  const result = await Swal.fire({
    title,
    text,
    icon,
    iconColor: isDanger ? '#e11d48' : '#5b4ef5',
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    reverseButtons: true,
    focusCancel: true,
    buttonsStyling: false,
    customClass: {
      popup: 'app-swal-popup',
      title: 'app-swal-title',
      htmlContainer: 'app-swal-text',
      actions: 'app-swal-actions',
      confirmButton: isDanger
        ? 'rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500/40 cursor-pointer'
        : 'rounded-xl bg-[#001f5b] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#001746] focus:outline-none focus:ring-2 focus:ring-[#001f5b]/40 cursor-pointer',
      cancelButton:
        'rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer',
    },
  })

  return Boolean(result.isConfirmed)
}
