// Industry mentor choices now arrive from the authenticated admin API.
// Keep this shared comparison helper so names match without casing errors.
export const sameOrganization = (a, b) =>
  String(a || '').trim().toLocaleLowerCase() === String(b || '').trim().toLocaleLowerCase()
