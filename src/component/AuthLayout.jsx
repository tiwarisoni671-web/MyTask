function AuthLayout({
  badge = 'My_task Workspace',
  title,
  description,
  highlights = [],
  footerNote,
  formTitle,
  formSubtitle,
  headerAction = null,
  children,
}) {
  return (
    <div className="min-h-dvh bg-[#eaedf4] flex items-center px-4 sm:px-6 md:px-10 lg:px-14 py-3 sm:py-4 overflow-x-hidden dark:bg-slate-950">
      <div className="w-full max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-12 items-center gap-5 sm:gap-6 lg:gap-10">
        <div className="sm:col-span-5 lg:col-span-6 flex flex-col items-center sm:items-start text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-medium text-slate-700 shadow-xs ring-1 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
            {badge}
          </div>

          <img
            src="/org-illustration.jpg"
            alt="Organization workspace illustration"
            className="mt-1.5 h-[160px] sm:h-[190px] md:h-[230px] lg:h-[260px] xl:h-[300px] w-auto max-w-full object-contain rounded-2xl [mask-image:radial-gradient(ellipse_92%_92%_at_50%_50%,black_85%,transparent_100%)]"
          />

          <h1 className="mt-1.5 text-base sm:text-lg lg:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h1>
          <p className="mt-1 max-w-md text-[11px] sm:text-xs leading-snug sm:leading-relaxed text-slate-500 dark:text-slate-400">
            {description}
          </p>

          {highlights.length > 0 && (
            <ul className="mt-2 w-full max-w-md space-y-1 text-left text-[10px] sm:text-[11px] text-slate-600 dark:text-slate-300">
              {highlights.map((item, index) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[9px] font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    {index + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}

          {footerNote && (
            <p className="mt-1.5 text-[10px] text-slate-400">{footerNote}</p>
          )}
        </div>

        <div className="sm:col-span-7 lg:col-span-6 flex justify-center sm:justify-end">
          <div className="w-full max-w-[490px] rounded-xl bg-white px-4 sm:px-6 py-4 sm:py-5 lg:py-6 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.12)] ring-1 ring-[#10255d] dark:bg-slate-900 dark:ring-blue-700">
            <div className="mb-3 sm:mb-3.5 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white">
                  {formTitle}
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {formSubtitle}
                </p>
              </div>
              {headerAction}
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}

export default AuthLayout
