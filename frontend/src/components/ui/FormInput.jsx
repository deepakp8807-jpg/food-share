export default function FormInput({
  id,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  error,
  icon: Icon,
  required = false,
  as = 'input',
  rows = 3,
  children,
  ...rest
}) {
  const baseClass = `w-full rounded-xl border bg-white py-2.5 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
    Icon ? 'pl-10' : 'pl-3.5'
  } ${
    error
      ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
      : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-100'
  }`;

  return (
    <div>
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-sm font-semibold text-slate-700"
        >
          {label}
          {required && <span className="ml-1 text-red-500">*</span>}
        </label>
      )}

      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
        )}

        {as === 'textarea' ? (
          <textarea
            id={id}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            rows={rows}
            className={baseClass}
            {...rest}
          />
        ) : as === 'select' ? (
          <select
            id={id}
            value={value}
            onChange={onChange}
            className={baseClass}
            {...rest}
          >
            {children}
          </select>
        ) : (
          <input
            id={id}
            type={type}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className={baseClass}
            {...rest}
          />
        )}
      </div>

      {error && (
        <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>
      )}
    </div>
  );
}
