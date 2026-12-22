import type { CollectionBeforeChangeHook, CollectionSlug } from 'payload'

/**
 * Ensures at most one document in the collection has `featured: true` at a time.
 * When a document is saved with `featured: true`, all other featured documents
 * in the same collection are automatically unset.
 */
export function createSingleFeaturedHook(collection: CollectionSlug): CollectionBeforeChangeHook {
  return async ({ data, originalDoc, req }) => {
    if (!data || data.featured !== true) return data

    const currentId = originalDoc?.id ? String(originalDoc.id) : null
    const existing = await req.payload.find({
      collection,
      where: currentId
        ? {
            and: [{ featured: { equals: true } }, { id: { not_equals: currentId } }],
          }
        : { featured: { equals: true } },
      limit: 100,
      depth: 0,
      req,
    })

    for (const doc of existing.docs) {
      await req.payload.update({
        collection,
        id: doc.id,
        data: { featured: false } as never,
        depth: 0,
        req,
      })
    }

    return data
  }
}
