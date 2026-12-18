/**
 * wp-field — JavaScript parts of the post meta fields, declared as core entity fields (Entity Fields API, WordPress 7.2).
 * Core imports this module in the editor and merges each part into the field of the same id (the meta key):
 * getValue / setValue on post meta, Edit with the wp-field control, isVisible from vpShowIf, render for summaries.
 * Definitions (same vocabulary as blocks) come from the module data, by post type.
 */
import { el, Field, visible, controlOf } from 'wp-field/common'

const data = JSON.parse(document.getElementById('wp-script-module-data-wp-field/meta')?.textContent || '{}')
const meta = data.meta || {}

// definitions of the post type of an item (a meta key can be declared on several post types)
const defsOf = (item, key) => {
	if (item && item.type && meta[item.type]) return meta[item.type]
	return Object.values(meta).find((fields) => key in fields) || {}
}

const strip = (html) => String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
const cut = (text, max = 40) => (text.length > max ? text.slice(0, max - 1) + '…' : text)

// short summary of a value (panel rows, lists)
const summary = (def, value) => {
	if (value === undefined || value === null || value === '' || (Array.isArray(value) && !value.length)) return ''
	switch (controlOf(def)) {
		case 'image':
			return 'Image'
		case 'file':
			return 'Fichier'
		case 'link':
			return cut(value.title || value.url || '')
		case 'color':
			return el('span', { className: 'wp-field-meta-color' }, el('span', { style: { background: value } }), value)
	}
	if (typeof value === 'boolean') return value ? 'Oui' : 'Non'
	if (Array.isArray(value)) return value.length + (value.length > 1 ? ' éléments' : ' élément')
	if (def.elements) {
		const element = def.elements.find((e) => e.value === value)
		if (element) return element.label
	}
	return typeof value === 'object' ? '' : cut(strip(value))
}

const parts = {}
Object.values(meta).forEach((fields) =>
	Object.keys(fields).forEach((key) => {
		if (parts[key]) return
		parts[key] = {
			getValue: ({ item }) => {
				const value = item.meta ? item.meta[key] : undefined
				return value !== undefined ? value : defsOf(item, key)[key]?.default
			},
			setValue: ({ value }) => ({ meta: { [key]: value } }),
			isVisible: (item) => {
				const defs = defsOf(item, key)
				return !defs[key] || visible(defs[key], defs, item.meta || {})
			},
			render: ({ item }) => {
				const def = defsOf(item, key)[key]
				return def ? summary(def, item.meta ? item.meta[key] : undefined) : ''
			},
			Edit: ({ data: item, onChange, hideLabelFromVision }) => {
				const def = defsOf(item, key)[key]
				if (!def) return null
				return el(Field, {
					name: key,
					def,
					value: item.meta ? item.meta[key] : undefined,
					hideLabelFromVision,
					onChange: (value) => onChange({ meta: { [key]: value } }),
				})
			},
		}
	})
)

export default parts
