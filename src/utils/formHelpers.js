const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024

/** Check whether an email string has a valid basic structure. */
export function isValidEmail(email) {
  return EMAIL_REGEX.test(email.trim())
}

/** Validate an image file and read it as a Data URL. */
export function readImageFileAsDataUrl(file, { onSuccess, onError }) {
  if (!file) return

  if (!file.type.startsWith('image/')) {
    onError?.('Please upload a valid image file (PNG, JPG, SVG, WEBP).')
    return
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    onError?.('Image size must be 2 MB or less.')
    return
  }

  const reader = new FileReader()
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      onSuccess?.(reader.result)
    }
  }
  reader.onerror = () => {
    onError?.('Could not read the selected image.')
  }
  reader.readAsDataURL(file)
}

/** Return consistent Tailwind classes for form inputs based on error state. */
export function getInputClassName(hasError) {
  const base =
    'w-full rounded-lg border bg-white px-2.5 py-1.5 sm:px-3 sm:py-2 text-[11px] sm:text-xs text-slate-900 placeholder-slate-400 transition focus:outline-none focus:ring-2 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500'
  return hasError
    ? `${base} border-rose-400 focus:border-rose-500 focus:ring-rose-200 dark:border-rose-500 dark:focus:ring-rose-500/20`
    : `${base} border-[#10255d] focus:border-[#0a1638] focus:ring-blue-900/20 dark:border-blue-700 dark:focus:border-blue-500 dark:focus:ring-blue-500/25`
}
