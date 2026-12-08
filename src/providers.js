export const fields = [
  { key: 'name', label: 'Empresa', placeholder: 'Distribuidora Central', autoComplete: 'organization' },
  { key: 'contact', label: 'Persona de contacto', placeholder: 'María López', autoComplete: 'name' },
  { key: 'email', label: 'Correo electrónico', placeholder: 'ventas@empresa.com', type: 'email', autoComplete: 'email' },
  { key: 'phone', label: 'Teléfono', placeholder: '+504 9999-0000', type: 'tel', autoComplete: 'tel' },
  { key: 'address', label: 'Dirección', placeholder: 'Colonia, calle y ciudad', autoComplete: 'street-address' },
]

export const emptyForm = Object.fromEntries(fields.map(({ key }) => [key, '']))

const storageKey = 'gestion-proveedores.v1'

export function readProviders() {
  const stored = localStorage.getItem(storageKey)
  if (stored === null) return []
  const providers = JSON.parse(stored)
  if (!Array.isArray(providers) || providers.some(provider =>
    typeof provider?.id !== 'string' || fields.some(({ key }) => typeof provider[key] !== 'string')
  )) {
    throw new Error('Formato de almacenamiento inválido')
  }
  return providers
}

export function saveProviders(providers) {
  localStorage.setItem(storageKey, JSON.stringify(providers))
}

export function validateProvider(provider) {
  const errors = {}
  for (const { key } of fields) {
    if (!provider[key]) errors[key] = 'Completa este campo.'
  }
  if (provider.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(provider.email)) {
    errors.email = 'Ingresa un correo electrónico válido.'
  }
  const digits = provider.phone.replace(/\D/g, '')
  if (provider.phone && (!/^\+?[\d\s().-]+$/.test(provider.phone) || !/^\d{7,15}$/.test(digits))) {
    errors.phone = 'Ingresa un teléfono de 7 a 15 dígitos.'
  }
  return errors
}
