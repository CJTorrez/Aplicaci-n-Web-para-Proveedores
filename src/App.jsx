import { useEffect, useRef, useState } from 'react'
import { Building2, Database, Package, Pencil, Plus, Trash2 } from 'lucide-react'
import Swal from 'sweetalert2'
import { emptyForm, fields, readProviders, saveProviders, validateProvider } from './providers.js'

const primary = 'rounded-lg bg-leaf px-4 py-2.5 text-sm font-semibold text-white hover:bg-pine'
const secondary = 'rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold hover:bg-mist'
const alerts = Swal.mixin({ confirmButtonColor: '#21654f', cancelButtonColor: '#465750' })

function loadDirectory() {
  try {
    return { providers: readProviders(), error: false }
  } catch {
    return { providers: [], error: true }
  }
}

function App() {
  const [{ providers, error }, setDirectory] = useState(loadDirectory)
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [editingId, setEditingId] = useState(null)
  const firstInput = useRef(null)

  useEffect(() => {
    function refresh(event) {
      if (event.storageArea === window.localStorage) setDirectory(loadDirectory())
    }
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [])

  function resetForm() {
    setForm(emptyForm)
    setErrors({})
    setEditingId(null)
  }

  function updateDirectory(change, successTitle) {
    try {
      const current = readProviders()
      const next = change(current)
      if (!next) {
        setDirectory({ providers: current, error: false })
        void alerts.fire({ icon: 'error', title: 'El proveedor ya no está disponible' })
        return false
      }
      saveProviders(next)
      setDirectory({ providers: next, error: false })
    } catch {
      void alerts.fire({
        icon: 'error',
        title: 'No se pudieron guardar los cambios',
        text: 'Revisa la disponibilidad del almacenamiento local de este navegador.',
      })
      return false
    }
    void alerts.fire({ icon: 'success', title: successTitle, timer: 2200, timerProgressBar: true })
    return true
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const values = Object.fromEntries(fields.map(({ key }) => [key, form[key].trim()]))
    const validation = validateProvider(values)
    setErrors(validation)
    const firstError = Object.keys(validation)[0]
    if (firstError) {
      await alerts.fire({
        icon: 'error',
        title: 'Revisa el formulario',
        text: `${fields.find(({ key }) => key === firstError).label}. ${validation[firstError]}`,
      })
      document.getElementById(firstError)?.focus()
      return
    }

    const saved = editingId
      ? updateDirectory(current => current.some(({ id }) => id === editingId)
        ? current.map(item => item.id === editingId ? { ...values, id: editingId } : item)
        : null, 'Proveedor actualizado')
      : updateDirectory(current => [...current, { ...values, id: crypto.randomUUID() }], 'Proveedor registrado')
    if (saved) resetForm()
  }

  function editProvider(provider) {
    setForm(Object.fromEntries(fields.map(({ key }) => [key, provider[key]])))
    setEditingId(provider.id)
    setErrors({})
    firstInput.current?.focus()
  }

  async function deleteProvider(provider) {
    const result = await alerts.fire({
      icon: 'warning',
      title: '¿Eliminar proveedor?',
      text: `Se eliminará el registro de ${provider.name}.`,
      showCancelButton: true,
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#b42318',
      focusCancel: true,
    })
    if (!result.isConfirmed) return
    const deleted = updateDirectory(current => current.some(({ id }) => id === provider.id)
      ? current.filter(({ id }) => id !== provider.id)
      : null, 'Proveedor eliminado')
    if (deleted && editingId === provider.id) resetForm()
  }

  return (
    <>
      <header className="bg-pine text-white">
        <div className="mx-auto flex max-w-[90rem] items-center gap-3 px-5 py-4 sm:px-10">
          <div className="grid size-9 place-items-center rounded-lg bg-white/10 text-emerald-200">
            <Package size={20} aria-hidden="true" />
          </div>
          <span className="font-semibold tracking-wide">Gestión de proveedores</span>
        </div>
      </header>
      <main className="mx-auto max-w-[90rem] px-5 py-8 sm:px-10 sm:py-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Proveedores</h1>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">Administra los datos de contacto de tus proveedores.</p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-mist px-3 py-1.5 text-sm font-medium text-leaf">
            <Database size={15} aria-hidden="true" /> Almacenamiento local
          </span>
        </div>

        {error && <p role="alert" className="mb-5 rounded-lg bg-red-50 p-4 text-red-800">No se pudo leer el directorio guardado en este navegador.</p>}

        <div className="grid items-start gap-5 xl:grid-cols-[20rem_minmax(0,1fr)]">
          <section aria-labelledby="form-heading" className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-mist text-leaf">
                {editingId ? <Pencil size={17} aria-hidden="true" /> : <Plus size={20} aria-hidden="true" />}
              </div>
              <h2 id="form-heading" className="text-lg font-bold">{editingId ? 'Editar proveedor' : 'Nuevo proveedor'}</h2>
            </div>

            <form noValidate onSubmit={handleSubmit} className="space-y-4">
              {fields.map(({ key, label, placeholder, type, autoComplete }) => (
                <div key={key}>
                  <label htmlFor={key} className="mb-1.5 block text-sm font-semibold">{label}</label>
                  <input
                    id={key}
                    ref={key === 'name' ? firstInput : undefined}
                    name={key}
                    type={type ?? 'text'}
                    autoComplete={autoComplete}
                    placeholder={placeholder}
                    required
                    value={form[key]}
                    aria-invalid={Boolean(errors[key])}
                    aria-describedby={errors[key] ? `${key}-error` : undefined}
                    onChange={event => {
                      setForm(current => ({ ...current, [key]: event.target.value }))
                      setErrors(current => ({ ...current, [key]: undefined }))
                    }}
                    className="w-full rounded-lg border border-line bg-paper px-3 py-2.5 text-sm placeholder:text-slate-500 aria-invalid:border-red-600"
                  />
                  {errors[key] && <p id={`${key}-error`} className="mt-1 text-sm text-red-700">{errors[key]}</p>}
                </div>
              ))}
              <button type="submit" className={`${primary} w-full`}>{editingId ? 'Guardar cambios' : 'Guardar proveedor'}</button>
              {editingId && <button type="button" className={`${secondary} w-full`} onClick={resetForm}>Cancelar edición</button>}
            </form>
          </section>

          <section aria-labelledby="directory-heading" className="min-w-0 overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-5 sm:px-6">
              <h2 id="directory-heading" className="text-lg font-bold">Directorio</h2>
              {!error && <span className="rounded-full bg-mist px-3 py-1 text-sm font-medium text-leaf" aria-live="polite">
                {providers.length} {providers.length === 1 ? 'proveedor' : 'proveedores'}
              </span>}
            </div>

            {error ? null : providers.length === 0 ? (
              <div className="grid justify-items-center px-5 py-20 text-center sm:py-28">
                <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-mist text-leaf">
                  <Building2 size={26} aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold">Todavía no hay proveedores</h3>
                <p className="mt-1 text-sm text-slate-600">Usa el formulario para registrar el primero.</p>
              </div>
            ) : (
              <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de proveedores">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="bg-paper text-slate-700">
                    <tr>
                      {fields.map(({ key, label }) => <th key={key} scope="col" className="px-4 py-3 font-semibold">{label}</th>)}
                      <th scope="col" className="px-4 py-3 font-semibold">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {providers.map(provider => (
                      <tr key={provider.id} className="align-top hover:bg-paper/60">
                        <th scope="row" className="px-4 py-4 font-semibold [overflow-wrap:anywhere]">{provider.name}</th>
                        {fields.slice(1).map(({ key }) => <td key={key} className="px-4 py-4 text-slate-700 [overflow-wrap:anywhere]">{provider[key]}</td>)}
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            <button type="button" title="Editar" aria-label={`Editar ${provider.name}`} onClick={() => editProvider(provider)} className={secondary}>
                              <Pencil size={16} aria-hidden="true" />
                            </button>
                            <button type="button" title="Eliminar" aria-label={`Eliminar ${provider.name}`} onClick={() => void deleteProvider(provider)} className="rounded-lg border border-red-200 px-3 py-2 text-red-700 hover:bg-red-50">
                              <Trash2 size={16} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  )
}

export default App
