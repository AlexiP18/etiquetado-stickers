import React, { forwardRef, useState } from 'react'
import { AlertCircle, Check, Eye, EyeOff } from 'lucide-react'

/**
 * Input validado con feedback visual
 */
export const ValidatedInput = forwardRef(({
  label,
  name,
  type = 'text',
  value,
  onChange,
  onBlur,
  placeholder,
  required = false,
  disabled = false,
  error,
  success,
  help,
  pattern,
  minLength,
  maxLength,
  min,
  max,
  className = '',
  inputClassName = '',
  ...props
}, ref) => {
  const [touched, setTouched] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleBlur = (e) => {
    setTouched(true)
    onBlur?.(e)
  }

  const hasError = touched && error
  const hasSuccess = touched && success && !error

  const inputType = type === 'password' && showPassword ? 'text' : type

  return (
    <div className={`space-y-1 ${className}`}>
      {label && (
        <label 
          htmlFor={name}
          className="flex items-center gap-1.5 text-sm font-medium text-secondary-700 dark:text-slate-300"
        >
          {label}
          {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={name}
          name={name}
          type={inputType}
          value={value}
          onChange={onChange}
          onBlur={handleBlur}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          pattern={pattern}
          minLength={minLength}
          maxLength={maxLength}
          min={min}
          max={max}
          className={`
            input w-full pr-10
            ${hasError ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : ''}
            ${hasSuccess ? 'border-green-500 focus:border-green-500 focus:ring-green-500/20' : ''}
            ${inputClassName}
          `}
          aria-invalid={hasError ? 'true' : 'false'}
          aria-describedby={hasError ? `${name}-error` : undefined}
          {...props}
        />
        
        {/* Password toggle */}
        {type === 'password' && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary-400 hover:text-secondary-600 dark:text-slate-500 dark:hover:text-slate-300"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
        
        {/* Status icons */}
        {type !== 'password' && hasError && (
          <AlertCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-red-500" />
        )}
        {type !== 'password' && hasSuccess && (
          <Check className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-500" />
        )}
      </div>

      {/* Error message */}
      {hasError && (
        <p id={`${name}-error`} className="text-xs text-red-500 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" />
          {error}
        </p>
      )}

      {/* Success message */}
      {hasSuccess && (
        <p className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
          <Check className="w-3 h-3" />
          {success}
        </p>
      )}

      {/* Help text */}
      {help && !hasError && !hasSuccess && (
        <p className="text-xs text-secondary-500 dark:text-slate-400">{help}</p>
      )}
    </div>
  )
})

ValidatedInput.displayName = 'ValidatedInput'

/**
 * Hook de validación de formularios
 */
export const useFormValidation = (initialValues, validationRules) => {
  const [values, setValues] = React.useState(initialValues)
  const [errors, setErrors] = React.useState({})
  const [touched, setTouched] = React.useState({})

  const validate = (fieldName, value) => {
    const rules = validationRules[fieldName]
    if (!rules) return ''

    for (const rule of rules) {
      const error = rule(value, values)
      if (error) return error
    }
    return ''
  }

  const validateAll = () => {
    const newErrors = {}
    let isValid = true

    Object.keys(validationRules).forEach(field => {
      const error = validate(field, values[field])
      if (error) {
        newErrors[field] = error
        isValid = false
      }
    })

    setErrors(newErrors)
    setTouched(Object.keys(validationRules).reduce((acc, key) => ({ ...acc, [key]: true }), {}))
    return isValid
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    const newValue = type === 'checkbox' ? checked : value
    
    setValues(prev => ({ ...prev, [name]: newValue }))
    
    if (touched[name]) {
      setErrors(prev => ({ ...prev, [name]: validate(name, newValue) }))
    }
  }

  const handleBlur = (e) => {
    const { name, value } = e.target
    setTouched(prev => ({ ...prev, [name]: true }))
    setErrors(prev => ({ ...prev, [name]: validate(name, value) }))
  }

  const resetForm = () => {
    setValues(initialValues)
    setErrors({})
    setTouched({})
  }

  const setFieldValue = (name, value) => {
    setValues(prev => ({ ...prev, [name]: value }))
    if (touched[name]) {
      setErrors(prev => ({ ...prev, [name]: validate(name, value) }))
    }
  }

  return {
    values,
    errors,
    touched,
    handleChange,
    handleBlur,
    validateAll,
    resetForm,
    setFieldValue,
    isValid: Object.keys(errors).length === 0
  }
}

/**
 * Reglas de validación comunes
 */
export const validationRules = {
  required: (message = 'Este campo es requerido') => 
    (value) => !value || (typeof value === 'string' && !value.trim()) ? message : '',

  email: (message = 'Ingrese un email válido') =>
    (value) => value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? message : '',

  phone: (message = 'Ingrese un teléfono válido') =>
    (value) => value && !/^[\d\s\-\+\(\)]{7,}$/.test(value) ? message : '',

  minLength: (min, message) =>
    (value) => value && value.length < min ? (message || `Mínimo ${min} caracteres`) : '',

  maxLength: (max, message) =>
    (value) => value && value.length > max ? (message || `Máximo ${max} caracteres`) : '',

  min: (minVal, message) =>
    (value) => value && Number(value) < minVal ? (message || `Valor mínimo: ${minVal}`) : '',

  max: (maxVal, message) =>
    (value) => value && Number(value) > maxVal ? (message || `Valor máximo: ${maxVal}`) : '',

  numeric: (message = 'Solo números permitidos') =>
    (value) => value && !/^\d+$/.test(value) ? message : '',

  decimal: (message = 'Ingrese un número válido') =>
    (value) => value && !/^\d+(\.\d+)?$/.test(value) ? message : '',

  alphanumeric: (message = 'Solo letras y números permitidos') =>
    (value) => value && !/^[a-zA-Z0-9]+$/.test(value) ? message : '',

  pattern: (regex, message = 'Formato inválido') =>
    (value) => value && !regex.test(value) ? message : '',
    
  custom: (validator, message) =>
    (value, allValues) => validator(value, allValues) ? '' : message,
}

export default ValidatedInput
