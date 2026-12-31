export const getDeceasedImage = (person) => {
  if (person?.image_url) {
    return person.image_url
  }

  if (person?.name?.includes('عزوز سيد محمود')) {
    return '/photo_2026-05-14_13-42-21.jpg'
  }

  return null
}
