export function removeUndefinedFields(object: any) {
  Object.keys(object).forEach((key) => {
    if (object[key] === undefined) {
      delete object[key]
    }
  })
}
